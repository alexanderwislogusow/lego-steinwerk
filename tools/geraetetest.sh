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
# Speicher und Lebenszeichen des Simulators mitschreiben, falls er abstürzt.
( for i in $(seq 1 50); do echo "MESS $(date +%T) frei=$(free -m | awk '/Mem/{print $7}')MB simulator=$(ps -eo rss,comm | awk '/qemu/{s+=$1}END{print int(s/1024)}')MB"; sleep 4; done ) & MESS=$!
( for i in $(seq 1 12); do sleep 8; echo "APP $(date +%T) $(adb shell dumpsys meminfo $P 2>/dev/null | grep -E 'TOTAL PSS' | tr -s ' ')"; done ) &
adb shell am start -W -n $P/.MainActivity; sleep 15; adb shell settings put secure immersive_mode_confirmations confirmed; sleep 35; echo "SCHRITT $(date +%T) vor Neuaufbau"
# Oberfläche neu aufbauen lassen, das darf das Update nicht stören.
adb shell cmd uimode night yes; adb shell settings put system font_scale 1.1; sleep 8; echo "SCHRITT $(date +%T) nach Neuaufbau"
adb shell appops set $P REQUEST_INSTALL_PACKAGES allow
adb shell input keyevent HOME
V=1; for i in $(seq 1 30); do sleep 3; V=$(version); [ "${V:-0}" -gt 1 ] && break; done
echo "Nach dem Verlassen: Version ${V:-unbekannt}"
adb logcat -d > bilder/log.txt
adb shell am start -W -n $P/.MainActivity; sleep 25; bild danach
grep -E "FATAL|AndroidRuntime|chromium.*(ERROR|Uncaught)|PackageInstallerSession| Steinwerk *:" bilder/log.txt | head -30
kill $MESS 2>/dev/null
# Warum ist die App beendet worden?
adb logcat -d -b all | grep -E "am_(kill|proc_died|crash|anr|proc_start).*$P|Killing [0-9]+:$P|Process $P.*died|ANR in|Fatal signal|F DEBUG|WIN DEATH.*$P|force.?stop.*$P|lowmemorykiller" | cut -c1-260 | head -60 | sed 's/^/GRUND /'
adb shell dumpsys activity exit-info $P | grep -E "timestamp|reason|description|process=" | head -24 | sed 's/^/ENDE /'
sudo dmesg | grep -iE "qemu|oom|killed|segfault" | tail -5 | sed "s/^/KERN /"
# Keine lesbare Nummer (Simulator abgestürzt) ist auch ein Fehler.
[ "${V:-0}" -gt 1 ]
