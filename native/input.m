#include <ApplicationServices/ApplicationServices.h>
#include <node_api.h>
#include <string.h>
#include <IOKit/hidsystem/IOLLEvent.h>
#import <AppKit/AppKit.h>

/* The listen-only tap lives on Electron's main run loop. Only physical key
   positions, pointer deltas, button numbers and the Caps Lock flag cross it. */
static CFMachPortRef tap;
static CFRunLoopSourceRef source;
static napi_env env;
static napi_ref listener;
// The listen-only tap and the JS sampler both run on the main run loop.
static int64_t motionX, motionY;
static bool hasMotion, reportedCaps;
static void clear_motion(void) {
    motionX = motionY = 0;
    hasMotion = false;
}
static napi_value take_motion(napi_env e, napi_callback_info info) {
    napi_value result;
    if (!hasMotion) {
        napi_get_undefined(e, &result);
        return result;
    }
    napi_create_array_with_length(e, 2, &result);
    napi_value x, y;
    napi_create_double(e, (double)motionX, &x);
    napi_create_double(e, (double)motionY, &y);
    napi_set_element(e, result, 0, x);
    napi_set_element(e, result, 1, y);
    clear_motion();
    return result;
}
// flagsChanged describes the transition in this event. The current hardware
// state can already differ when queued events arrive at the main run loop.
static CGEventFlags heldModifierSides;
static bool modifier_down(CGKeyCode code, CGEventFlags flags) {
    static const struct {
        CGKeyCode left, right;
        CGEventFlags family, leftBit, rightBit;
    } pairs[] = {
        {56, 60, kCGEventFlagMaskShift, NX_DEVICELSHIFTKEYMASK, NX_DEVICERSHIFTKEYMASK},
        {59, 62, kCGEventFlagMaskControl, NX_DEVICELCTLKEYMASK, NX_DEVICERCTLKEYMASK},
        {58, 61, kCGEventFlagMaskAlternate, NX_DEVICELALTKEYMASK, NX_DEVICERALTKEYMASK},
        {55, 54, kCGEventFlagMaskCommand, NX_DEVICELCMDKEYMASK, NX_DEVICERCMDKEYMASK}
    };
    if (code == 63) return (flags & kCGEventFlagMaskSecondaryFn) != 0;
    for (size_t i = 0; i < sizeof(pairs) / sizeof(pairs[0]); i++) {
        if (code != pairs[i].left && code != pairs[i].right) continue;
        CGEventFlags sides = pairs[i].leftBit | pairs[i].rightBit;
        CGEventFlags side = code == pairs[i].left ? pairs[i].leftBit : pairs[i].rightBit;
        if (!(flags & pairs[i].family)) heldModifierSides &= ~sides;
        else if (flags & sides) heldModifierSides = (heldModifierSides & ~sides) | (flags & sides);
        else heldModifierSides ^= side; // Some input sources send only the family flag.
        return (heldModifierSides & side) != 0;
    }
    return CGEventSourceKeyState(kCGEventSourceStateCombinedSessionState, code);
}
static CGEventRef on_event(CGEventTapProxy proxy, CGEventType type, CGEventRef event, void *info) {
    if (type == kCGEventTapDisabledByTimeout || type == kCGEventTapDisabledByUserInput) {
        heldModifierSides = 0;
        if (tap) CGEventTapEnable(tap, true);
        return event;
    }
    if (!listener) return event;
    int kind = 0, a = 0, b = 0;
    bool caps = (CGEventGetFlags(event) & kCGEventFlagMaskAlphaShift) != 0;
    switch (type) {
        case kCGEventKeyDown:
            if (CGEventGetIntegerValueField(event, kCGKeyboardEventAutorepeat)) return event;
            kind=1; a=(int)CGEventGetIntegerValueField(event,kCGKeyboardEventKeycode); break;
        case kCGEventKeyUp:
            kind=6; a=(int)CGEventGetIntegerValueField(event,kCGKeyboardEventKeycode); break;
        case kCGEventFlagsChanged:
            a=(int)CGEventGetIntegerValueField(event,kCGKeyboardEventKeycode);
            kind=(a == 57 || modifier_down((CGKeyCode)a, CGEventGetFlags(event))) ? 1 : 6; break;
        case kCGEventMouseMoved: case kCGEventLeftMouseDragged: case kCGEventRightMouseDragged: case kCGEventOtherMouseDragged:
            motionX += CGEventGetIntegerValueField(event,kCGMouseEventDeltaX);
            motionY += CGEventGetIntegerValueField(event,kCGMouseEventDeltaY);
            hasMotion = true;
            if (caps == reportedCaps) return event;
            kind=2; break; // Deliver a changed Caps Lock flag even on a pointer-only event.
        case kCGEventLeftMouseDown: case kCGEventRightMouseDown: case kCGEventOtherMouseDown:
            kind=3; a=1+(int)CGEventGetIntegerValueField(event,kCGMouseEventButtonNumber); break;
        case kCGEventLeftMouseUp: case kCGEventRightMouseUp: case kCGEventOtherMouseUp:
            kind=5; a=1+(int)CGEventGetIntegerValueField(event,kCGMouseEventButtonNumber); break;
        case kCGEventScrollWheel:
            kind=4; a=(int)CGEventGetIntegerValueField(event,kCGScrollWheelEventDeltaAxis1); break;
        default: return event;
    }
    reportedCaps = caps;
    napi_handle_scope scope;
    if (napi_open_handle_scope(env,&scope) != napi_ok) return event;
    napi_value fn, self, args[4];
    napi_get_reference_value(env,listener,&fn); napi_get_undefined(env,&self);
    napi_create_int32(env,kind,&args[0]); napi_create_int32(env,a,&args[1]);
    napi_create_int32(env,b,&args[2]); napi_get_boolean(env,caps,&args[3]);
    napi_call_function(env,self,fn,4,args,NULL);
    napi_close_handle_scope(env,scope);
    return event;
}
static void tear_down(void) {
    clear_motion();
    heldModifierSides = 0;
    if (tap) {
        CGEventTapEnable(tap,false);
        CFRunLoopRemoveSource(CFRunLoopGetMain(),source,kCFRunLoopCommonModes);
        CFMachPortInvalidate(tap); CFRelease(source); CFRelease(tap); tap=NULL;
    }
    if (listener) { napi_delete_reference(env,listener); listener=NULL; }
}
static napi_value boolean(napi_env e,bool b) { napi_value v; napi_get_boolean(e,b,&v); return v; }
static napi_value allowed(napi_env e,napi_callback_info i) { return boolean(e,CGPreflightListenEventAccess()); }
static napi_value request(napi_env e,napi_callback_info i) { return boolean(e,CGRequestListenEventAccess()); }
static napi_value caps_state(napi_env e,napi_callback_info i) { return boolean(e,CGEventSourceFlagsState(kCGEventSourceStateCombinedSessionState)&kCGEventFlagMaskAlphaShift); }
static napi_value stop(napi_env e,napi_callback_info i) { tear_down(); return boolean(e,true); }
static napi_value start(napi_env e,napi_callback_info i) {
    napi_value fn; size_t argc=1; napi_get_cb_info(e,i,&argc,&fn,NULL,NULL);
    napi_valuetype t; if (argc!=1 || napi_typeof(e,fn,&t)!=napi_ok || t!=napi_function) return boolean(e,false);
    tear_down();
    reportedCaps = (CGEventSourceFlagsState(kCGEventSourceStateCombinedSessionState) & kCGEventFlagMaskAlphaShift) != 0;
    CGEventMask mask=0; CGEventType events[]={kCGEventKeyDown,kCGEventKeyUp,kCGEventFlagsChanged,kCGEventMouseMoved,kCGEventLeftMouseDragged,kCGEventRightMouseDragged,kCGEventOtherMouseDragged,kCGEventLeftMouseDown,kCGEventRightMouseDown,kCGEventOtherMouseDown,kCGEventLeftMouseUp,kCGEventRightMouseUp,kCGEventOtherMouseUp,kCGEventScrollWheel};
    for (size_t j=0;j<sizeof(events)/sizeof(*events);j++) mask|=CGEventMaskBit(events[j]);
    tap=CGEventTapCreate(kCGSessionEventTap,kCGHeadInsertEventTap,kCGEventTapOptionListenOnly,mask,on_event,NULL);
    if (!tap) return boolean(e,false);
    env=e; napi_create_reference(e,fn,1,&listener);
    source=CFMachPortCreateRunLoopSource(NULL,tap,0);
    CFRunLoopAddSource(CFRunLoopGetMain(),source,kCFRunLoopCommonModes); CGEventTapEnable(tap,true);
    return boolean(e,true);
}
static napi_value fullscreen_app(napi_env e,napi_callback_info i) {
    @autoreleasepool {
        NSRunningApplication *front=NSWorkspace.sharedWorkspace.frontmostApplication;
        NSString *result=@"";
        if(front) {
            NSArray *windows=CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly|kCGWindowListExcludeDesktopElements,kCGNullWindowID));
            for(NSDictionary *w in windows) {
                if([w[(id)kCGWindowOwnerPID] intValue]!=front.processIdentifier || [w[(id)kCGWindowLayer] intValue]!=0)continue;
                CGRect frame;
                if(!CGRectMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)w[(id)kCGWindowBounds],&frame))continue;
                for(NSScreen *s in NSScreen.screens) {
                    CGRect display=CGDisplayBounds((CGDirectDisplayID)[s.deviceDescription[@"NSScreenNumber"] unsignedIntValue]);
                    if(CGRectContainsRect(CGRectInset(frame,-1,-1),display)){result=front.bundleURL.path?:@"";break;}
                }
                break;
            }
        }
        napi_value output;napi_create_string_utf8(e,result.UTF8String,NAPI_AUTO_LENGTH,&output);return output;
    }
}
// Window-server bounds use the same top-left desktop coordinates as Electron.
// Read the Settings process and its public window geometry without requesting AX access.
static napi_value settings_window(napi_env e, napi_callback_info info) {
    @autoreleasepool {
        napi_value result, value;
        napi_create_object(e, &result);
        NSRunningApplication *front = NSWorkspace.sharedWorkspace.frontmostApplication;
        NSString *identifier = @"com.apple.systempreferences";
        const char *owner = [front.bundleIdentifier isEqualToString:identifier] ? "settings" :
            front.processIdentifier == NSProcessInfo.processInfo.processIdentifier ? "self" : "other";
        napi_create_string_utf8(e, owner, NAPI_AUTO_LENGTH, &value);
        napi_set_named_property(e, result, "front", value);
        NSRunningApplication *settings = [NSRunningApplication runningApplicationsWithBundleIdentifier:identifier].firstObject;
        if (!settings || settings.hidden) return result;
        NSArray *windows = CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements, kCGNullWindowID));
        for (NSDictionary *window in windows) {
            if ([window[(id)kCGWindowOwnerPID] intValue] != settings.processIdentifier || [window[(id)kCGWindowLayer] intValue] != 0) continue;
            CGRect rect;
            if (!CGRectMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)window[(id)kCGWindowBounds], &rect) || rect.size.width < 380 || rect.size.height < 300) continue;
            napi_value bounds;
            napi_create_object(e, &bounds);
            const char *keys[] = {"x", "y", "width", "height"};
            const double values[] = {rect.origin.x, rect.origin.y, rect.size.width, rect.size.height};
            for (int i = 0; i < 4; i++) {
                napi_create_int32(e, (int32_t)round(values[i]), &value);
                napi_set_named_property(e, bounds, keys[i], value);
            }
            napi_set_named_property(e, result, "bounds", bounds);
            break;
        }
        return result;
    }
}
// Only the resize grip samples the desktop behind the transparent pet window.
static napi_value resize_glass(napi_env e, napi_callback_info info) {
    napi_value args[4];
    size_t count = 4, length = 0;
    void *buffer = NULL;
    int32_t x, y, size;
    if (napi_get_cb_info(e, info, &count, args, NULL, NULL) != napi_ok || count != 4 ||
        napi_get_buffer_info(e, args[0], &buffer, &length) != napi_ok || length != sizeof(void *) ||
        napi_get_value_int32(e, args[1], &x) != napi_ok || napi_get_value_int32(e, args[2], &y) != napi_ok ||
        napi_get_value_int32(e, args[3], &size) != napi_ok) return boolean(e, false);
    void *pointer;
    memcpy(&pointer, buffer, sizeof(pointer));
    NSView *root = [(__bridge NSView *)pointer window].contentView;
    if (!root) return boolean(e, false);
    static __weak NSVisualEffectView *lastGlass;
    NSVisualEffectView *glass = lastGlass;
    if (!size) {
        [glass removeFromSuperview];
        return boolean(e, true);
    }
    if (!glass || glass.superview != root) {
        glass = [[NSVisualEffectView alloc] init];
        glass.blendingMode = NSVisualEffectBlendingModeBehindWindow;
        glass.material = NSVisualEffectMaterialPopover;
        glass.state = NSVisualEffectStateActive;
        glass.appearance = [NSAppearance appearanceNamed:NSAppearanceNameAqua];
        glass.maskImage = [NSImage imageWithSize:NSMakeSize(size, size) flipped:NO drawingHandler:^BOOL(NSRect rect) {
            [[NSColor whiteColor] setFill];
            [[NSBezierPath bezierPathWithRoundedRect:rect xRadius:5 yRadius:5] fill];
            return YES;
        }];
        [root addSubview:glass positioned:NSWindowBelow relativeTo:nil];
        lastGlass = glass;
    }
    CGFloat centerY = root.isFlipped ? y : NSHeight(root.bounds) - y;
    glass.frame = NSMakeRect(x - size / 2.0, centerY - size / 2.0, size, size);
    return boolean(e, true);
}
static napi_value frontmost_app(napi_env e, napi_callback_info info) {
    @autoreleasepool {
        napi_value out, v;
        napi_create_object(e, &out);
        NSRunningApplication *front = NSWorkspace.sharedWorkspace.frontmostApplication;
        if (!front) return out;
        const char *bid = front.bundleIdentifier ? front.bundleIdentifier.UTF8String : "";
        const char *name = front.localizedName ? front.localizedName.UTF8String : "";
        const char *path = front.bundleURL ? front.bundleURL.path.UTF8String : "";
        napi_create_string_utf8(e, bid, NAPI_AUTO_LENGTH, &v);
        napi_set_named_property(e, out, "bundleId", v);
        napi_create_string_utf8(e, name, NAPI_AUTO_LENGTH, &v);
        napi_set_named_property(e, out, "name", v);
        napi_create_string_utf8(e, path, NAPI_AUTO_LENGTH, &v);
        napi_set_named_property(e, out, "path", v);
        napi_create_int32(e, (int32_t)front.processIdentifier, &v);
        napi_set_named_property(e, out, "pid", v);
        return out;
    }
}
static napi_value init(napi_env e,napi_value exports) {
    napi_property_descriptor props[]={
        {"takeMotion",0,take_motion,0,0,0,napi_default,0},
        {"allowed",0,allowed,0,0,0,napi_default,0},{"request",0,request,0,0,0,napi_default,0},
        {"start",0,start,0,0,0,napi_default,0},{"stop",0,stop,0,0,0,napi_default,0},
        {"resizeGlass",0,resize_glass,0,0,0,napi_default,0},
        {"settingsWindow",0,settings_window,0,0,0,napi_default,0},
        {"frontmostApp",0,frontmost_app,0,0,0,napi_default,0},
        {"fullscreenApp",0,fullscreen_app,0,0,0,napi_default,0},{"caps",0,caps_state,0,0,0,napi_default,0}};
    napi_define_properties(e,exports,sizeof(props)/sizeof(*props),props); return exports;
}
NAPI_MODULE(NODE_GYP_MODULE_NAME,init)

