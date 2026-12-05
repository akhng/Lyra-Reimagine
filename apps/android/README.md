# Lyra Pet for Android

The Android app is a **Trusted Web Activity** (TWA, ADR 0013): a small app that opens
`https://pet.lyra-life.com.au` full screen in Chrome, without the browser bar. App updates are
website updates; a new Play upload is only needed when something in this folder changes.

- Package name: `au.com.lyralife.pet` (permanent once uploaded to Google Play)
- Opens: `https://pet.lyra-life.com.au/home`
- Generated with Google's Bubblewrap (`@bubblewrap/core` 1.28.1); `twa-manifest.json` is its
  configuration, so `npx @bubblewrap/cli update` can regenerate the project later.
- Notifications from the website show as the app's notifications (notification delegation).

The **Android app** GitHub workflow builds it. Every push that changes this folder gets an unsigned test build; running the
workflow by hand makes the signed `.aab` you upload to Google Play.

## One-time setup

### 1. Make an upload key

The upload key proves uploads come from you. Google holds the separate key that signs the app
people install (Play App Signing), so a lost upload key can be reset through Play Console support,
but keep a backup anyway.

You need Java's `keytool`. It comes with Android Studio or any Java install (for example, Temurin
from adoptium.net). In a terminal:

```bash
keytool -genkeypair -v -keystore upload-keystore.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000 -storetype PKCS12
```

It asks for a password (remember it) and your name and location (any sensible values). Keep
`upload-keystore.jks` and the password in a password manager. Never commit it.

### 2. Add it to GitHub

Turn the key file into text:
- macOS: `base64 -i upload-keystore.jks | pbcopy` (copies it)
- Linux: `base64 -w0 upload-keystore.jks`
- Windows (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("upload-keystore.jks")) | Set-Clipboard`

GitHub → the repository → **Settings → Secrets and variables → Actions → New repository secret**:

| Name | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | the text from above |
| `ANDROID_KEYSTORE_PASSWORD` | the keystore password |

`ANDROID_KEY_ALIAS` (default `upload`) and `ANDROID_KEY_PASSWORD` (default: the keystore password)
are only needed if you chose different values.

### 3. Build the first release

GitHub → **Actions → Android app → Run workflow** (on `main`), version `1.0.0`. When it finishes,
download the `.aab` from the run's **Artifacts** (unzip it first).

### 4. Google Play Console

1. **Create app**: name *Lyra Pet*, app, free, default language English (Australia).
2. **Test and release → Testing → Internal testing → Create new release**. Accept Play App
   Signing when asked, upload the `.aab`, and roll it out to yourself as a tester.
3. **Collect every signing fingerprint.** Play Console's boxes are not enough on their own: on
   the first release the certificate Play actually signed with was not the one shown as the app
   signing key. So take both:
   - **Protect with Play → App integrity → Play app signing → Settings**: the SHA-256 of the app
     signing key (classic and, if shown, post-quantum) and of the upload key.
   - **The certificate in the real APK**: App bundle explorer → the version → **Downloads** →
     *Signed, universal APK*, then in PowerShell run
     `.\tools\apk-certificates.ps1 "$HOME\Downloads\<file>.apk"` (`keytool` can't read these
     APKs). Every fingerprint it prints must be in the list.
4. In **Vercel → Settings → Environment Variables** (Production), set:
   - `ANDROID_APP_PACKAGE` = `au.com.lyralife.pet`
   - `ANDROID_APP_SHA256` = all the fingerprints, separated by commas, no spaces

   **Redeploy** (a saved variable reaches the site only on the next deployment), then check in a
   private window that `https://pet.lyra-life.com.au/.well-known/assetlinks.json` lists them. Ask
   Google directly whether a fingerprint is linked:
   `https://digitalassetlinks.googleapis.com/v1/assetlinks:check?source.web.site=https://pet.lyra-life.com.au&relation=delegate_permission/common.handle_all_urls&target.android_app.package_name=au.com.lyralife.pet&target.android_app.certificate.sha256_fingerprint=<fingerprint>`
   should answer `"linked": true`. The site lets Google and browsers keep the file for 5 minutes.
5. Install from the **Internal testing** link (not the *internal app sharing* link on the bundle's
   Downloads page: that route signs with yet another key). It should open with **no browser
   bar**. If the ✕ and web address show: uninstall, clear Chrome's cache (Settings → Apps →
   Chrome → Storage & cache), restart, reinstall. Still there → run step 3's script again.

Fingerprints in use (December 2026): `DE:37:B4:…:73:3A`, `3A:71:46:…:66:06` (Play Console app
signing keys), `CC:B9:1C:…:9C:B5` (the certificate on the Play-signed APK) and `A7:9E:EF:…:8D:13`
(upload key).

### 5. Before the public release

- **Store listing**: short and full description, at least 2 phone screenshots, the 512 × 512 icon
  (`store_icon.png`) and a 1024 × 500 feature graphic.
- **App content**: privacy policy `https://pet.lyra-life.com.au/privacy`; Data safety form;
  delete-account URL `https://pet.lyra-life.com.au/delete-account`; content rating questionnaire;
  target audience 18+.
- **Personal developer accounts** must run a **closed test with at least 12 testers for 14 days in
  a row** before Google allows a production release. Organisation accounts skip this.

## Releasing an update

Only needed when this folder changes (the website updates itself). Run the workflow again with a
higher version name; the version code is the workflow run number, which always goes up. Upload the
new `.aab` in Play Console.
