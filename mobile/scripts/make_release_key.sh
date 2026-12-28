#!/usr/bin/env bash
# Android imzo kalitini yaratadi. Natija bitta qatorli fayl: «parol:base64(jks)» —
# GitHub secret AEA_SIGNING_KEY ning qiymati va ayni paytda zaxira nusxa.
set -euo pipefail
umask 077
out="${1:-$HOME/aea-imzo-kaliti.txt}"
if [ -e "$out" ]; then
  echo "$out allaqachon bor, ustidan yozilmadi." >&2
  exit 1
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export KEY_PASS
KEY_PASS=$(openssl rand -hex 24)
keytool -genkeypair -keystore "$tmp/aea.jks" -storetype PKCS12 -alias aea \
  -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=AI English Academy" \
  -storepass:env KEY_PASS -keypass:env KEY_PASS
printf '%s:%s' "$KEY_PASS" "$(base64 < "$tmp/aea.jks" | tr -d '\n')" > "$out"
echo "Tayyor: $out"
if command -v cloudshell >/dev/null; then cloudshell download "$out"; fi
