#!/bin/sh
# Syntax-check the app's JavaScript before publishing (uses macOS's built-in JavaScript engine).
cd "$(dirname "$0")/.." || exit 1
for f in app/app.js app/sw.js; do
  r=$(osascript -l JavaScript -e "try { new Function(\$.NSString.stringWithContentsOfFileEncodingError('$PWD/$f', 4, null).js); 'ok' } catch(e) { 'ERROR ' + e }")
  echo "$f: $r"
  case "$r" in ok) ;; *) exit 1 ;; esac
done
