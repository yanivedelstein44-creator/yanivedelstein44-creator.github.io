#!/usr/bin/env bash
# בונה APK לא חתום של אפליקציית הטסט "Chess of Ages Test" מהחבילה שבערוץ הטסט ../chess-of-ages-test (רץ ב-GitHub Actions).
# אותו מזהה חבילה ואותו מפתח כמו ה-APK הקודם מהאתר, ולכן מותקן מעליו וההתקדמות נשמרת. השם והאייקון: android-res-test.
set -euo pipefail
cd "$(dirname "$0")"
APP="$(pwd)"
rm -rf www out android && mkdir -p www out
TEST_DIR="$(cd ../chess-of-ages-test && pwd)"
BUNDLE="$(node -p "require('$TEST_DIR/version.json').bundle")"
echo "$(node -p "require('$TEST_DIR/version.json').checksum")  $TEST_DIR/$BUNDLE" | sha256sum -c -
unzip -q "$TEST_DIR/$BUNDLE" -d www/
rm -f www/sw.js
npm install --no-audit --no-fund
npx cap add android
RES=android/app/src/main/res
cp -r android-res/res/. "$RES/"
cp -r android-res-test/res/. "$RES/"
sed -i 's#>Chess of Ages<#>Chess of Ages Test<#' "$RES"/values/strings.xml "$RES"/values-he/strings.xml "$RES"/values-iw/strings.xml
[ "$(grep -l '"app_name">Chess of Ages Test<' "$RES"/values*/strings.xml | wc -l)" = 3 ] || { echo "שגיאה: שם הטסט לא נכתב בכל השפות"; exit 1; }
# מסך פתיחה כהה גם באנדרואיד 12+, פס סטטוס כהה, נעילה לאורך
sed -i 's#<item name="android:background">@drawable/splash</item>#<item name="android:background">@drawable/splash</item>\n        <item name="windowSplashScreenBackground">\#0B0912</item>\n        <item name="android:windowBackground">@drawable/splash</item>#' "$RES/values/styles.xml"
sed -i 's#android:name=".MainActivity"#android:name=".MainActivity"\n            android:screenOrientation="portrait"#' android/app/src/main/AndroidManifest.xml
VER="$(node -p "require('./package.json').version")"
sed -i -E "s/versionCode [0-9]+/versionCode ${GITHUB_RUN_NUMBER:-1}/; s/versionName \"[^\"]*\"/versionName \"${VER}\"/" android/app/build.gradle
npx cap sync android
cd android
chmod +x gradlew
./gradlew assembleRelease --no-daemon --stacktrace
cp app/build/outputs/apk/release/app-release-unsigned.apk "$APP/out/chess-of-ages-test-unsigned.apk"
BT="$ANDROID_HOME/build-tools/$(ls "$ANDROID_HOME/build-tools" | sort -V | tail -1)"
cp "$BT/lib/apksigner.jar" "$APP/out/apksigner.jar"
echo "versionName=${VER} versionCode=${GITHUB_RUN_NUMBER:-1} build-tools=$(basename "$BT")" > "$APP/out/INFO.txt"
ls -la "$APP/out"
