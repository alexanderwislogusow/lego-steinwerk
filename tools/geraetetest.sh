#!/bin/bash
# Wird vom Workflow „Gerätetest“ im Simulator ausgeführt.
set -u
P=app.steinwerk; mkdir -p bilder
# Der Simulator friert beim Bildschirmfoto manchmal ein, daher Zeitlimits.
adb() { timeout 60 "$(command -v -p adb || type -P adb)" "$@"; }
version() { adb shell dumpsys package $P | grep -o 'versionCode=[0-9]*' | head -1 | cut -d= -f2; }
bild() { adb exec-out screencap -p > "bilder/$1.png" || echo "Kein Bild $1"; }
adb install android/app/build/outputs/apk/release/app-release.apk || exit 1
echo "Installiert: Version $(version)"
adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 15; adb shell settings put secure immersive_mode_confirmations confirmed; sleep 35
# Oberfläche neu aufbauen lassen, das darf das Update nicht stören.
adb shell cmd uimode night yes; adb shell settings put system font_scale 1.1; sleep 8
adb shell appops set $P REQUEST_INSTALL_PACKAGES allow
adb shell input keyevent HOME
V=1; for i in $(seq 1 30); do sleep 3; V=$(version); [ "${V:-0}" -gt 1 ] && break; done
echo "Nach dem Verlassen: Version ${V:-unbekannt}"
adb logcat -d > bilder/log.txt
adb shell am start -W -n $P/.MainActivity; sleep 25; bild danach
grep -E "FATAL|AndroidRuntime|chromium.*(ERROR|Uncaught)|PackageInstallerSession| Steinwerk *:" bilder/log.txt | head -30
# Keine lesbare Nummer (Simulator abgestürzt) ist auch ein Fehler.
[ "${V:-0}" -gt 1 ]
