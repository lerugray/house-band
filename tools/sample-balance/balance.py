"""Offline pass for paired House Band renders. Never modifies the score or the input WAVs."""

import argparse
import hashlib
import json
import math
import os
import re
import subprocess as sp
import tempfile
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.ndimage import (
    gaussian_filter1d,
    maximum_filter1d,
    minimum_filter1d,
    uniform_filter1d,
)
from scipy.signal import butter, sosfiltfilt

RATE = 44100
HOP = 441  # envelope control every 10 ms, shared between channels


def amp(db):
    return 10 ** (db / 20)


def db(v):
    return 20 * np.log10(np.maximum(v, 1e-10))


def pcm(path):
    rate, data = wavfile.read(path)
    if rate != RATE or data.ndim != 2 or data.shape[1] != 2 or data.dtype != np.int16:
        raise ValueError(f"{path}: need stereo PCM16 WAV at {RATE} Hz")
    if len(data) < RATE or not np.any(data):
        raise ValueError(f"{path}: no usable programme")
    return data.astype(np.float32) / 32768


def levels(audio, steps=8):
    short = audio[: len(audio) // HOP * HOP].reshape(-1, HOP * 2)
    ms = np.mean(short**2, axis=1, dtype=np.float64)
    return db(np.sqrt(np.maximum(uniform_filter1d(ms, size=steps), 0)))


def envelope(curve, frames):
    where = np.arange(len(curve)) * HOP + HOP // 2
    return np.interp(np.arange(frames), where, amp(curve)).astype(np.float32)[:, None]


def band(x, lo, hi):
    sos = butter(2, [lo, hi], fs=RATE, btype="bandpass", output="sos")
    return sosfiltfilt(sos, x, axis=0).astype(np.float32)


def knee(over, width=4):
    # Smooth onset. Below the knee, leave gain exactly at unity.
    return np.where(
        over > width / 2, over, np.maximum(over + width / 2, 0) ** 2 / (2 * width)
    )


def tame(x, lo, hi, ref, threshold, depth, rate, span):
    # The band's absolute strength matters: never duck a quiet passage just
    # because its spectrum has little bass. The detector is stereo linked.
    tone = band(x, lo, hi)
    amount = np.minimum(depth, rate * knee(levels(tone, span) - ref - threshold))
    amount = gaussian_filter1d(maximum_filter1d(amount, size=5), sigma=3.2)
    x += tone * (envelope(-amount, len(x)) - 1)
    return round(float(np.max(amount)), 2)


def blend(full, bed, trim, presence):
    if len(bed) != len(full) or full.shape != bed.shape:
        raise ValueError("Align both renders at the same frame before subtraction")
    if not -9 <= trim <= 0 or not 0 <= presence <= 8:
        raise ValueError("Review trim and presence limits")
    lead = full - bed
    if np.max(np.abs(lead)) < 0.0001:
        raise ValueError(
            "No isolated part. Check patch overrides and the actual sounding voice"
        )
    if np.max(np.abs(lead)) > 1.5:
        raise ValueError("Check reference render alignment and gain")
    bed = bed.copy()
    ref = np.percentile(levels(full, 40), 80)
    # Work on the isolated lead and backing before applying the slow mix ride.
    report = {
        "leadPresenceDb": tame(lead, 1850, 4900, ref, -17, presence, 0.60, 10),
        "leadEdgeDb": tame(lead, 5100, 9200, ref, -22, 3.2, 0.43, 5),
        "bedPresenceDb": tame(bed, 2000, 5100, ref, -14, 2.5, 0.32, 10),
        "bedAttackDb": tame(bed, 4600, 10500, ref, -19, 4.0, 0.47, 3),
    }
    relative = levels(lead, 32) - np.maximum(levels(bed, 75), ref - 9)
    ride = np.minimum(3, knee(relative - 2.5) * 0.35)
    lead *= envelope(trim - gaussian_filter1d(ride, 12), len(lead))
    y = lead + bed
    # Approximate perceptual emphasis for control only. Measure actual LUFS
    # independently using the encoded file and FFmpeg's EBU R128 implementation.
    energy = levels(y + 0.7 * band(y, 1400, 6500), 110)
    active = energy[energy > np.percentile(energy, 90) - 27]
    ride = np.minimum(4.6, 0.64 * knee(energy - np.percentile(active, 45)))
    ride = gaussian_filter1d(ride, 46)
    report["mixRideDb"] = round(float(np.max(ride)), 2)
    report["leadTrimDb"] = trim
    return y * envelope(-ride, len(y)), report


def meter(file):
    p = sp.run(
        [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-nostats",
            "-i",
            str(Path(file).absolute()),
            "-af",
            "ebur128=peak=true",
            "-f",
            "null",
            "-",
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    text = p.stderr.split("Summary:")[-1]
    loudness = re.search(r"I:\s+(-?[\d.]+) LUFS", text)
    peak = re.search(r"Peak:\s+(-?[\d.]+) dBFS", text)
    if not loudness or not peak:
        raise ValueError(
            "Could not measure loudness and true peak. Check for digital silence."
        )
    result = {"lufs": float(loudness[1]), "dbtp": float(peak[1])}
    if result["lufs"] <= -70:
        raise ValueError("Signal below the loudness measurement gate")
    return result


def encode(y, output, target):
    output = Path(output)
    if output.suffix.lower() != ".mp3" or os.path.lexists(output):
        raise ValueError("Provide a fresh .mp3 destination")
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "measured.wav"
        wavfile.write(wav, RATE, y.astype(np.float32))
        raw = meter(wav)
        ceiling = -2.9
        gain = target - raw["lufs"]
        for _ in range(4):
            z = y * amp(gain)
            peak = np.max(abs(z), axis=1)
            reduction = np.minimum(1, amp(ceiling) / np.maximum(peak, 1e-9))
            # Minimum within 8 ms then smooth over 4 ms. Recheck the actual
            # codec's intersample peaks and step down if necessary.
            g = uniform_filter1d(minimum_filter1d(reduction, 705), 353)
            z *= g[:, None]
            wavfile.write(wav, RATE, z.astype(np.float32))
            encoded = Path(tmp) / "listen.mp3"
            sp.run(
                [
                    "ffmpeg",
                    "-nostdin",
                    "-v",
                    "error",
                    "-y",
                    "-i",
                    str(wav),
                    "-codec:a",
                    "libmp3lame",
                    "-b:a",
                    "192k",
                    "-write_xing",
                    "1",
                    str(encoded),
                ],
                check=True,
            )
            result = meter(encoded)
            if result["dbtp"] <= -2 and abs(result["lufs"] - target) <= 0.35:
                report = measure_windows(encoded)
                # Publish only after measuring the decoded MP3. A concurrent run
                # or dangling symlink must never redirect or replace the output.
                with output.open("xb") as dest:
                    dest.write(encoded.read_bytes())
                return {**report, "peakReductionDb": round(float(-db(g.min())), 2)}
            ceiling -= max(0, result["dbtp"] + 2.3)
            gain += target - result["lufs"]
        raise ValueError(f"Check peaks and loudness by hand: {result}")


def measure_windows(path):
    y = np.frombuffer(
        sp.check_output(
            [
                "ffmpeg",
                "-nostdin",
                "-v",
                "error",
                "-i",
                str(Path(path).absolute()),
                "-ar",
                str(RATE),
                "-ac",
                "2",
                "-f",
                "f32le",
                "-",
            ]
        ),
        dtype="<f4",
    ).reshape(-1, 2)

    def span(l):
        return np.percentile(l, 99) - np.percentile(l, 20)

    loud = meter(path)
    presence = levels(band(y, 2000, 5000), 25)
    edge = levels(band(y, 5000, 9500), 5)
    # Normalised to a common integrated level. Merely turning down a cue
    # cannot improve the bright-window measures.
    return {
        **loud,
        "frames": len(y),
        "presence99": round(float(np.percentile(presence, 99) - loud["lufs"]), 2),
        "edge99": round(float(np.percentile(edge, 99) - loud["lufs"]), 2),
        "range3s": round(float(span(levels(y, 300))), 2),
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
    }


def render(a, b, out, target, trim, presence, start=0, end=None, fade=0.15):
    full, bed = pcm(a), pcm(b)
    if end is None:
        end = len(full)
    if not math.isfinite(fade) or not 0 < fade < (end - start) / RATE:
        raise ValueError("Fade must fit inside the selected audio")
    if not 0 <= start < end <= len(full) or end - start < RATE:
        raise ValueError("Invalid edit points")
    if len(bed) > len(full) or len(full) - len(bed) > 2 * RATE:
        raise ValueError("Check render lengths")
    if len(bed) < len(full):
        if np.max(abs(bed[-441:])) > 0.003:
            raise ValueError("Muted version stops before its tail finishes")
        bed = np.pad(bed, ((0, len(full) - len(bed)), (0, 0)))
    y, report = blend(full[start:end], bed[start:end], trim, presence)
    n = int(fade * RATE)
    if not 2 <= n < len(y):
        raise ValueError("Invalid tail")
    y[-n:] *= np.linspace(1, 0, n)[:, None]
    if start:
        y[:220] *= np.linspace(0, 1, 220)[:, None]
    return {
        **report,
        **encode(y, out, target),
        "start": start,
        "end": end,
        "trim": trim,
        "presence": presence,
        "target": target,
        "tailSec": fade,
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("full", type=Path)
    p.add_argument("muted", type=Path)
    p.add_argument("new_mp3", type=Path)
    p.add_argument("--trim", type=float, default=-1.5)
    p.add_argument("--presence", type=float, default=5)
    p.add_argument("--target", type=float, choices=[-19.0, -21.0], default=-19.0)
    p.add_argument("--start", type=int, default=0)
    p.add_argument("--end", type=int)
    p.add_argument("--fade", type=float, default=0.15)
    args = p.parse_args()
    if os.path.lexists(args.new_mp3) or args.new_mp3.suffix.lower() != ".mp3":
        p.error("Provide a fresh .mp3 destination")
    try:
        result = render(
            args.full,
            args.muted,
            args.new_mp3,
            args.target,
            args.trim,
            args.presence,
            args.start,
            args.end,
            args.fade,
        )
    except sp.CalledProcessError as exc:
        p.error(
            f"FFmpeg failed (exit {exc.returncode}). Check for libmp3lame and ebur128."
        )
    except (ValueError, OSError, EOFError) as exc:
        p.error(str(exc) or "Invalid input WAV")
    print(json.dumps(result, indent=2))
