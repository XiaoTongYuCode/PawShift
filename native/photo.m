#import <Foundation/Foundation.h>
#import <Vision/Vision.h>

// Read an oriented thumbnail from stdin. Only normalized landmarks leave this process.
int main(void) {
    @autoreleasepool {
        if (@available(macOS 14.0, *)) {
            NSData *image = [[NSFileHandle fileHandleWithStandardInput] readDataToEndOfFile];
            if (!image.length || image.length > 1024 * 1024) return 1;
            VNImageRequestHandler *handler = [[VNImageRequestHandler alloc] initWithData:image options:@{}];
            VNDetectAnimalBodyPoseRequest *pose = [VNDetectAnimalBodyPoseRequest new];
            if (![handler performRequests:@[pose] error:NULL] || pose.results.count != 1) return 0;
            VNAnimalBodyPoseObservation *cat = pose.results.firstObject;
            NSDictionary *joints = @{@"left":VNAnimalBodyPoseObservationJointNameLeftEye,
                                      @"right":VNAnimalBodyPoseObservationJointNameRightEye};
            NSMutableDictionary *result = [NSMutableDictionary dictionary];
            for (NSString *name in joints) {
                VNRecognizedPoint *point = [cat recognizedPointForJointName:joints[name] error:NULL];
                if (point.confidence >= 0.35)
                    result[name] = @[@(point.x), @(1 - point.y)];
            }
            if (result[@"left"] && result[@"right"]) {
                NSData *json = [NSJSONSerialization dataWithJSONObject:result options:0 error:NULL];
                [[NSFileHandle fileHandleWithStandardOutput] writeData:json];
            }
        }
    }
    return 0;
}
