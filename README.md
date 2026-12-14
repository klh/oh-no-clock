# Oh No Clock

[Watch the clock](https://oh-ai.com/oh-no-clock/) · [GitHub Pages](https://klh.github.io/oh-no-clock/) · [Threads case study](https://threads.dk/work/oh-no-clock/) · [Full source](https://github.com/klh/oh-no-clock/tree/source)

The clock preloads an HD movie while showing local time for five seconds. Each unedited Midjourney film plays to the end, then the clock immediately shows the current time. The 1152 × 768 takes from upscaled 4K stills play in shuffled rounds. Each film plays once per round in random order, independent of setting or colour. At least two other films play before the same file can repeat across rounds. The standalone web clock remembers started films across reloads when browser storage is available. Run `node test-shuffle.mjs` to check spacing and round coverage. The web sound switch plays a synthesized shore loop. Screensavers are silent.

## Add films without a new installer

On the source branch, put unedited H.264 MP4s in site/films. Name them lake-step.mp4 or similar, using the prefix before the first hyphen to group takes by scene. Use lowercase letters, digits and hyphens, 5–30 seconds, at least 1152 × 720, at most 32 MiB each. Run `npm run build` with ffprobe installed, review the generated files, commit site/films, site/films.json and site/catalogue.js, then run `git push origin HEAD:source` and `git subtree push --prefix site origin main`.

Both screensavers check the live catalogue on startup and hourly. They verify SHA-256 before caching missing movies, keep the last complete set offline and include a bundled fallback. The website fetches individual films on demand.

## Build from the project root

For the production web build, run `npm run build` on the source branch. This registers the clock URL with the sibling oh-ai checkout, refreshes the catalogue and uses the returned URL for sharing metadata. Set OH_AI_DIR to an absolute checkout path for another layout. Run `npm run build -- --check` to check registration without adding claims. For a standalone build without access to the private domain registry, use `node catalogue.mjs` and serve site/.

- macOS with Command Line Tools and the Threads signing identity — run `bash mac/build.sh`. This produces a timestamped Developer ID signed Universal bundle. It is not notarized. To smoke test, run `clang -fobjc-arc -fmodules -framework Cocoa -framework WebKit -framework ScreenSaver mac/test.m -o build/test && build/test`.
- Windows with .NET Framework 4.8 and Media Foundation — run `bash windows/build.sh` with the .NET SDK and zip. The unsigned .scr and .exe cache films under LocalAppData/OhNoClock. Use /s to run, /p HWND to preview, or /c to show configuration information.
- Audio — install numpy and scipy, run `python3 ambient.py` with a studio directory present, then encode with `ffmpeg -i studio/shore.wav -b:a 128k site/shore.m4a`.

The 1.5 archives bundle 13 films for offline use and fetch the remaining films from the live catalogue. Install 1.5 to update the shuffle logic.

## Embed

Click Embed on the main clock to copy a responsive iframe directly. Open [Embed the clock](https://oh-ai.com/oh-no-clock/#embed) to copy responsive iframe HTML for landscape, portrait or both. The paired player renders one film in two sizes. Both modes are silent. Sites with a restrictive Content Security Policy need to permit https://oh-ai.com in their frame-src directive.
