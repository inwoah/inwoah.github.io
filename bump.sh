#!/bin/sh
# Bump the cache-buster on every asset and tell already-open/cached pages a new build exists.
V=$(date -u +%Y%m%d%H%M)
sed -i "s/?v=[0-9]*/?v=$V/g" index.html
printf '{"v":"%s"}\n' "$V" > version.json
echo "$V"
