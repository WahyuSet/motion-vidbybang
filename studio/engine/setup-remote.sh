#!/usr/bin/env bash
# =========================================================================
# Setup Environment Script untuk Antigravity Remote Agents (Linux Cloud)
# Jalankan di pengaturan Environment / Setup Script Antigravity Web:
#   bash studio/engine/setup-remote.sh
# =========================================================================
set -euo pipefail

echo "[setup-remote] Memeriksa dependensi sistem (ffmpeg, chromium, python3, node)..."

NEED_APT=()
command -v ffmpeg >/dev/null 2>&1 || NEED_APT+=(ffmpeg)
if ! command -v google-chrome >/dev/null 2>&1 && ! command -v chromium >/dev/null 2>&1 && ! command -v chromium-browser >/dev/null 2>&1; then
  NEED_APT+=(chromium)
fi

if [ ${#NEED_APT[@]} -gt 0 ] && command -v apt-get >/dev/null 2>&1; then
  SUDO=""
  if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
    SUDO="sudo"
  fi
  echo "[setup-remote] Menginstal paket apt: ${NEED_APT[*]}..."
  $SUDO apt-get update -qq
  $SUDO apt-get install -y -qq "${NEED_APT[@]}" fonts-liberation ca-certificates
fi

PY_BIN="python3"
command -v python3 >/dev/null 2>&1 || PY_BIN="python"

if ! "$PY_BIN" -c "import faster_whisper" >/dev/null 2>&1; then
  echo "[setup-remote] Menginstal faster-whisper untuk align-vo.py..."
  "$PY_BIN" -m pip install --quiet --no-cache-dir faster-whisper
fi

echo "[setup-remote] Verifikasi tool:"
node -v
"$PY_BIN" --version
ffmpeg -version | head -n 1
node -e "import('./studio/engine/lib/cdp.mjs').then(m => console.log('Browser:', m.findBrowser()))"
node studio/engine/tts.mjs --dry-run
node studio/engine/upload-buffer.mjs --dry-run
node studio/engine/notify-telegram.mjs --dry-run
echo "[setup-remote] SIAP!"
