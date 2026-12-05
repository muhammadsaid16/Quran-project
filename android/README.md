# باب الإتقان على Android

هذا مشروع Android Studio لتشغيل الموقع داخل WebView. يفتح `https://quran-project-opal.vercel.app/`، ويستخدم ألوان وشعار باب الإتقان، ويدعم زر الرجوع وإذن الميكروفون للتسميع الصوتي.

## الفتح والبناء

1. افتح مجلد `android` في Android Studio.
2. انتظر اكتمال Gradle Sync.
3. اختر جهازًا أو محاكيًا ثم شغّل `app`.
4. لبناء APK تجريبي، شغّل `./gradlew assembleDebug`. سيظهر الملف في `app/build/outputs/apk/debug/`.

المشروع يستخدم Android Gradle Plugin 9.4.1 وGradle 9.8.2 وAndroid SDK 36.
