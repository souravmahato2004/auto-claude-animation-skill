#!/bin/zsh
# Make a <10 MB copy of a final video for the Claude-in-Chrome file_upload tool (its limit is ~10.4 MB per call).
# Two-pass HEVC 10-bit, 60 fps kept, audio AAC 160k. Prints size + VMAF vs the original (>= 93 = looks the same).
# Usage: tools/upload_prep.sh <in.mp4> [out.mp4]      (default out: <in>_upload.mp4 next to the input)
set -e
IN="$1"; OUT="${2:-${IN%.mp4}_upload.mp4}"; TARGET_MB=${TARGET_MB:-9.7}; A=160
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$IN")
V=$(python3 -I -c "import sys;print(int($TARGET_MB*8*1024*1024/1e3/$D - $A))")
if [ "$V" -lt 400 ]; then echo "too long for one <10 MB upload (video ${V}k)"; exit 1; fi
TMP=$(mktemp -d); cd "$TMP"
ffmpeg -v error -y -i "$IN" -c:v libx265 -preset slow -pix_fmt yuv420p10le -tag:v hvc1 -b:v ${V}k -x265-params pass=1:aq-mode=3:no-sao=1:log-level=error -an -f null /dev/null
ffmpeg -v error -y -i "$IN" -c:v libx265 -preset slow -pix_fmt yuv420p10le -tag:v hvc1 -b:v ${V}k -x265-params pass=2:aq-mode=3:no-sao=1:log-level=error -c:a aac -b:a ${A}k -movflags +faststart "$OUT"
cd - >/dev/null; rm -rf "$TMP"
echo "size: $(python3 -I -c "import os,sys;print(round(os.path.getsize(sys.argv[1])/1048576,2))" "$OUT") MB  (video ${V}k)"
ffmpeg -hide_banner -i "$OUT" -i "$IN" -lavfi "[0:v]format=yuv420p[a];[1:v]format=yuv420p[b];[a][b]libvmaf=n_subsample=10" -f null - 2>&1 | grep -o "VMAF score: [0-9.]*"
echo "-> $OUT"
