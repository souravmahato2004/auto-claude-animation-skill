#!/bin/zsh
# 3D (Remotion + three.js) helper. Keeps every Remotion temp bundle inside studio3d/.remotion-tmp.
#   tools/r3d.sh stills <Comp> <outPrefix> <f1,f2,...> [scale]   e.g. tools/r3d.sh stills BridgeShort out/test/x_ 100,700 0.5
#   tools/r3d.sh render <Comp> <out.mp4> [extra remotion args]    full render (add --scale 1.3333333333333333 for 2K 1440x2560)
#   tools/r3d.sh clip   <Comp> <out.mp4> <from-to>               quick partial render
#   tools/r3d.sh studio                                           open Remotion Studio in the browser (live preview)
#   tools/r3d.sh clean                                            delete temp bundles (safe when nothing is rendering)
set -e
cd "$(dirname "$0")/../studio3d"
export REMOTION_TMP="$PWD/.remotion-tmp" TMPDIR="$PWD/.remotion-tmp/" TEMP="$PWD/.remotion-tmp" TMP="$PWD/.remotion-tmp" REMOTION_GL="${REMOTION_GL:-angle}"
mkdir -p "$REMOTION_TMP"
case "$1" in
  stills) COMP="$2" node scripts/stills.mjs "$3" "$4" "${5:-0.5}" ;;
  render) C="$2"; O="$3"; shift 3; npx remotion render src/index.ts "$C" "$O" --gl=angle --codec h264 --crf 16 --concurrency 6 "$@" ;;
  clip)   npx remotion render src/index.ts "$2" "$3" --frames="$4" --gl=angle --codec h264 --crf 18 --concurrency 6 ;;
  studio) npx remotion studio src/index.ts ;;
  clean)  find "$REMOTION_TMP" -maxdepth 1 \( -name "remotion-webpack-bundle-*" -o -name "remotion-v*-assets*" -o -name "puppeteer_dev_chrome_profile-*" \) -exec rm -rf {} + ; du -sh "$REMOTION_TMP" ;;
  *) sed -n 2,8p "$0" ;;
esac
