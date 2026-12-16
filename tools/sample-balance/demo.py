"""Render and compare the sampler example in a new directory under runs/."""

import json
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from balance import RATE, encode, pcm, render

ROOT = Path(__file__).resolve().parents[2]


def main():
    (ROOT / "runs").mkdir(exist_ok=True)
    out = Path(tempfile.mkdtemp(prefix="sampler-", dir=ROOT / "runs"))
    print(f"Writing the comparison to {out}")
    source = ROOT / "examples/sampler-demo-spec.json"
    spec = json.loads(source.read_text(encoding="utf8"))
    spec["sampleVoices"]["lead"]["gain"] = 0
    muted = out / "muted.json"
    muted.write_text(json.dumps(spec, indent=2), encoding="utf8")
    a, b = out / "full.wav", out / "muted.wav"
    for score, wav in [(source, a), (muted, b)]:
        subprocess.run(
            [
                "node",
                "bin/house-band.mjs",
                "render",
                str(score),
                "--pack",
                "sample-packs/sampler-demo-17",
                "-o",
                str(wav),
            ],
            cwd=ROOT,
            check=True,
        )
    # Match the tail fade and delivery target for a fair comparison.
    raw = pcm(a)
    n = int(0.15 * RATE)
    raw[-n:] *= np.linspace(1, 0, n)[:, None]
    result = {
        "before": encode(raw, out / "before.mp3", -19),
        "after": render(a, b, out / "after.mp3", -19, -2, 5),
    }
    (out / "report.json").write_text(json.dumps(result, indent=2), encoding="utf8")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
