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
           if([data[0] containsString:@"film"] && [data[2] doubleValue]>4.9) film=YES;
           if(film && ![data[0] containsString:@"film"]) clock=YES;
         }
      }];
    }
    __block BOOL done=NO,ok=NO;
    NSString *test=@"const entry=bundledFilms.splice(1,1)[0]; await refreshFilms(); const data=await getCached(entry.sha256); if(!data)throw Error('cache miss'); const v=document.createElement('video'); v.muted=true; v.src='data:video/mp4;base64,'+data; await v.play(); await new Promise(resolve=>setTimeout(resolve,700)); return [v.videoWidth,v.currentTime,films.length]";
    [web callAsyncJavaScript:test arguments:@{} inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id result, NSError *error){
      NSLog(@"Cache test %@ %@",result,error);
      ok=(!error && [result[0] integerValue]>0 && [result[1] doubleValue]>0);
      done=YES;
    }];
    for(int i=0;i<300 && !done;i++) [NSRunLoop.currentRunLoop runUntilDate:[NSDate dateWithTimeIntervalSinceNow:0.2]];
    [view stopAnimation];
    return clock && film && ok ? 0 : 2;
  }
}
