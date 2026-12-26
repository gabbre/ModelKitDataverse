#!/usr/bin/env bash
# Compila l'APK, ancora senza la firma definitiva. Servono JDK 17 e ANDROID_HOME.
set -euo pipefail
: "${ANDROID_HOME:?manca ANDROID_HOME}"
cd "$(dirname "$0")/.."
npx expo prebuild -p android --no-install
cd android
NODE_ENV=production ./gradlew :app:assembleRelease :mk-native:testDebugUnitTest -PreactNativeArchitectures="${ARCH:-arm64-v8a}" --console=plain
