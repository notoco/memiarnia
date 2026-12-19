#!/bin/sh
# Builds build/memiarnia.apk without Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner.
set -eu
cd "$(dirname "$0")"
JDK=${JDK:-$HOME/tools/jdk-21.0.12.1+1}
SDK=${SDK:-$HOME/Android/Sdk}
TOOLS=$SDK/build-tools/35.0.0
ANDROID=$SDK/platforms/android-35/android.jar
export JAVA_HOME="$JDK" PATH="$JDK/bin:$PATH"
rm -rf build && mkdir -p build/classes build/dex
"$TOOLS/aapt2" compile --dir res -o build/res.zip
"$TOOLS/aapt2" link -I "$ANDROID" --manifest AndroidManifest.xml -A assets -o build/unsigned.apk build/res.zip
javac --release 17 -classpath "$ANDROID" -d build/classes src/pl/domowe/memiarnia/*.java
"$TOOLS/d8" --min-api 30 --lib "$ANDROID" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../unsigned.apk classes.dex)
"$TOOLS/zipalign" -f 4 build/unsigned.apk build/aligned.apk
# The release key (outside the repository) signs official builds; anyone else gets a local debug key.
KEYS=${KEYS:-$HOME/.android-keys}
if [ -f "$KEYS/memiarnia-release.jks" ]; then
    "$TOOLS/apksigner" sign --ks "$KEYS/memiarnia-release.jks" --ks-pass "file:$KEYS/memiarnia-release.pass" \
        --out build/memiarnia.apk build/aligned.apk
else
    [ -f debug.keystore ] || keytool -genkeypair -keystore debug.keystore -storepass android -keypass android \
        -alias memiarnia -keyalg RSA -validity 10000 -dname CN=Memiarnia
    "$TOOLS/apksigner" sign --ks debug.keystore --ks-pass pass:android --out build/memiarnia.apk build/aligned.apk
fi
echo "OK: $PWD/build/memiarnia.apk"
