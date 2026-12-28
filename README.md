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

The /play/ route is a browser implementation of the core player. Relative links also work under /Reverie/play/ on GitHub Pages. Serve docs over HTTP to test ES modules. No build step is needed.

The bundled demos use a silent clock. Real songs play from browser file handles via local blob URLs. The player does not send audio, metadata or lyrics to a server. Only display preferences are stored locally. The queue is in memory. A matching LRC can accompany a song, or a listener can use the editor to save their own copy. The feedback link opens the main site's separate form with Web player selected.
