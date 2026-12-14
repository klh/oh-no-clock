@import WebKit;
#import <CommonCrypto/CommonDigest.h>

// The local page can only request a SHA-256 digest or the
// catalogue itself. Network locations never come from remote data.
@interface FilmStore : NSObject <WKScriptMessageHandlerWithReply>
@end
@implementation FilmStore
- (void)userContentController:(WKUserContentController *)controller
      didReceiveScriptMessage:(WKScriptMessage *)message
                 replyHandler:(void (^)(id, NSString *))reply {
    if (!message.frameInfo.mainFrame || ![message.frameInfo.request.URL isFileURL] ||
        ![message.body isKindOfClass:NSDictionary.class]) {reply(nil,@"Invalid origin");return;}
    NSString *key = message.body[@"key"];
    NSString *op = message.body[@"op"];
    if (![key isKindOfClass:NSString.class] || ![op isKindOfClass:NSString.class] ||
        ![[NSPredicate predicateWithFormat:@"SELF MATCHES %@",@"(catalogue|[0-9a-f]{64})"] evaluateWithObject:key]) {
        reply(nil,@"Invalid key");return;
    }
    BOOL manifest = [key isEqual:@"catalogue"];
    NSURL *cache = [[NSFileManager.defaultManager URLsForDirectory:NSCachesDirectory inDomains:NSUserDomainMask].firstObject URLByAppendingPathComponent:@"io.github.klh.ohnoclock"];
    NSURL *file = [cache URLByAppendingPathComponent:key];
    NSString *payload = message.body[@"data"];
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY,0), ^{
        NSData *bytes = nil;
        BOOL write = [op isEqual:@"put"];
        if (write && [payload isKindOfClass:NSString.class]) {
            bytes = [[NSData alloc] initWithBase64EncodedString:payload options:0];
        } else if ([op isEqual:@"get"]) bytes = [NSData dataWithContentsOfURL:file];
        if (bytes.length > (manifest ? 65536 : 33554432)) bytes = nil;
        if (bytes && !manifest) {
            unsigned char hash[CC_SHA256_DIGEST_LENGTH];
            CC_SHA256(bytes.bytes,(CC_LONG)bytes.length,hash);
            NSMutableString *digest=[NSMutableString string];
            for(int i=0;i<CC_SHA256_DIGEST_LENGTH;i++) [digest appendFormat:@"%02x",hash[i]];
            if (![digest isEqual:key]) bytes=nil;
        }
        id result = nil;
        if (write && bytes) {
            [NSFileManager.defaultManager createDirectoryAtURL:cache withIntermediateDirectories:YES attributes:nil error:nil];
            result = @([bytes writeToURL:file atomically:YES]);
        } else if (bytes) result=[bytes base64EncodedStringWithOptions:0];
        dispatch_async(dispatch_get_main_queue(), ^{reply(result ?: NSNull.null,nil);});
    });
}
@end
