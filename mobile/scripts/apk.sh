#!/usr/bin/env bash
# Compila e firma l'APK: scripts/apk.sh <chiave.jks> <uscita.apk>
# La password della chiave va nella variabile MK_KEY_PASS. Servono JDK 17 e ANDROID_HOME.
# La chiave deve essere sempre la stessa, altrimenti Android rifiuta l'aggiornamento.
set -euo pipefail
: "${MK_KEY_PASS:?manca la password della chiave}" "${ANDROID_HOME:?manca ANDROID_HOME}"
key=$(realpath "$1"); out=$(realpath -m "$2")
cd "$(dirname "$0")/.."
npx expo prebuild -p android --no-install
(cd android && NODE_ENV=production ./gradlew :app:assembleRelease :mk-native:testDebugUnitTest -PreactNativeArchitectures="${ARCH:-arm64-v8a}" --console=plain)
signer=$(ls "$ANDROID_HOME"/build-tools/*/apksigner | sort -V | tail -1)
"$signer" sign --ks "$key" --ks-pass env:MK_KEY_PASS --out "$out" android/app/build/outputs/apk/release/app-release.apk
"$signer" verify --print-certs "$out"
