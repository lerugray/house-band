# House Band on stage

The landing page uses plain JavaScript. The six musicians are drawn on a 256 × 144 canvas. The score supplies their cues and the playing audio supplies the clock. The canvas rests when playback pauses, the stage leaves the viewport or the visitor requests reduced motion.

## Preview

From the repository root with Node 22+ and FFmpeg available, run the following commands.

```sh
npm ci
(cd site/demos && npm ci && node build.mjs)
node app/build.mjs
cp dist/audition-room.html site/
node site/tools/serve.mjs
```

Visit http://127.0.0.1:4173/. The opening set, mix comparison and After Closing are included. The two animated walkthroughs use the local bundles under `site/demos/dist/`.

## Recordings and scores

- `scores/set/` holds the three new eight-bar scores. Each has a 64-step A and B section. Render one with `node bin/house-band.mjs render site/scores/set/night.json -o velvet.wav`. The previews trim only the silent tail, fade the final 100 ms and target −19 LUFS. Durations in set order are 15.3, 21.4 and 27.8 seconds.
- `band-loop.spec.json` is the two-bar House Loop in UTF-8. The listening copy uses seconds 1 to 5 of the original padded loop at the same target.
- `audio/set/before.mp3` and `after.mp3` come from [the sampler comparison](../tools/sample-balance/README.md).
- [NOTICE.md](../NOTICE.md) lists the credits. The corresponding waveform files under `peaks/set/` come from `node site/tools/peaks.mjs`, which regenerates all local waveforms.

## Page-only recordings

The Darkness and Appendix N soundtrack renders in `audio/darkness/`, `audio/appendix-n/`, `audio/ab/` and `audio/examples/` are all rights reserved. They stream on the site only. The Pages workflow stages them directly into the deployment artifact from a separate source. It checks the SHA-256 and byte count of each recording against [SOURCES.md](SOURCES.md).

## Verify and regenerate

```sh
npx playwright install chromium
node site/tools/check-links.mjs
node site/tools/set.test.mjs
node site/tools/share.mjs
```

The browser test checks playback, the presence of all six faces, reduced motion, the mix switch, layout at 15 widths, both animated walkthroughs at six widths and all four links through to playback in the Audition Room. To run with Firefox, install that Playwright browser and set `BROWSER=firefox`. Set `CHROMIUM_PATH` or `FIREFOX_PATH` for an existing browser binary.

The share script renders `og.png` at 1200 × 630 from the actual stage and heading. The full soundtrack player and layout tests in `tools/player.test.mjs` and `tools/look-gate.mjs` require the page-only recordings. Set `HB_SITE_URL` to the deployed URL with a trailing slash to test it directly.
