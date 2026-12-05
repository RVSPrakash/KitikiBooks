#!/bin/sh
# Copies the catalogue + brand assets from ../website so the 3D site stays in step with the store (run after editing website/data.js).
set -e
cd "$(dirname "$0")/.."
W=../website
cp "$W/data.js" assets/data.js
cp "$W"/img/covers/*.jpg assets/covers/
cp "$W/img/kitiki-hero.webp" "$W/img/kitiki-emblem.jpg" "$W/img/og-image.jpg" "$W/img/icon-192.png" "$W/img/icon-512.png" "$W/img/apple-touch-icon.png" assets/
cp "$W/img/brand/kitiki-logo-horizontal.svg" "$W/img/brand/kitiki-logo-horizontal-dark-transparent.svg" "$W/img/brand/favicon.svg" assets/ 2>/dev/null || true
cp "$W/fonts/baloo-tammudu-2-kitiki.woff" assets/fonts/
cp "$W/favicon.ico" ./favicon.ico
echo "synced $(ls assets/covers | wc -l | tr -d ' ') covers + data.js"
