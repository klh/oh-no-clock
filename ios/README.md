# Oh No Clock for iPhone and iPad

Open `OhNoClock.xcodeproj` and run the shared OhNoClock scheme on iOS 18 or later. Keep the sibling `site` directory in place. The app bundles the film catalogue, videos and ambient audio directly from it.

Add Oh No Clock from the Home Screen widget gallery in the small or medium size. SwiftUI formats the system clock with seconds. WidgetKit schedules colour and dance still transitions roughly five minutes apart. Tap the widget for full motion and optional sound.

Run Product → Test for the settings smoke test. To verify the clock independently, leave the app, watch the seconds on the Home Screen and tap the widget to reopen the app. In airplane mode, verify a film plays to completion and the clock resumes at local time.

Store copy, review notes and simulator screenshots are in [Store/en-US](Store/en-US/listing.md). Both the app and widget require signing with the Threads team for distribution.
