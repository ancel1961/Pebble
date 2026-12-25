#!/bin/sh
# Copies the site's static files into public/, which Cloudflare serves.
set -e
mkdir -p public/icons
cp index.html sw.js manifest.webmanifest public/
cp icons/* public/icons/
