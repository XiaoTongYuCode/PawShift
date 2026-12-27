// PawShift's macOS updater. The parent has verified the staged app and put it
// on the same volume. The installed path is never absent, even on power loss.
#import <Foundation/Foundation.h>
#include <stdio.h>
#include <unistd.h>

static BOOL launch(NSString *app) {
    NSTask *task = [NSTask new];
    task.executableURL = [NSURL fileURLWithPath:@"/usr/bin/open"];
    task.arguments = @[@"-n", app, @"--args", @"--workbench"];
    if (![task launchAndReturnError:nil]) return NO;
    [task waitUntilExit];
    return task.terminationStatus == 0;
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        if (argc != 4 || atoi(argv[1]) != getppid()) return 1;
        NSString *installed = @(argv[2]), *replacement = @(argv[3]);
        NSString *stage = replacement.stringByDeletingLastPathComponent;
        if (![installed.lastPathComponent isEqual:@"PawShift.app"] ||
            ![replacement.lastPathComponent isEqual:@"PawShift.app"] ||
            ![stage.lastPathComponent hasPrefix:@".pawshift-"] ||
            ![stage.stringByDeletingLastPathComponent isEqual:installed.stringByDeletingLastPathComponent]) return 1;
        pid_t parent = getppid();
        if (write(STDOUT_FILENO, "\1", 1) != 1) return 1;
        close(STDOUT_FILENO);
        for (int i = 0; parent == getppid() && i < 600; ++i) usleep(100000);
        if (parent == getppid()) return 1;

        BOOL swapped = renamex_np(argv[2], argv[3], RENAME_SWAP) == 0;
        if (!launch(installed) && swapped) {
            // Preserve both copies if the OS cannot restore the previous app.
            if (renamex_np(argv[2], argv[3], RENAME_SWAP) != 0) return 1;
            launch(installed);
        }
        NSFileManager *fm = [NSFileManager defaultManager];
        [fm removeItemAtPath:replacement error:nil];
        rmdir(stage.fileSystemRepresentation);
    }
    return 0;
}
