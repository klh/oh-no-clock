#!/bin/bash
set -eu
dest=build/OhNoClock.saver/Contents
mkdir -p "$dest"/{MacOS,Resources} site/downloads
install -m 644 mac/Info.plist "$dest/"
node offline.mjs
rsync -a --delete --exclude downloads --exclude shore.m4a --exclude films site/ "$dest/Resources/"
rsync -a --delete build/offline/films/ "$dest/Resources/films/"
install -m 644 build/offline/{films.json,catalogue.js} "$dest/Resources/"
clang -fobjc-arc -fmodules -O2 -bundle -arch arm64 -arch x86_64 -mmacosx-version-min=12.0 -framework ScreenSaver -framework WebKit -framework Cocoa mac/Clock.m mac/FilmStore.m -o "$dest/MacOS/OhNoClock"
lipo -archs build/OhNoClock.saver/Contents/MacOS/OhNoClock | rg 'x86_64 arm64|arm64 x86_64'
codesign --force --options runtime --timestamp --sign "Developer ID Application: Threads (X6L9KR57XX)" build/OhNoClock.saver
codesign --verify --strict --all-architectures build/OhNoClock.saver
ditto -c -k --norsrc --keepParent build/OhNoClock.saver site/downloads/OhNoClock-macOS.zip
