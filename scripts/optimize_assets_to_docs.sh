#!/usr/bin/env bash
set -euo pipefail

# Convert generated PNG assets under ./assets into web-optimized WebP derivatives under ./docs/assets/img/gen
# so the GitHub Pages site can use them directly.
#
# Requirements:
# - ImageMagick (`magick`)
# - (optional) WebP tools (`cwebp`) not required
#
# Usage:
#   ./scripts/optimize_assets_to_docs.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v magick >/dev/null 2>&1; then
  echo "error: ImageMagick 'magick' not found. Install ImageMagick to run this script." >&2
  exit 1
fi

SRC_DIR="$ROOT_DIR/assets"
OUT_DIR="$ROOT_DIR/docs/assets/img/gen"

mkdir -p "$OUT_DIR"/{hero,product,brand,badges,icons,patterns,textures,lifestyle,details}

lossy_webp() {
  # Args: in out [resize] [extra...]
  local in="$1"
  local out="$2"
  local resize="${3:-}"

  if [[ ! -f "$in" ]]; then
    echo "skip (missing): $in"
    return 0
  fi

  if [[ -n "$resize" ]]; then
    magick "$in" -resize "$resize" -strip -quality 82 -define webp:method=6 "$out"
  else
    magick "$in" -strip -quality 82 -define webp:method=6 "$out"
  fi
}

lossless_webp() {
  # Args: in out [resize]
  local in="$1"
  local out="$2"
  local resize="${3:-}"

  if [[ ! -f "$in" ]]; then
    echo "skip (missing): $in"
    return 0
  fi

  if [[ -n "$resize" ]]; then
    magick "$in" -trim +repage -resize "$resize" -strip -define webp:lossless=true "$out"
  else
    magick "$in" -trim +repage -strip -define webp:lossless=true "$out"
  fi
}

pad_to_4x5_webp() {
  # Args: in out targetW targetH
  local in="$1"
  local out="$2"
  local w="$3"
  local h="$4"

  if [[ ! -f "$in" ]]; then
    echo "skip (missing): $in"
    return 0
  fi

  # Crop-to-fit 4:5 (keeps the garment large even if the source is landscape).
  # Use ^ to fill the target, then center-crop to exact extent.
  magick "$in" \
    -resize "${w}x${h}^" \
    -gravity center \
    -background none \
    -extent "${w}x${h}" \
    -strip \
    -quality 82 \
    -define webp:method=6 \
    "$out"
}

echo "== hero =="
# Convert into stable filenames used by docs/ (cropped to 16:9 for banner usage).
# Source is the first carousel hero (assetgen supports 1536x1024).
if [[ -f "$SRC_DIR/hero_carousel_01.png" ]]; then
  magick "$SRC_DIR/hero_carousel_01.png" -gravity center -crop 1024x576+0+0 +repage -strip -quality 82 -define webp:method=6 \
    "$OUT_DIR/hero/hero_home_desktop-1024.webp"
  magick "$SRC_DIR/hero_carousel_01.png" -gravity center -crop 512x288+0+0 +repage -strip -quality 82 -define webp:method=6 \
    "$OUT_DIR/hero/hero_home_desktop-512.webp"
fi
if [[ -f "$SRC_DIR/hero_home_mobile.png" ]]; then
  magick "$SRC_DIR/hero_home_mobile.png" -gravity center -crop 1024x576+0+0 +repage -strip -quality 82 -define webp:method=6 \
    "$OUT_DIR/hero/hero_home_mobile-1024.webp"
  magick "$SRC_DIR/hero_home_mobile.png" -gravity center -crop 512x288+0+0 +repage -strip -quality 82 -define webp:method=6 \
    "$OUT_DIR/hero/hero_home_mobile-512.webp"
fi

# Optional: keep the carousel images available for later rotation
for n in 01 02 03; do
  if [[ -f "$SRC_DIR/hero_carousel_${n}.png" ]]; then
    magick "$SRC_DIR/hero_carousel_${n}.png" -gravity center -crop 1024x576+0+0 +repage -strip -quality 82 -define webp:method=6 \
      "$OUT_DIR/hero/hero_carousel_${n}-1024.webp"
  fi
done

echo "== lifestyle =="
lossy_webp "$SRC_DIR/lifestyle_meeting_room.png" "$OUT_DIR/lifestyle/meeting_room-1024.webp" "1024x1024>"
lossy_webp "$SRC_DIR/lifestyle_city_harbor.png" "$OUT_DIR/lifestyle/city_harbor-1024.webp" "1024x1024>"

echo "== product packshots (4:5 framed) =="
for f in \
  product_mens_suit_navy_front \
  product_mens_suit_navy_back \
  product_womens_suit_charcoal_front \
  product_womens_suit_charcoal_back \
  product_blazer_graphite_front \
  product_trousers_charcoal_front \
  product_skirt_charcoal_front \
  product_overcoat_graphite_front \
  capsule_flatlay \
  accessories_heritage_messenger_bag \
  footwear_minimal_hiking_boots_pair
do
  pad_to_4x5_webp "$SRC_DIR/${f}.png" "$OUT_DIR/product/${f}-900x1125.webp" 900 1125
  pad_to_4x5_webp "$SRC_DIR/${f}.png" "$OUT_DIR/product/${f}-1400x1750.webp" 1400 1750
done

echo "== details (square) =="
for f in detail_hidden_pocket detail_stretch_panel detail_buttons_recycled detail_lapel_stitching; do
  lossy_webp "$SRC_DIR/${f}.png" "$OUT_DIR/details/${f}-1024.webp" "1024x1024>"
done

echo "== brand =="
lossless_webp "$SRC_DIR/brand_wordmark_white.png" "$OUT_DIR/brand/wordmark-white-360.webp" "360x"
lossless_webp "$SRC_DIR/brand_wordmark_black.png" "$OUT_DIR/brand/wordmark-black-360.webp" "360x"
lossless_webp "$SRC_DIR/brand_monogram_h_mark.png" "$OUT_DIR/brand/monogram-h-72.webp" "72x72"

echo "== badges =="
for f in sustainability_badge_traceable_materials sustainability_badge_repair_ready sustainability_badge_made_in_eu; do
  lossless_webp "$SRC_DIR/${f}.png" "$OUT_DIR/badges/${f}-180.webp" "180x180"
done

echo "== icons =="
for f in ui_icon_sustainability_leaf ui_icon_shipping_returns ui_icon_repair_alterations ui_icon_fair_factory ui_icon_easy_care ui_icon_traceable_wool; do
  lossless_webp "$SRC_DIR/${f}.png" "$OUT_DIR/icons/${f}-64.webp" "64x64"
done

echo "== patterns/textures =="
lossy_webp "$SRC_DIR/pattern_subtle_tartan_tile.png" "$OUT_DIR/patterns/tartan_tile-1024.webp" "1024x1024>"
lossy_webp "$SRC_DIR/texture_wool_navy_tile.png" "$OUT_DIR/textures/wool_navy_tile-1024.webp" "1024x1024>"
lossy_webp "$SRC_DIR/texture_wool_charcoal_tile.png" "$OUT_DIR/textures/wool_charcoal_tile-1024.webp" "1024x1024>"

echo "Done. Output in: $OUT_DIR"

