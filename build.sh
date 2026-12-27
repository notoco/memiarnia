#!/bin/sh
# Builds build/memiarnia.apk without Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner.
set -eu
cd "$(dirname "$0")"
# Debian's JDK 21 is what F-Droid's build server (Debian trixie) uses, so official builds use it too:
# the same compiler gives the same APK. JDK and SDK can be set from outside.
DEBIAN_JDK=/usr/lib/jvm/java-21-openjdk-amd64
if [ -z "${JDK:-}" ]; then
    if [ -x "$DEBIAN_JDK/bin/javac" ]; then JDK=$DEBIAN_JDK; else JDK=$HOME/tools/jdk-21.0.12.1+1; fi
fi
SDK=${SDK:-$HOME/Android/Sdk}
TOOLS=$SDK/build-tools/35.0.0
ANDROID=$SDK/platforms/android-35/android.jar
export JAVA_HOME="$JDK" PATH="$JDK/bin:$PATH"
rm -rf build && mkdir -p build/classes build/dex
"$TOOLS/aapt2" compile --dir res -o build/res.zip
"$TOOLS/aapt2" link -I "$ANDROID" --manifest AndroidManifest.xml -A assets -o build/unsigned.apk build/res.zip
javac --release 17 -classpath "$ANDROID" -d build/classes src/pl/domowe/memiarnia/*.java
"$TOOLS/d8" --min-api 30 --lib "$ANDROID" --output build/dex $(find build/classes -name '*.class')
# Fixed time and no extra attributes, so the same source always gives the same APK (reproducible build).
(cd build/dex && TZ=UTC touch -t 198001010000 classes.dex && TZ=UTC zip -X -q ../unsigned.apk classes.dex)
"$TOOLS/zipalign" -f 4 build/unsigned.apk build/aligned.apk
# UNSIGNED=1 stops here (F-Droid signs the APK itself). Otherwise the release key (outside the repository)
# signs official builds and anyone else gets a local debug key.
KEYS=${KEYS:-$HOME/.android-keys}
if [ "${UNSIGNED:-0}" = 1 ]; then
    cp build/aligned.apk build/memiarnia-unsigned.apk
    echo "OK: $PWD/build/memiarnia-unsigned.apk"
    exit 0
elif [ -f "$KEYS/memiarnia-release.jks" ]; then
    "$TOOLS/apksigner" sign --alignment-preserved --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled false --ks "$KEYS/memiarnia-release.jks" --ks-pass "file:$KEYS/memiarnia-release.pass" \
        --out build/memiarnia.apk build/aligned.apk
else
    [ -f debug.keystore ] || keytool -genkeypair -keystore debug.keystore -storepass android -keypass android \
        -alias memiarnia -keyalg RSA -validity 10000 -dname CN=Memiarnia
    "$TOOLS/apksigner" sign --alignment-preserved --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled false --ks debug.keystore --ks-pass pass:android --out build/memiarnia.apk build/aligned.apk
fi
echo "OK: $PWD/build/memiarnia.apk"
