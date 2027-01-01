#!/bin/sh
# Run before every commit that changes the app: stamps a new version so browsers fetch the new files.
v=$(date -u +%Y%m%d%H%M%S)
sed -i -E "s/\?v=[0-9]+/?v=$v/g; s/(name=\"app-version\" content=\")[0-9]+/\1$v/" index.html
printf '{"v":"%s"}\n' "$v" > version.json
echo "stamped $v"
