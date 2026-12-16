# Tame one part of a mix

When a lead sounds right in the verse but bites in the high register, a fixed volume change can bury the quiet notes. This optional offline tool uses two aligned renders to measure the lead against its backing. It can ease the loudest attacks and upper mids while the notes, timing and stereo placement stay put.

[Hear the sampler comparison](https://lerugray.github.io/house-band/#mix). Both recordings use the same performance, MP3 settings, end fade and loudness target. Switch at the point where the square lead comes in.

## Run the example

Start in the repository root with Node 22+, Python 3.10+ and FFmpeg with libmp3lame and the ebur128 filter. Use a Python environment with NumPy and SciPy. The JavaScript renderer works independently of these extra tools.

```sh
npm ci
python -m pip install numpy scipy
python tools/sample-balance/demo.py
```

Each run makes a fresh folder in `runs/` with the full performance, a second render with only the lead gain set to zero, the two MP3s and a JSON report. The source is [the included sampler score](../../examples/sampler-demo-spec.json). See [credits](../../NOTICE.md).

## Use your own performance

Render a full mix and a second version with one part muted at the patch output, including its effect sends. Keep the same start, seed, effects and all the same events. Removing a note can change the next note’s timing. Check per-note patch overrides. Shared nonlinear effects mean the difference between the two renders also contains their response to the lead.

```sh
python tools/sample-balance/balance.py full.wav muted.wav preview.mp3 --trim -1.5 --presence 5 --target -19
```

- Supply 44.1 kHz stereo PCM16 WAVs at least one second long. Align them to the frame. The tool checks lengths but cannot detect every offset. A muted tail up to two seconds shorter is padded if its last 10 ms are quiet.
- Give the preview a fresh filename. The tool never replaces an existing file.
- The lead trim ranges from −9 to 0 dB. Presence sets the maximum lead reduction around 2–5 kHz, from 0 to 8 dB. This setting leaves the separate attack and overall level controls active.
- Choose a delivery target of −19 or −21 LUFS. Optional `--start` and exclusive `--end` count stereo frames. The final fade defaults to 0.15 seconds. Use this for pieces with an ending. A seamless loop needs its own edit.
- The report measures the encoded MP3. The tool checks for loudness within 0.35 LUFS of target and a true peak at or below −2 dBTP. Compare the two previews at matched level and check the musical result by ear.

The two channels share a gain envelope sampled every 10 ms. The report includes upper-mid and high-frequency readings at the 99th percentile relative to integrated loudness. Lowering the entire mix alone will barely change these numbers. The three-second range describes how much the level moves over time.
