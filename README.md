# Reverie

[Visit the download site](https://reverieplayer.vercel.app/)

This repository contains the download site, feedback endpoint and published installers for Windows and Android. Application source and signing keys are maintained separately.

Vercel publishes the production site from docs on main. [GitHub Pages](https://yashmishra9.github.io/Reverie/) also publishes the docs folder from main. No build step is required. Keep links relative so they work under /Reverie/.

For a release, replace the installer, update the links, version information and SHA-256 files together, and verify the downloaded files against the release hashes after deployment.

## Feedback

Both sites send the listening notes form to the production Vercel endpoint. Only the production project needs a private Blob store. The SDK uses Vercel's project credentials. Do not commit local environment files.

Open Storage in the Vercel project and browse the private feedback store. Each submission is a JSON file under `feedback/YYYY-MM-DD/` (UTC). Records contain the release version, timestamp, platform, motion preference and two text answers. The public API only accepts submissions. Copy, Save text and Share remain available if delivery fails.

Run `npm ci` and `npm test` for handler checks with mock storage. Test the actual form on production after deployment, including the Pages origin.

## Browser player

Serve docs over HTTP and open /play/. The same build also runs under /Reverie/play/ on GitHub Pages. The desktop home uses the scene picker. Compact portrait layouts use the clock and record. Both use the same HTML audio element and lyric clock.

Open files or a folder to play local audio. Include a matching LRC or open it separately. The preview button runs a silent clock. Ctrl+K searches the local library and ? opens the keyboard guide. Choose Library → Keep queue on device or save a playlist to retain copies in this browser. The app uses IndexedDB for audio and saved lyrics, and localStorage for preferences, song settings, playlist order, playback position and opt-in Memories. Clearing site data removes these copies. Keep the originals. Feedback opens the separate website form with Web player selected.

The service worker caches the static player and scene artwork, never audio, lyrics, feedback or installers. Change the cache version in docs/play/sw.js when deploying player changes. Close existing tabs after an update. Browser playback, lock screen controls, fullscreen and recording depend on browser support. The clip recorder renders a silent vertical video with the current scene palette and local cues.

Run npm test for feedback, timing and library tests. For a manual check, play a pair of local tracks and matching lyrics, save the queue, then reload offline after the worker has finished installing. Check the active song, position, playlist and lyric offset. Test the compact controls and full-size layout before release.
