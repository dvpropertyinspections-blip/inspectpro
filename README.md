# InspectPro: build the Android APK and Windows EXE on GitHub

This repository holds both apps:

| Folder | Builds | Where data is saved |
|---|---|---|
| `mobile/` | **Android APK** (Capacitor) | Files in the app's own storage on the phone: `inspectpro/inspectpro-data.json`, a `photos/` folder, and a daily copy in `backups/` |
| `desktop/` | **Windows EXE**: an installer and a portable version (Electron) | Files on your drive, in `Documents\InspectPro Data\`: `inspectpro-data.json`, a `photos\` folder, and the last 60 daily copies in `backups\`. You can change the folder in **Settings → Backup & Data**. |

Each push to GitHub builds a new version automatically and publishes it under **Releases**.

---

## 1. One-time setup (about 10 minutes)

1. **Create a GitHub account.** Go to https://github.com/signup. A free account is enough.
2. **Create a private repository.**
   * Click **+**, then **New repository**.
   * Name: `inspectpro`.
   * Choose **Private**. This matters because the Android signing key is inside.
   * Click **Create**.
3. **Upload the files.**
   * Unzip `InspectPro-GitHub-Kit.zip`.
   * Open the `inspectpro` folder.
   * Select **everything inside it**, including the `.github` folder, and drag it onto the repository page. Use the **uploading an existing file** link.
   * Click **Commit changes**.
   * Check that you can see `.github`, `desktop`, `mobile` and `README.md`.
   * If `.github` didn't upload, go to **Add file → Create new file**. Name it `.github/workflows/build-android-apk.yml`, paste in the file's contents and commit. Do the same for `build-windows-exe.yml`.
4. **Start both builds.**
   * Open the **Actions** tab. If asked, click **I understand my workflows, enable them**.
   * Click **Build Android APK**, then **Run workflow**.
   * Click **Build Windows EXE**, then **Run workflow**.
   * The Android build takes about 6–8 minutes. The Windows build takes about 5 minutes.
5. **Download.** Open the repository page and click **Releases** on the right. Each build has its own release:
   * **InspectPro Android v1.x**: tap the `.apk` file on your phone.
   * **InspectPro Windows 1.0.x**: download `InspectPro-Setup-….exe`.

## 2. Install

**Windows**
* Run `InspectPro-Setup-….exe`.
* Windows SmartScreen may say *"Windows protected your PC"*, because the app isn't code-signed (a signing certificate costs money). Click **More info**, then **Run anyway**.
* InspectPro gets a Start-menu entry and a desktop shortcut.
* `InspectPro-Portable-….exe` runs straight from a USB stick or a folder, with no install.

**Android**
* Open the `.apk`.
* If asked, allow **Install unknown apps** for your browser or Files app.
* Tap **Install**.
* Allow **microphone** (for voice) and **camera** (for photos) when the app asks.

## 3. Updating later

| What you have | What to upload | Where |
|---|---|---|
| New `InspectPro Mobile.html` | Rename it to **`index.html`** | `mobile/www/` |
| New `InspectPro Desktop.html` | Rename it to **`index.html`** | `desktop/app/` |

To upload: open the folder on GitHub, then **Add file → Upload files → Commit**. The matching app rebuilds by itself. Install the new version **over** the old one. Your data stays, because it lives outside the app.

## 4. Building the EXE on your own PC (optional)

1. Install **Node.js LTS** from https://nodejs.org.
2. Double-click `desktop\build-windows-exe.bat`.
3. When it finishes, the `desktop\dist` folder opens with the installer and the portable EXE.

To try the app without building it, use `desktop\run-without-building.bat`.

## 5. Backups and moving data between devices

* **Windows:** the data folder is plain files. Put it inside **OneDrive or Dropbox** (Settings → Backup & Data → *Change data folder…*) and it's backed up automatically.
* **Phone to PC, or PC to phone:** use **Settings → Backup & Data → Download full backup** on one device and **Restore from backup** on the other.
* Your Stripe key is **never** put into backup files.

## 6. Stripe card payments

Go to **Settings → Payments → Stripe payment gateway**:

1. Create a **restricted key** at dashboard.stripe.com → Developers → API keys. Give it these permissions:
   * Products: Write
   * Prices: Write
   * Payment Links: Write
   * Checkout Sessions: Read
2. Paste the key into InspectPro and press **Test**.
3. On any inspection, go to **Payment → Create Stripe payment link**. The link is for the exact balance.
4. Click **Send to client**. The email or text includes the link.
5. When the client pays, InspectPro records the payment **automatically**. It checks every 5 minutes while the app is open, or you can press *Check for payment*.

Start with a **test** key (`rk_test_…`) and Stripe's test card `4242 4242 4242 4242`, then switch to your live key.

## Troubleshooting

| Problem | Fix |
|---|---|
| A build shows a red ✗ | Open the run, then the failed step, and read the last lines. First try **Re-run all jobs**. If it fails again, copy the error to Claude. |
| Android says "App not installed" when updating | The signing key changed. Keep `mobile/keystore/inspectpro.jks` exactly as it is. |
| Voice on Windows | Click a text box and press **Windows key + H**. That's Windows' built-in voice typing, and it works in every box. |
| Voice on Android says "not available" | Update the **Google** app and **Speech Recognition & Synthesis** from the Play Store. |
| Android printing | Use **Download report file**, then share or print it from the Share sheet. |
