"""Synthetic linked stereo and matched-level regressions. No licensed samples needed."""

import subprocess as sp
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from balance import RATE, band, blend, encode, measure_windows, render, tame
from scipy.io import wavfile


class BalanceTests(unittest.TestCase):
    def setUp(self):
        t = np.arange(4 * RATE) / RATE
        self.base = np.sin(t * 2 * np.pi * 200)
        self.edge = np.sin(t * 2 * np.pi * 3100)
        self.pan = np.array([0.7, 0.4])[None, :]

    def test_presence_ride_is_selective_and_stereo(self):
        x = (0.1 * self.base + 0.14 * self.edge)[:, None] * self.pan
        x[2 * RATE :] *= 0.02
        before = x.copy()
        tame(x, 1850, 4900, -21, -17, 6, 0.6, 10)

        def rel(s):
            return np.linalg.norm(band(x, 2200, 4000)[s]) / np.linalg.norm(
                band(before, 2200, 4000)[s]
            )

        self.assertLess(rel(slice(5000, RATE)), 0.62)
        self.assertGreater(rel(slice(3 * RATE, -5000)), 0.99)
        self.assertLess(
            abs(
                1
                - np.linalg.norm(band(x, 100, 450))
                / np.linalg.norm(band(before, 100, 450))
            ),
            0.003,
        )
        np.testing.assert_allclose(x[:, 0] * 4, x[:, 1] * 7, atol=1e-6)

    def test_no_reaction_to_input_gain(self):
        bed = 0.1 * self.base[:, None] * self.pan
        full = bed + 0.15 * self.edge[:, None] * self.pan
        a, _ = blend(full, bed, -1, 5)
        b, _ = blend(full / 4, bed / 4, -1, 5)
        np.testing.assert_allclose(a, b * 4, atol=1e-6)
        with self.assertRaises(ValueError):
            blend(full, full, -1, 5)
        with self.assertRaises(ValueError):
            blend(full, bed[1:], -1, 5)

    def test_delivery_is_measured_after_encoding(self):
        with tempfile.TemporaryDirectory() as root:
            p = Path(root) / "proof.mp3"
            s = (0.12 * self.base + 0.08 * self.edge)[:, None] * self.pan
            encode(s, p, -19)
            a = measure_windows(p)
            self.assertLessEqual(a["dbtp"], -2)
            self.assertLessEqual(abs(a["lufs"] + 19), 0.35)
            self.assertEqual(a["frames"], len(s))

    def test_edit_bounds_and_destination(self):
        with tempfile.TemporaryDirectory() as root:
            a, b = Path(root) / "full.wav", Path(root) / "bed.wav"
            wavfile.write(
                a,
                RATE,
                ((self.base + self.edge)[:, None] * self.pan * 4000).astype(np.int16),
            )
            wavfile.write(
                b, RATE, (self.base[:, None] * self.pan * 4000).astype(np.int16)
            )
            dst = Path(root) / "listen.mp3"
            for opts in [{"end": 0}, {"fade": float("inf")}, {"start": -1}]:
                with self.assertRaises(ValueError):
                    render(a, b, dst, -19, -1, 5, **opts)
                self.assertFalse(dst.exists())
            target = Path(root) / "outside"
            dst.symlink_to(target)
            with self.assertRaises(ValueError):
                render(a, b, dst, -19, -1, 5)
            self.assertFalse(target.exists())
            dst.unlink()
            dst.write_bytes(b"keep me")
            with self.assertRaises(ValueError):
                render(a, b, dst, -19, -1, 5)
            self.assertEqual(dst.read_bytes(), b"keep me")

    def test_cli_bad_input(self):
        with tempfile.TemporaryDirectory() as root:
            src = Path(root) / "bad.wav"
            src.write_bytes(b"not a WAV")
            dst = Path(root) / "listen.mp3"
            result = sp.run(
                [
                    sys.executable,
                    str(Path(__file__).with_name("balance.py")),
                    str(src),
                    str(src),
                    str(dst),
                ],
                check=False,
                capture_output=True,
                text=True,
            )
            self.assertEqual(result.returncode, 2)
            self.assertNotIn("Traceback", result.stderr)
            self.assertFalse(dst.exists())


if __name__ == "__main__":
    unittest.main()
