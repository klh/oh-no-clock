#!/bin/bash
set -eu
mkdir -p build site/downloads
dotnet build windows -c Release
install -m 755 windows/bin/Release/net48/OhNoClock.exe build/OhNoClock.scr
zip -j -q site/downloads/OhNoClock-Windows.zip build/OhNoClock.scr
