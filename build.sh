#!/bin/sh
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist/fonts dist/icons dist/popup
cp src/manifest.json src/background.js src/content.js src/fonts.css dist/
npx --yes esbuild src/theme.css --target=chrome120 --outfile=dist/theme.css --log-level=warning
cp src/popup/* dist/popup/ && cp src/icons/*.png dist/icons/ && cp fonts/*.woff2 dist/fonts/
rm -f vns-plus.zip && (cd dist && zip -qr ../vns-plus.zip .)
ls -la vns-plus.zip
