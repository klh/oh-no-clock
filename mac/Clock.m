@import ScreenSaver;
@import WebKit;

@interface FilmStore : NSObject <WKScriptMessageHandlerWithReply>
@end

@interface OhNoClock : ScreenSaverView
@property (strong) WKWebView *browser;
@end

@implementation OhNoClock
- (void)startAnimation {
    [super startAnimation];
    if (self.browser) return;
    NSURL *file = [[NSBundle bundleForClass:self.class] URLForResource:@"index" withExtension:@"html"];
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    [config.userContentController addScriptMessageHandlerWithReply:[FilmStore new] contentWorld:WKContentWorld.pageWorld name:@"filmCache"];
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
- (BOOL)hasConfigureSheet { return YES; }
- (NSWindow *)configureSheet {
    NSAlert *alert=[NSAlert new];
    alert.messageText=@"Oh No Clock";
    alert.informativeText=@"By Threads. New dance films download automatically. The screensaver plays silently, even when offline.";
    [alert addButtonWithTitle:@"Done"];
    [alert addButtonWithTitle:@"View at threads.dk"];
    for (NSButton *button in alert.buttons) {
        button.target=self;
        button.action=@selector(closeSettings:);
    }
    return alert.window;
}
- (void)closeSettings:(NSButton *)button {
    [button.window.sheetParent endSheet:button.window];
    if ([button.title isEqual:@"View at threads.dk"])
        [NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"https://threads.dk/work/oh-no-clock/"]];
}
- (void)animateOneFrame {}
@end
