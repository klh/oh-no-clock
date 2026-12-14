# Oh No Clock

Open site/index.html in a browser or serve site/ as static files. The deployed copy lives at https://klh.github.io/oh-no-clock/. The public repository contains the site and packaged downloads. Platform source lives in this workspace.

Five local clock seconds alternate with five seconds of H.264 dance film. Files 0–5 rotate once per minute. Film 6 replaces the first dance after each hour. The footage is synthetic. The six takes were made with Midjourney from three ensemble prompts. Raw takes live in the untracked studio directory. The web sound switch plays a one-minute synthesized stereo shore loop. Screensavers are silent.

## Build from the project root

- macOS 12+ with Command Line Tools installed — run `bash mac/build.sh`. This produces an ad hoc signed Universal bundle. It is not notarized. To smoke test, run `clang -fobjc-arc -fmodules -framework Cocoa -framework WebKit -framework ScreenSaver mac/test.m -o build/test && build/test`.
- Windows with .NET Framework 4.8 and Media Foundation — run `bash windows/build.sh` with the .NET SDK and zip. The unsigned .scr embeds films and caches them under LocalAppData/OhNoClock. Use /s to run, /p HWND to preview, or /c to show configuration information.
- Audio — install numpy and scipy, run `python3 ambient.py` with a studio directory present, then encode with `ffmpeg -i studio/shore.wav -b:a 128k site/shore.m4a`.

To publish after committing changes, use `git subtree push --prefix site origin main`. Only the site subtree is public.
