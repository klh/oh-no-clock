@import ScreenSaver;
@import WebKit;

@interface OhNoClock : ScreenSaverView
@property (strong) WKWebView *browser;
@end

@implementation OhNoClock
- (void)startAnimation {
    [super startAnimation];
    if (self.browser) return;
    NSURL *file = [[NSBundle bundleForClass:self.class] URLForResource:@"index" withExtension:@"html"];
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    config.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone;
    self.browser = [[WKWebView alloc] initWithFrame:self.bounds configuration:config];
    self.browser.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
    [self addSubview:self.browser];
    NSURLComponents *url = [NSURLComponents componentsWithURL:file resolvingAgainstBaseURL:NO];
    url.fragment = @"saver";
    [self.browser loadFileURL:url.URL allowingReadAccessToURL:file.URLByDeletingLastPathComponent];
    self.animationTimeInterval = 1;
}
- (void)stopAnimation {
    [self.browser stopLoading];
    [self.browser removeFromSuperview];
    self.browser = nil;
    [super stopAnimation];
}
- (void)animateOneFrame {}
@end
