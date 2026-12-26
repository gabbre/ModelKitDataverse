#!/usr/bin/env bash
# Firma l'APK gia' compilato: scripts/firma.sh <chiave.jks> <uscita.apk>
# La password della chiave va nella variabile MK_KEY_PASS.
# La chiave deve essere sempre la stessa, altrimenti Android rifiuta l'aggiornamento.
set -euo pipefail
: "${MK_KEY_PASS:?manca la password della chiave}" "${ANDROID_HOME:?manca ANDROID_HOME}"
key=$(realpath "$1"); out=$(realpath -m "$2")
cd "$(dirname "$0")/.."
signer=$(find "$ANDROID_HOME/build-tools" -name apksigner | grep -v -- '-rc' | sort -V | tail -1)
"$signer" sign --ks "$key" --ks-pass env:MK_KEY_PASS --out "$out" android/app/build/outputs/apk/release/app-release.apk
certs=$("$signer" verify --print-certs "$out")
echo "$certs"
# impronta della chiave usata dalla 1.0.0
grep -q a37f85b21e1f8f916db243ff6f5dd32014e39ec141fbd3b155a01cc7cf5c1050 <<<"$certs" || { rm -f "$out"; echo "Chiave diversa da quella delle versioni precedenti" >&2; exit 1; }
