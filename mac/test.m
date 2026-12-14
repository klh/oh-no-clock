@import ScreenSaver;
@import WebKit;
int main(void) {
  @autoreleasepool {
    [NSApplication sharedApplication];
    NSBundle *bundle=[NSBundle bundleWithPath:[NSFileManager.defaultManager.currentDirectoryPath stringByAppendingPathComponent:@"build/OhNoClock.saver"]];
    ScreenSaverView *view=[[bundle.principalClass alloc] initWithFrame:NSMakeRect(0,0,800,450) isPreview:YES];
    if(!view) return 1;
    NSWindow *host=[[NSWindow alloc] initWithContentRect:view.bounds styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:NO];
    host.contentView=view;
    [host orderBack:nil];
    [view startAnimation];
    WKWebView *web=(WKWebView *)view.subviews.firstObject;
    __block BOOL clock=NO,film=NO;
    for(int i=0;i<80 && !(clock && film);i++){
      [NSRunLoop.currentRunLoop runUntilDate:[NSDate dateWithTimeIntervalSinceNow:0.2]];
      [web evaluateJavaScript:@"[document.body.className,document.querySelector('time').dateTime,document.querySelector('video').currentTime,document.querySelector('video').readyState,document.hidden]" completionHandler:^(NSArray *data,NSError *error){
         NSLog(@"%@ %@",data,error);
         if([data[0] containsString:@"saver"] && [data[1] length]==8){
           if([data[0] containsString:@"film"] && [data[2] doubleValue]>0.2) film=YES;
           if(film && ![data[0] containsString:@"film"]) clock=YES;
         }
      }];
    }
    [view stopAnimation];
    return clock && film ? 0 : 2;
  }
}
