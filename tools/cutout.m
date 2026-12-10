// Apple Vision subject lift: cutout <in> <out.png>
// Writes the subject(s) on a transparent background, cropped to the subject, and prints the box.
#import <Foundation/Foundation.h>
#import <Vision/Vision.h>
#import <CoreImage/CoreImage.h>

int main(int argc, const char *argv[]) {
  @autoreleasepool {
    if (argc < 3) { fprintf(stderr, "usage: cutout in out.png\n"); return 64; }
    NSURL *inURL = [NSURL fileURLWithPath:@(argv[1])];
    NSURL *outURL = [NSURL fileURLWithPath:@(argv[2])];
    VNImageRequestHandler *h = [[VNImageRequestHandler alloc] initWithURL:inURL options:@{}];
    VNGenerateForegroundInstanceMaskRequest *req = [[VNGenerateForegroundInstanceMaskRequest alloc] init];
    NSError *err = nil;
    if (![h performRequests:@[req] error:&err]) { fprintf(stderr, "perform: %s\n", err.description.UTF8String); return 1; }
    VNInstanceMaskObservation *obs = (VNInstanceMaskObservation *)req.results.firstObject;
    if (!obs) { fprintf(stderr, "no subject found\n"); return 2; }
    CVPixelBufferRef mask = [obs generateScaledMaskForImageForInstances:obs.allInstances fromRequestHandler:h error:&err];
    if (!mask) { fprintf(stderr, "mask: %s\n", err.description.UTF8String); return 3; }
    CVPixelBufferLockBaseAddress(mask, kCVPixelBufferLock_ReadOnly);
    size_t W = CVPixelBufferGetWidth(mask), H = CVPixelBufferGetHeight(mask), rb = CVPixelBufferGetBytesPerRow(mask);
    uint8_t *base = CVPixelBufferGetBaseAddress(mask);
    long x0 = W, y0 = H, x1 = -1, y1 = -1;   // row 0 = top
    for (size_t y = 0; y < H; y++) { float *row = (float *)(base + y * rb); for (size_t x = 0; x < W; x++) if (row[x] > 0.04f) {
      if ((long)x < x0) x0 = x; if ((long)x > x1) x1 = x; if ((long)y < y0) y0 = y; if ((long)y > y1) y1 = y; } }
    CVPixelBufferUnlockBaseAddress(mask, kCVPixelBufferLock_ReadOnly);
    if (x1 < 0) { fprintf(stderr, "empty mask\n"); return 5; }
    CIImage *orig = [CIImage imageWithContentsOfURL:inURL options:@{ kCIImageApplyOrientationProperty: @YES }];
    CIImage *m = [CIImage imageWithCVPixelBuffer:mask];
    CIFilter *blend = [CIFilter filterWithName:@"CIBlendWithRedMask"];
    [blend setValue:orig forKey:kCIInputImageKey];
    [blend setValue:[CIImage emptyImage] forKey:kCIInputBackgroundImageKey];
    [blend setValue:m forKey:kCIInputMaskImageKey];
    CIImage *cut = blend.outputImage;
    CGRect r = CGRectMake(x0, (double)H - 1 - y1, x1 - x0 + 1, y1 - y0 + 1);  // CI origin is bottom-left
    cut = [[cut imageByCroppingToRect:r] imageByApplyingTransform:CGAffineTransformMakeTranslation(-r.origin.x, -r.origin.y)];
    CIContext *ctx = [CIContext contextWithOptions:nil];
    CGColorSpaceRef cs = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    if (![ctx writePNGRepresentationOfImage:cut toURL:outURL format:kCIFormatRGBA8 colorSpace:cs options:@{} error:&err]) { fprintf(stderr, "png: %s\n", err.description.UTF8String); return 4; }
    CGColorSpaceRelease(cs);
    printf("n=%lu img=%zux%zu box=%ld,%ld,%ld,%ld bottom=%s sides=%s orig=%.0fx%.0f\n",
      (unsigned long)obs.allInstances.count, W, H, x0, y0, x1, y1,
      (y1 >= (long)H - 3) ? "yes" : "no", (x0 <= 2 || x1 >= (long)W - 3) ? "yes" : "no", orig.extent.size.width, orig.extent.size.height);
  }
  return 0;
}
