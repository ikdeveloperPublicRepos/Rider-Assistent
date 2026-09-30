# Integrity Bug Report: Rider Assistant (`com.rider.assistant`)

**Environment:** Windows 11  
**Project Path:** `c:\Users\Ikdeveloper\Projects\Web Apps\RiderAssistant 1.0\android`  
**Date:** September 30, 2026  

---

## 1. Executive Summary & Diagnostic Findings

During our full diagnostic inspection of the native Android codebase, Gradle setup, local environment variables, SDK directories, and Capacitor bridges, we identified **5 Critical System & Configuration Blockers** preventing successful Gradle builds, native compilation, and Android Studio execution.

---

## 2. Comprehensive Breakdown of Issues Identified

### Issue 1: Environment & Gradle JDK Mismatch (`JAVA_HOME` Missing)
- **Root Cause:** System environment variables do not have `JAVA_HOME` set, and Java is not present in system `PATH`.
- **Impact:** Running `./gradlew assembleDebug` or command-line Gradle scripts fails immediately with:
  ```
  ERROR: JAVA_HOME is not set and no 'java' command could be found in your PATH.
  ```
- **Android Studio JDK Path:** Android Studio is installed at `C:\Program Files\Android\Android Studio` with JetBrains Runtime (JBR) JDK 25 bundled (`C:\Program Files\Android\Android Studio\jbr`).

---

### Issue 2: Extreme Version Incompatibilities (AGP 9.4.1 + Gradle 9.7.1 + Java 25 + Capacitor 7/8)
- **Root Cause in `android/build.gradle` & `android/gradle/wrapper/gradle-wrapper.properties`:**
  - `classpath 'com.android.tools.build:gradle:9.4.1'` (Non-existent / ultra-experimental AGP version).
  - `distributionUrl=https://services.gradle.org/distributions/gradle-9.7.1-bin.zip` (Incompatible with current Capacitor Android 6/7 core plugins).
  - `compileSdkVersion = 36` and `targetSdkVersion = 36` in [variables.gradle](file:///c:/Users/Ikdeveloper/Projects/Web%20Apps/RiderAssistant%201.0/android/variables.gradle#L3-L4) (SDK 36 is preview/experimental; Android 15 standard is SDK 35, Android 14 standard is SDK 34).
- **Capacitor Dependency Versioning in `package.json`:**
  - `@capacitor/android`: `^8.5.1` (Non-standard version bump).
  - Android Gradle Plugin (AGP) 8.2.x–8.7.x with Gradle 8.4/8.7 and JDK 17/21 is the established stable baseline for Capacitor apps.

---

### Issue 3: Invalid Android Manifest Permission Declarations & Android 14/15 Violations
- **Root Cause in `android/app/src/main/AndroidManifest.xml`:**
  - **Duplicate Perms:** `android.permission.INTERNET` is defined twice (Lines 5 and 59).
  - **Illegal Service Types:** `FOREGROUND_SERVICE_SPECIAL_USE` (Line 15) declared without the required `<property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" ... />` meta-data element under application/service. On Android 14+ (API 34/35), launching special-use or location foreground services without declaring service runtime types inside `<service>` tags throws runtime SecurityExceptions and causes Play Console rejections.

---

### Issue 4: Capacitor Web Assets Out of Sync
- **Root Cause in `android/app/src/main/assets/public`:**
  - The assets folder contains legacy placeholder files (`index.html`, `cordova.js`, `cordova_plugins.js`) and lacks the bundled Vite web application build (`dist` contents).
  - Capacitor native bridge will render a raw placeholder page rather than the React Rider Assistant UI.

---

### Issue 5: Disk Space & Android SDK Cleanup Analysis
- **Current Disk Usage Audit of `C:\Users\Ikdeveloper\AppData\Local\Android\Sdk`:**
  - `system-images`: **2.55 GB** (`android-24 / google_apis_playstore / x86` - outdated Android 7.0 emulator system image).
  - `emulator`: **1.01 GB**
  - `platforms`: **0.22 GB** (`android-36` and `android-37.0` preview platform files).
  - `build-tools`: **0.13 GB** (`36.0.0`)
  - `sources`: **0.21 GB**
  - **SDK Directory Total:** ~4.12 GB total SDK size.
  - **Recommendation:** The disk bloat comes from Android Studio downloading outdated emulator system images (`android-24`, 2.55GB) and unreleased platform previews (`android-37.0`).

---

## 3. Recommended Fixes & Step-by-Step Action Plan

### Step 1: Set Windows Environment Variables
1. Press `Win + R`, type `sysdm.cpl`, and hit Enter.
2. Go to **Advanced** > **Environment Variables**.
3. Under **User variables** or **System variables**, create/edit:
   - **Variable name:** `JAVA_HOME`
   - **Variable value:** `C:\Program Files\Android\Android Studio\jbr`
4. Add `%JAVA_HOME%\bin` to your `Path` variable.

---

### Step 2: Fix Gradle & Android SDK Configurations

#### 1. Update [variables.gradle](file:///c:/Users/Ikdeveloper/Projects/Web%20Apps/RiderAssistant%201.0/android/variables.gradle)
Use stable SDK targets (API 34 / API 35) and valid AndroidX dependencies:
```groovy
ext {
    minSdkVersion = 24
    compileSdkVersion = 35
    targetSdkVersion = 35
    androidxActivityVersion = '1.9.2'
    androidxAppCompatVersion = '1.7.0'
    androidxCoordinatorLayoutVersion = '1.2.0'
    androidxCoreVersion = '1.13.1'
    androidxFragmentVersion = '1.8.3'
    coreSplashScreenVersion = '1.0.1'
    androidxWebkitVersion = '1.12.0'
    junitVersion = '4.13.2'
    androidxJunitVersion = '1.2.1'
    androidxEspressoCoreVersion = '3.6.1'
    cordovaAndroidVersion = '10.1.1'
}
```

#### 2. Update [android/build.gradle](file:///c:/Users/Ikdeveloper/Projects/Web%20Apps/RiderAssistant%201.0/android/build.gradle)
Set AGP to a stable version compatible with Java 17/21 (AGP 8.5.2):
```groovy
buildscript {
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:8.5.2'
        classpath 'com.google.gms:google-services:4.4.2'
    }
}
```

#### 3. Update [gradle-wrapper.properties](file:///c:/Users/Ikdeveloper/Projects/Web%20Apps/RiderAssistant%201.0/android/gradle/wrapper/gradle-wrapper.properties)
Set Gradle distribution to standard stable `8.7`:
```properties
distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\://services.gradle.org/distributions/gradle-8.7-bin.zip
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
```

#### 4. Verify [local.properties](file:///c:/Users/Ikdeveloper/Projects/Web%20Apps/RiderAssistant%201.0/android/local.properties)
Ensure `sdk.dir` is properly escaped:
```properties
sdk.dir=C\:\\Users\\Ikdeveloper\\AppData\\Local\\Android\\Sdk
```

---

### Step 3: Clean Up Android SDK Disk Space
Run the following PowerShell commands or delete via Android Studio SDK Manager to free up 3+ GB:

```powershell
# Remove unused old Android 7.0 system images (2.55 GB)
Remove-Item -Recurse -Force "C:\Users\Ikdeveloper\AppData\Local\Android\Sdk\system-images\android-24"

# Remove preview/unsupported platform SDK 37 (0.15 GB)
Remove-Item -Recurse -Force "C:\Users\Ikdeveloper\AppData\Local\Android\Sdk\platforms\android-37.0"
```

---

### Step 4: Sync Capacitor Native Assets
In the root of the project, execute:
```bash
npm run build
npx cap sync android
```
This will compile the React web app into `dist` and copy all compiled assets and native plugin bridges into `/android/app/src/main/assets/public`.

---

### Step 5: Sanitize [AndroidManifest.xml](file:///c:/Users/Ikdeveloper/Projects/Web%20Apps/RiderAssistant%201.0/android/app/src/main/AndroidManifest.xml)
Remove duplicate `INTERNET` permission and fix `FOREGROUND_SERVICE` attributes:
```xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Internet & Network -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- Location Tracking -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />

    <!-- Foreground Service -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Battery Optimization -->
    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">

        <activity
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation|density"
            android:name=".MainActivity"
            android:label="@string/title_activity_main"
            android:theme="@style/AppTheme.NoActionBarLaunch"
            android:launchMode="singleTask"
            android:exported="true">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>

        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>
    </application>
</manifest>
```

---

### Step 6: Verify Build Execution
Once the configuration changes above are applied, verify the build from PowerShell:
```powershell
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat assembleDebug
```
