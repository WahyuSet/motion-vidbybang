"""Uji unit align-vo.py: vocab dari Daftar Ejaan Resmi & rekonsiliasi kata Whisper ke naskah bersih.
Jalankan: python -m unittest studio/engine/test_align_vo.py
"""
import importlib.util
import os
import tempfile
import unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location("align_vo", Path(__file__).with_name("align-vo.py"))
align_vo = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(align_vo)

SCRIPT_WITH_SECTION = """# Naskah VO: Uji

## Daftar Ejaan Resmi (untuk Whisper --script)
Maluku, Run, Nathaniel Courthope, VOC, 1667, Breda

## Peta Visual Short
| Kalimat | Gambar yang tampil | Status aset |
|---|---|---|
| Satu pulau | Foto Pulau Run | CARI |

## Versi Short
Pulau di Maluku ini kecil. Status quo berubah di Breda.
"""

SCRIPT_NO_SECTION = """# Naskah VO
Pejabat Spanyol memerintahkan pembakaran quipu di Cusco.
"""


def W(w, a, b):
    return {"w": w, "a": a, "b": b}


def seg(words):
    return {"a": words[0]["a"], "b": words[-1]["b"], "t": " ".join(x["w"] for x in words), "words": words}


def write_tmp(text):
    fd, p = tempfile.mkstemp(suffix=".md")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)
    return p


class TestVocab(unittest.TestCase):
    def test_vocab_only_from_ejaan_section(self):
        p = write_tmp(SCRIPT_WITH_SECTION)
        try:
            prompt, vocab = align_vo.parse_script_vocab(p)
        finally:
            os.remove(p)
        low = [v.lower() for v in vocab]
        self.assertIn("courthope", low)
        self.assertIn("breda", low)
        self.assertNotIn("status", low)
        self.assertNotIn("gambar", low)
        self.assertNotIn("pulau", low)
        self.assertIn("Nathaniel Courthope", prompt)

    def test_fallback_without_section(self):
        p = write_tmp(SCRIPT_NO_SECTION)
        try:
            _prompt, vocab = align_vo.parse_script_vocab(p)
        finally:
            os.remove(p)
        self.assertIn("Spanyol", vocab)
        self.assertIn("Cusco", vocab)


class TestReconcileToText(unittest.TestCase):
    def test_merges_split_word(self):
        segs = [seg([W("Monopoli", 0.0, 0.5), W("itu", 0.5, 0.7), W("baru", 0.7, 1.0), W("Run", 1.0, 1.2), W("tuh.", 1.2, 1.5)])]
        out = align_vo.reconcile_to_text(segs, "Monopoli itu baru runtuh.")
        ws = out[0]["words"]
        self.assertEqual([w["w"] for w in ws], ["Monopoli", "itu", "baru", "runtuh."])
        self.assertEqual((ws[3]["a"], ws[3]["b"]), (1.0, 1.5))
        self.assertEqual(out[0]["t"], "Monopoli itu baru runtuh.")

    def test_replaces_misheard_word_keeping_timing(self):
        segs = [seg([W("Run", 0.0, 0.3), W("Status-satunya", 0.3, 1.1), W("pijakan", 1.1, 1.6)])]
        out = align_vo.reconcile_to_text(segs, "Run satu-satunya pijakan")
        ws = out[0]["words"]
        self.assertEqual([w["w"] for w in ws], ["Run", "satu-satunya", "pijakan"])
        self.assertEqual((ws[1]["a"], ws[1]["b"]), (0.3, 1.1))

    def test_fixes_casing_on_equal_words(self):
        segs = [seg([W("Pulau", 0.0, 0.4), W("Kecil", 0.4, 0.8)])]
        out = align_vo.reconcile_to_text(segs, "pulau kecil")
        self.assertEqual([w["w"] for w in out[0]["words"]], ["pulau", "kecil"])

    def test_drops_extra_and_fills_missing_word(self):
        segs = [seg([W("Belanda", 0.0, 0.5), W("eh", 0.5, 0.6), W("melepas", 0.6, 1.2)])]
        out = align_vo.reconcile_to_text(segs, "Belanda rela melepas")
        ws = out[0]["words"]
        self.assertEqual([w["w"] for w in ws], ["Belanda", "rela", "melepas"])
        for x, y in zip(ws, ws[1:]):
            self.assertLessEqual(x["b"], y["a"] + 1e-9)
            self.assertLess(x["a"], x["b"])

    def test_keeps_segment_boundaries(self):
        segs = [
            seg([W("Pulau", 0.0, 0.4), W("ini", 0.4, 0.6)]),
            seg([W("Kenapa", 2.0, 2.4), W("Run", 2.4, 2.6)]),
        ]
        out = align_vo.reconcile_to_text(segs, "Pulau ini.\n\nKenapa Run?")
        self.assertEqual(len(out), 2)
        self.assertEqual(out[0]["t"], "Pulau ini.")
        self.assertEqual(out[1]["t"], "Kenapa Run?")
        self.assertEqual((out[1]["a"], out[1]["b"]), (2.0, 2.6))


if __name__ == "__main__":
    unittest.main()
