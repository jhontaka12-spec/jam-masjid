import JSZip from 'jszip';
import type { MosqueConfig } from './mosqueConfig';
import { DEFAULT_CONFIG } from './mosqueConfig';
import { buildStandaloneAppJs, buildStandaloneHtml, STANDALONE_PRAYTIMES_JS, STANDALONE_STYLES_CSS } from './androidTemplates';

export type ScreenOrientationOption = 'sensor' | 'sensorLandscape' | 'portrait';

export interface ApkBuildOptions {
  appName: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  orientation: ScreenOrientationOption;
  keepScreenOn: boolean;
  includeAndroidTvBanner: boolean;
  bakeCurrentConfig: boolean;
}

function sanitizePackageId(raw: string): string {
  const parts = raw
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .split('.')
    .filter(Boolean);
  if (parts.length < 2) return 'com.masjid.jamdigital';
  return parts.map((p) => (/^[a-z]/.test(p) ? p : `a${p}`)).join('.');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchBinaryAsset(url: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

export async function generateAndroidProjectZip(
  options: ApkBuildOptions,
  currentConfig: MosqueConfig
): Promise<{ blob: Blob; fileName: string; fileCount: number }> {
  const zip = new JSZip();
  const packageId = sanitizePackageId(options.packageId);
  const packagePath = packageId.replace(/\./g, '/');
  const appName = options.appName.trim() || 'Jam Digital Masjid';
  const versionName = options.versionName.trim() || '1.0.0';
  const versionCode = Math.max(1, Math.floor(Number(options.versionCode) || 1));

  // Root Gradle files
  zip.file(
    'settings.gradle',
    `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "JamDigitalMasjid"
include ':app'
`
  );

  zip.file(
    'build.gradle',
    `plugins {
    id 'com.android.application' version '8.5.2' apply false
}
`
  );

  zip.file(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
`
  );

  zip.file(
    'gradle/wrapper/gradle-wrapper.properties',
    `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.7-bin.zip
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`
  );

  // App module build.gradle
  zip.file(
    'app/build.gradle',
    `plugins {
    id 'com.android.application'
}

android {
    namespace '${packageId}'
    compileSdk 34

    defaultConfig {
        applicationId "${packageId}"
        minSdk 24
        targetSdk 34
        versionCode ${versionCode}
        versionName "${versionName}"
    }

    buildTypes {
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            signingConfig signingConfigs.debug
        }
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

dependencies {
    implementation 'androidx.appcompat:appcompat:1.7.0'
    implementation 'androidx.webkit:webkit:1.11.0'
}
`
  );

  zip.file('app/proguard-rules.pro', '# Keep WebView JS bridge safe\n');

  // AndroidManifest.xml
  const tvBannerAttr = options.includeAndroidTvBanner ? '\n        android:banner="@drawable/tv_banner"' : '';
  const leanbackCategory = options.includeAndroidTvBanner
    ? '\n                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />'
    : '';

  zip.file(
    'app/src/main/AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <uses-feature
        android:name="android.software.leanback"
        android:required="false" />
    <uses-feature
        android:name="android.hardware.touchscreen"
        android:required="false" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher"
        android:label="@string/app_name"${tvBannerAttr}
        android:supportsRtl="true"
        android:theme="@style/Theme.JamMasjid"
        android:usesCleartextTraffic="true">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden|uiMode"
            android:exported="true"
            android:screenOrientation="${options.orientation}">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />${leanbackCategory}
            </intent-filter>
        </activity>
    </application>
</manifest>
`
  );

  // MainActivity.java
  zip.file(
    `app/src/main/java/${packagePath}/MainActivity.java`,
    `package ${packageId};

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

public class MainActivity extends AppCompatActivity {
    private WebView webView;
    private static final int LOCATION_REQ = 101;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        ${
          options.keepScreenOn
            ? 'getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);'
            : '// Keep screen on disabled'
        }
        enableImmersiveFullscreen();

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setGeolocationEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.ACCESS_FINE_LOCATION)
                        != PackageManager.PERMISSION_GRANTED) {
                    ActivityCompat.requestPermissions(
                            MainActivity.this,
                            new String[]{Manifest.permission.ACCESS_FINE_LOCATION},
                            LOCATION_REQ
                    );
                }
                callback.invoke(origin, true, false);
            }
        });

        webView.loadUrl("file:///android_asset/www/index.html");

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack();
                } else {
                    finish();
                }
            }
        });
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveFullscreen();
        }
    }

    private void enableImmersiveFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            );
        }
    }
}
`
  );

  // Android resources
  zip.file(
    'app/src/main/res/values/strings.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXml(appName)}</string>
</resources>
`
  );

  zip.file(
    'app/src/main/res/values/styles.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.JamMasjid" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowContentOverlay">@null</item>
        <item name="android:windowBackground">@android:color/black</item>
    </style>
</resources>
`
  );

  if (options.includeAndroidTvBanner) {
    zip.file(
      'app/src/main/res/drawable/tv_banner.xml',
      `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient
        android:angle="135"
        android:startColor="#1e3a68"
        android:endColor="#0f172a" />
    <stroke android:width="3dp" android:color="#eab308" />
    <corners android:radius="12dp" />
</shape>
`
    );
  }

  // Launcher PNG icons
  const [icon192, icon512, iconSvgRes] = await Promise.all([
    fetchBinaryAsset('/pwa-192x192.png'),
    fetchBinaryAsset('/pwa-512x512.png'),
    fetch('/icon.svg').then((r) => (r.ok ? r.text() : '')).catch(() => ''),
  ]);

  if (icon192) {
    zip.file('app/src/main/res/mipmap-hdpi/ic_launcher.png', icon192);
    zip.file('app/src/main/res/mipmap-xhdpi/ic_launcher.png', icon192);
  }
  if (icon512) {
    zip.file('app/src/main/res/mipmap-xxhdpi/ic_launcher.png', icon512);
    zip.file('app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', icon512);
  }

  // Bundle complete offline web app inside assets/www/
  const configToBake = options.bakeCurrentConfig ? currentConfig : DEFAULT_CONFIG;
  zip.file('app/src/main/assets/www/index.html', buildStandaloneHtml());
  zip.file('app/src/main/assets/www/app.js', buildStandaloneAppJs(configToBake));
  zip.file('app/src/main/assets/www/praytimes.js', STANDALONE_PRAYTIMES_JS);
  zip.file('app/src/main/assets/www/styles.css', STANDALONE_STYLES_CSS);
  if (iconSvgRes) {
    zip.file('app/src/main/assets/www/icon.svg', iconSvgRes);
  }

  // GitHub Actions workflow so user can compile .apk in the cloud for free without Android Studio
  zip.file(
    '.github/workflows/build-apk.yml',
    `name: Build Android APK

on:
  workflow_dispatch:
  push:
    branches: [ main, master ]

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          java-version: '17'
          distribution: 'temurin'

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Build Debug & Release APK
        run: |
          gradle assembleDebug
          gradle assembleRelease

      - name: Upload APK Debug
        uses: actions/upload-artifact@v4
        with:
          name: jam-masjid-apk-debug
          path: app/build/outputs/apk/debug/*.apk

      - name: Upload APK Release
        uses: actions/upload-artifact@v4
        with:
          name: jam-masjid-apk-release
          path: app/build/outputs/apk/release/*.apk
`
  );

  zip.file(
    'README-BUILD-APK.md',
    `# ${appName} — Proyek Android APK

Paket ini berisi proyek Android Studio lengkap (WebView Offline + Fullscreen + Keep Screen On + Android TV Leanback) yang sudah memuat seluruh file aplikasi **Jam Digital Masjid** Anda (\`index.html\`, \`app.js\`, \`praytimes.js\`, \`styles.css\`).

## Cara 1: Build File .APK Otomatis di Cloud (Gratis, Tanpa Android Studio)
1. Buat repository baru di **GitHub** (github.com).
2. Ekstrak seluruh isi file ZIP ini lalu upload ke repository tersebut.
3. Buka tab **Actions** -> pilih **Build Android APK** -> klik **Run workflow**.
4. Tunggu ~2 menit, lalu download file **\`jam-masjid-apk-debug\`** (berisi file \`.apk\` siap install di HP & Android TV).

## Cara 2: Build File .APK di PC (Android Studio)
1. Ekstrak ZIP ini ke folder komputer.
2. Buka **Android Studio** -> **Open** -> pilih folder proyek ini.
3. Tunggu Gradle sinkronisasi selesai.
4. Klik menu **Build** -> **Build Bundle(s) / APK(s)** -> **Build APK(s)**.
5. File \`.apk\` akan muncul di \`app/build/outputs/apk/debug/app-debug.apk\`.

## Cara 3: Command Line (Jika sudah terpasang Java 17 & Android SDK)
\`\`\`bash
gradle assembleDebug
\`\`\`
`
  );

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const slug = appName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'jam-masjid';

  return {
    blob,
    fileName: `${slug}-android-apk-project.zip`,
    fileCount: Object.keys(zip.files).length,
  };
}
