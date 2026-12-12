"""
Bang Motion Studio - Auto-Sync VO Aligner (align-vo.py)
- Memakai faster_whisper (CUDA float16 otomatis, fallback CPU int8) dengan word_timestamps=True
- Mendukung --script vo-script.md sebagai initial_prompt + post-reconcile ejaan nama asing/sejarah
- Mengekspor 4 berkas sekaligus:
    1. vo-align.json  (untuk CLI & Beat Sheet)
    2. vo-align.js    (window.VO_ALIGN = ... bebas CORS saat dibuka via file://)
    3. subtitles.srt  (siap CC YouTube / editor)
    4. chapters.json  (batas bab tepat kelipatan frame eksak di jeda sunyi VO -> 0 ms drift)
- Fallback otomatis ke FFmpeg silencedetect bila --fallback-ffmpeg dipakai.

Pakai:
  python studio/engine/align-vo.py <vo.wav> --out-dir <dir> [--script vo-script.md] [--fps 30] [--chapter-sec 65] [--model small]
"""
import argparse
import difflib
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path


def probe_duration(audio_path: str) -> float:
    r = subprocess.run(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            audio_path,
        ],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip())


def _ejaan_section(raw: str):
    """Isi bagian `## Daftar Ejaan Resmi` (sampai heading berikutnya), atau None bila tidak ada."""
    m = re.search(r"^##\s+Daftar Ejaan Resmi[^\n]*\n(.*?)(?=^#{1,6}\s|\Z)", raw, flags=re.M | re.S)
    return m.group(1) if m else None


def parse_script_vocab(script_path: str):
    """Ambil prompt Whisper dan daftar kata resmi dari vo-script.md.
    Bila ada bagian `## Daftar Ejaan Resmi`, HANYA bagian itu yang dipakai (tabel, sumber, dan catatan
    lain tidak boleh ikut, karena kata berkapitalnya bisa memaksa koreksi ejaan yang salah).
    Tanpa bagian itu, jatuh ke heuristik lama: kata berkapital/angka dari seluruh naskah."""
    raw = Path(script_path).read_text(encoding="utf-8")
    section = _ejaan_section(raw)
    if section is not None:
        entries = [e.strip() for e in re.split(r"[,\n]", section) if e.strip()]
        proper, seen = [], set()
        for e in entries:
            for tok in re.findall(r"[A-Za-z0-9][A-Za-z0-9'\-]*", e):
                if tok.lower() not in seen:
                    seen.add(tok.lower())
                    proper.append(tok)
        glossary = ", ".join(entries[:40])
        prompt = f"Istilah dan nama resmi: {glossary}." if glossary else ""
        return prompt, proper

    # Buang heading markdown, nomor list, timestamp, dan komentar HTML agar tidak dihalusinasikan Whisper
    clean = re.sub(r"<!--.*?-->", " ", raw, flags=re.S)
    clean = re.sub(r"^#+\s+.*$", " ", clean, flags=re.M)
    clean = re.sub(r"^\s*\d+\.\s*", " ", clean, flags=re.M)
    clean = re.sub(r"\(\d{2}:\d{2}[^)]*\)", " ", clean)
    clean = re.sub(r"[*_`>]+", " ", clean)
    clean = re.sub(r"\s+", " ", clean).strip()

    tokens = re.findall(r"[A-Za-z0-9][A-Za-z0-9'\-]*", clean)
    proper = []
    seen = set()
    for tok in tokens:
        if len(tok) >= 4 and (tok[0].isupper() or tok.isdigit()):
            key = tok.lower()
            if key not in seen:
                seen.add(key)
                proper.append(tok)
    glossary = ", ".join(proper[:30])
    prompt = f"Istilah dan nama resmi: {glossary}." if glossary else ""
    return prompt, proper


def _norm(tok: str) -> str:
    return re.sub(r"[^0-9a-z]", "", tok.lower())


def reconcile_to_text(segments: list[dict], text: str) -> list[dict]:
    """Sejajarkan kata Whisper ke naskah bersih (vo-*-clean.txt): ejaan diambil dari naskah, timing dari Whisper.
    - kata sama: pakai ejaan naskah (kapitalisasi & tanda baca naskah)
    - salah dengar / terpecah / tergabung: rentang waktu blok Whisper dibagi rata ke kata naskah
    - kata ekstra Whisper: dibuang, waktunya diserap kata sebelumnya
    - kata naskah yang tak terdengar: meminjam separuh waktu kata sebelumnya (atau berikutnya)
    Batas segmen asli dipertahankan berdasarkan waktu mulai kata."""
    import difflib

    flat = [dict(w) for s in segments for w in (s.get("words") or [])]
    script = text.split()
    if not flat or not script:
        return segments

    sm = difflib.SequenceMatcher(None, [_norm(w["w"]) for w in flat], [_norm(t) for t in script], autojunk=False)
    out: list[dict] = []
    pending: list[str] = []  # kata naskah tanpa pasangan di awal

    def emit(tokens, a, b):
        n = len(tokens)
        step = (b - a) / n if n else 0
        for k, t in enumerate(tokens):
            out.append({"w": t, "a": round(a + k * step, 3), "b": round(a + (k + 1) * step, 3)})

    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            for k in range(i2 - i1):
                w = flat[i1 + k]
                out.append({"w": script[j1 + k], "a": w["a"], "b": w["b"]})
        elif op == "replace":
            emit(script[j1:j2], flat[i1]["a"], flat[i2 - 1]["b"])
        elif op == "delete":
            if out:
                out[-1]["b"] = flat[i2 - 1]["b"]
        elif op == "insert":
            if out:
                last = out.pop()
                emit([last["w"]] + script[j1:j2], last["a"], last["b"])
            else:
                pending.extend(script[j1:j2])
        if pending and out and op != "insert":
            first = out.pop(0)
            tmp, out[:] = out[:], []
            emit(pending + [first["w"]], first["a"], first["b"])
            out.extend(tmp)
            pending = []

    bounds = [s["a"] for s in segments]
    groups: list[list[dict]] = [[] for _ in segments]
    for w in out:
        idx = 0
        for k, a in enumerate(bounds):
            if w["a"] + 1e-6 >= a:
                idx = k
        groups[idx].append(w)

    result = []
    for s, ws in zip(segments, groups):
        if not ws:
            continue
        result.append({"a": ws[0]["a"], "b": ws[-1]["b"], "t": " ".join(x["w"] for x in ws), "words": ws})
    return result


def reconcile_word(word: str, proper_vocab: list[str]) -> str:
    """Koreksi ejaan token Whisper bila sangat mirip dengan nama resmi dari naskah."""
    if not proper_vocab:
        return word
    m = re.match(r"^([^A-Za-z0-9]*)([A-Za-z0-9'\-]+)([^A-Za-z0-9]*)$", word)
    if not m:
        return word
    pre, core, post = m.groups()
    if len(core) < 4:
        return word
    low = core.lower()
    best_tok = None
    best_ratio = 0.0
    for target in proper_vocab:
        if target.isdigit() or core.isdigit():
            continue
        tlow = target.lower()
        if tlow == low:
            return f"{pre}{target}{post}"
        if abs(len(tlow) - len(low)) > 2:
            continue
        ratio = difflib.SequenceMatcher(None, low, tlow).ratio()
        if ratio > best_ratio:
            best_ratio = ratio
            best_tok = target
    if best_tok and best_ratio >= 0.78:
        return f"{pre}{best_tok}{post}"
    return word


def decode_audio_16k(audio_path: str):
    import numpy as np
    cmd = [
        "ffmpeg", "-nostdin", "-threads", "0", "-i", audio_path,
        "-f", "f32le", "-ac", "1", "-acodec", "pcm_f32le", "-ar", "16000", "-"
    ]
    out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL)
    return np.frombuffer(out, np.float32).copy()


def align_with_whisper(audio_path: str, model_name: str, lang: str, initial_prompt: str, proper_vocab: list[str]):
    import ctranslate2
    from faster_whisper import WhisperModel

    has_cuda = False
    try:
        has_cuda = ctranslate2.get_cuda_device_count() > 0
    except Exception:
        has_cuda = False

    attempts = [("cuda", "float16"), ("cpu", "int8")] if has_cuda else [("cpu", "int8")]
    last_err = None
    raw_segs = None
    audio_input = decode_audio_16k(audio_path)

    for device, compute in attempts:
        try:
            print(f"[align-vo] faster_whisper model={model_name} device={device} compute={compute}")
            model = WhisperModel(model_name, device=device, compute_type=compute)
            segs_iter, _info = model.transcribe(
                audio_input,
                language=lang,
                word_timestamps=True,
                initial_prompt=initial_prompt or None,
                vad_filter=True,
                vad_parameters={"min_silence_duration_ms": 350},
            )
            raw_segs = list(segs_iter)
            break
        except Exception as e:
            last_err = e
            print(f"[align-vo] {device} gagal ({e}), mencoba mode berikutnya...")

    if raw_segs is None:
        raise RuntimeError(f"Semua backend Whisper gagal: {last_err}")

    segments = []
    for seg in raw_segs:
        words = []
        if seg.words:
            for w in seg.words:
                txt = reconcile_word(w.word.strip(), proper_vocab)
                if not txt:
                    continue
                if txt.startswith("-") and words:
                    words[-1]["w"] += txt
                    words[-1]["b"] = round(float(w.end), 3)
                    continue
                words.append({
                    "w": txt,
                    "a": round(float(w.start), 3),
                    "b": round(float(w.end), 3),
                })
        text = " ".join(w["w"] for w in words) if words else seg.text.strip()
        text = re.sub(r"\s+-", "-", text)
        if not text:
            continue
        segments.append({
            "a": round(float(words[0]["a"] if words else seg.start), 3),
            "b": round(float(words[-1]["b"] if words else seg.end), 3),
            "t": text,
            "words": words,
        })
    return segments


def align_with_ffmpeg(audio_path: str, dur: float):
    print("[align-vo] Fallback mode: FFmpeg silencedetect")
    r = subprocess.run(
        [
            "ffmpeg", "-i", audio_path,
            "-af", "silencedetect=noise=-30dB:d=0.35",
            "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    silences = []
    cur_start = None
    for line in r.stderr.splitlines():
        ms = re.search(r"silence_start:\s*([0-9.]+)", line)
        me = re.search(r"silence_end:\s*([0-9.]+)", line)
        if ms:
            cur_start = float(ms.group(1))
        elif me and cur_start is not None:
            silences.append((cur_start, float(me.group(1))))
            cur_start = None

    segments = []
    pos = 0.0
    idx = 1
    for s_start, s_end in silences:
        if s_start - pos >= 0.25:
            segments.append({
                "a": round(pos, 3),
                "b": round(s_start, 3),
                "t": f"[Segmen {idx}]",
                "words": [],
            })
            idx += 1
        pos = s_end
    if dur - pos >= 0.25:
        segments.append({
            "a": round(pos, 3),
            "b": round(dur, 3),
            "t": f"[Segmen {idx}]",
            "words": [],
        })
    return segments


def fmt_srt_time(sec: float) -> str:
    sec = max(0.0, sec)
    ms_total = int(round(sec * 1000))
    h, rem = divmod(ms_total, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build_srt(segments: list[dict], max_words_per_cue: int = 10) -> str:
    cues = []
    for seg in segments:
        ws = seg.get("words") or []
        if ws and len(ws) > max_words_per_cue:
            for i in range(0, len(ws), max_words_per_cue):
                sl = ws[i:i + max_words_per_cue]
                cues.append((sl[0]["a"], sl[-1]["b"], " ".join(x["w"] for x in sl)))
        else:
            cues.append((seg["a"], seg["b"], seg["t"]))

    lines = []
    for i, (a, b, txt) in enumerate(cues, 1):
        lines.append(str(i))
        lines.append(f"{fmt_srt_time(a)} --> {fmt_srt_time(b)}")
        lines.append(txt)
        lines.append("")
    return "\n".join(lines)


def build_chapters(segments: list[dict], total_dur: float, fps: int, target_sec: float, tail_hold: float = 1.5):
    """Pecah bab tepat di jeda antar segmen dan kunci batas ke kelipatan exact frame (0 ms drift)."""
    full_frames = int(math.ceil((total_dur + tail_hold) * fps))
    if total_dur <= target_sec * 1.25 or not segments:
        return {
            "fps": fps,
            "totalFrames": full_frames,
            "totalDuration": round(full_frames / fps, 6),
            "chapters": [
                {
                    "id": "ch01",
                    "html": "ch01.html",
                    "out": "../dist/ch01.mp4",
                    "startFrame": 0,
                    "endFrame": full_frames,
                    "exactFrames": full_frames,
                    "offsetSec": 0.0,
                    "durationSec": round(full_frames / fps, 6),
                }
            ],
        }

    # Cari titik potong di jeda sunyi antar segmen yang paling dekat kelipatan target_sec
    min_tail = min(15.0, target_sec * 0.6)
    cut_frames = [0]
    next_target = target_sec
    for i in range(len(segments) - 1):
        gap_mid = (segments[i]["b"] + segments[i + 1]["a"]) / 2.0
        if gap_mid >= next_target and (total_dur - gap_mid) >= min_tail:
            cut_frames.append(int(round(gap_mid * fps)))
            next_target = gap_mid + target_sec
    cut_frames.append(full_frames)

    chapters = []
    for idx in range(len(cut_frames) - 1):
        sf = cut_frames[idx]
        ef = cut_frames[idx + 1]
        cid = f"ch{idx + 1:02d}"
        chapters.append({
            "id": cid,
            "html": f"{cid}.html",
            "out": f"../dist/{cid}.mp4",
            "startFrame": sf,
            "endFrame": ef,
            "exactFrames": ef - sf,
            "offsetSec": round(sf / fps, 6),
            "durationSec": round((ef - sf) / fps, 6),
        })

    return {
        "fps": fps,
        "totalFrames": full_frames,
        "totalDuration": round(full_frames / fps, 6),
        "chapters": chapters,
    }


def main():
    p = argparse.ArgumentParser(description="Auto-Sync VO Aligner (Whisper CUDA + FFmpeg fallback)")
    p.add_argument("audio", help="Path file audio VO (wav/mp3/m4a)")
    p.add_argument("--out-dir", required=True, help="Folder output untuk vo-align.json, vo-align.js, subtitles.srt, chapters.json")
    p.add_argument("--script", default=None, help="Path vo-script.md untuk initial_prompt & koreksi ejaan nama asing")
    p.add_argument("--text", default=None, help="Path naskah bersih (vo-short-clean.txt / vo-long-clean.txt): ejaan subtitle disejajarkan ke naskah ini, timing tetap dari Whisper")
    p.add_argument("--model", default="small", help="Model faster_whisper (tiny/base/small/medium)")
    p.add_argument("--lang", default="id", help="Kode bahasa (default: id)")
    p.add_argument("--fps", type=int, default=30, help="FPS target untuk pembulatan batas bab eksak")
    p.add_argument("--chapter-sec", type=float, default=65.0, help="Target durasi per bab Long Form (detik)")
    p.add_argument("--tail-hold", type=float, default=1.5, help="Hold penutup setelah VO selesai (detik)")
    p.add_argument("--fallback-ffmpeg", action="store_true", help="Paksa pakai FFmpeg silencedetect tanpa Whisper")
    args = p.parse_args()

    audio_path = os.path.abspath(args.audio)
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    dur = probe_duration(audio_path)
    prompt, proper_vocab = ("", [])
    if args.script and os.path.exists(args.script):
        prompt, proper_vocab = parse_script_vocab(args.script)
        print(f"[align-vo] Memuat vocab ejaan resmi: {len(proper_vocab)} kata kunci")

    if args.fallback_ffmpeg:
        segments = align_with_ffmpeg(audio_path, dur)
        engine_used = "ffmpeg-silencedetect"
    else:
        try:
            segments = align_with_whisper(audio_path, args.model, args.lang, prompt, proper_vocab)
            engine_used = f"faster_whisper:{args.model}"
            if args.text and os.path.exists(args.text):
                segments = reconcile_to_text(segments, Path(args.text).read_text(encoding="utf-8"))
                print("[align-vo] Ejaan subtitle disejajarkan ke naskah bersih (--text)")
        except Exception as e:
            print(f"[align-vo] Whisper gagal ({e}), jatuh ke FFmpeg silencedetect.")
            segments = align_with_ffmpeg(audio_path, dur)
            engine_used = "ffmpeg-silencedetect"

    payload = {
        "audio": os.path.basename(audio_path),
        "duration": round(dur, 3),
        "engine": engine_used,
        "segments": segments,
    }

    json_path = out_dir / "vo-align.json"
    js_path = out_dir / "vo-align.js"
    srt_path = out_dir / "subtitles.srt"
    chap_path = out_dir / "chapters.json"

    json_str = json.dumps(payload, ensure_ascii=False, indent=2)
    json_path.write_text(json_str, encoding="utf-8")
    js_path.write_text(f"window.VO_ALIGN = {json_str};\n", encoding="utf-8")
    srt_path.write_text(build_srt(segments), encoding="utf-8")

    chapters = build_chapters(segments, dur, args.fps, args.chapter_sec, args.tail_hold)
    chap_path.write_text(json.dumps(chapters, ensure_ascii=False, indent=2), encoding="utf-8")

    word_count = sum(len(s.get("words") or []) for s in segments)
    print(f"ALIGN_OK | dur={dur:.2f}s | segs={len(segments)} | words={word_count} | chapters={len(chapters['chapters'])} -> {out_dir}")


if __name__ == "__main__":
    main()
