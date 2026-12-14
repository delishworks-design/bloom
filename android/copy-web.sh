#!/bin/sh
set -e
DEST="$(dirname "$0")/app/src/main/assets/public"
mkdir -p "$DEST"
cp ../index.html ../supabase-bundle.js ../jspdf.umd.min.js ../pdf.min.mjs ../pdf.worker.min.mjs ../library.json "$DEST/"
rm -rf "$DEST/assets"
cp -r ../assets "$DEST/assets"
echo "Web copied to $DEST"
