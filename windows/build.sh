#!/bin/bash
set -eu
mkdir -p build site/downloads
node offline.mjs
dotnet build windows -c Release
install -m 755 windows/bin/Release/net48/OhNoClock.exe build/OhNoClock.scr
install -m 755 windows/bin/Release/net48/OhNoClock.exe build/OhNoClock.exe
zip -j -q site/downloads/OhNoClock-Windows.zip build/OhNoClock.scr build/OhNoClock.exe
