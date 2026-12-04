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
3. **Test and release → Setup → App signing** (called *App integrity* in some versions): copy both
   **SHA-256 certificate fingerprints**, the app signing key's and the upload key's.
4. In **Vercel → Settings → Environment Variables** (Production), set:
   - `ANDROID_APP_PACKAGE` = `au.com.lyralife.pet`
   - `ANDROID_APP_SHA256` = the two fingerprints, separated by a comma
   Redeploy, then open `https://pet.lyra-life.com.au/.well-known/assetlinks.json`: it should list
   the package and both fingerprints.
5. Install the app from the internal testing link. It should open with **no browser bar**. If a
   bar with the web address shows, the fingerprints or package name don't match.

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
