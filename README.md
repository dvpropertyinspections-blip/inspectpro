# InspectPro: home inspection software by DV Property Inspections

**InspectPro** runs a home-inspection business from start to finish. You can book an inspection with automatic pricing, write the report on site with photos and voice, get the contract signed on screen, take card payments through Stripe, and send the client a colour-coded report. It works on **Windows** and **Android**, works **offline**, and keeps all data **on your own device**.

<p align="center">
  <a href="https://dvpropertyinspections-blip.github.io/inspectpro/"><b>⬇️ Download page: Windows EXE and Android APK</b></a>
  &nbsp;·&nbsp; <a href="../../releases">All releases</a>
</p>

![Dashboard](docs/screenshots/desktop-dashboard.png)

---

## Contents

1. [Download and install](#-download-and-install)
2. [Tour of the app, with screenshots](#-tour-of-the-app)
3. [Colour coding](#-colour-coding)
4. [Where your data is saved](#-where-your-data-is-saved)
5. [How this repository works](#-how-this-repository-works)
6. [What the Releases are](#-what-the-releases-are)
7. [Updating the app](#-updating-the-app)
8. [Stripe card payments](#-stripe-card-payments)
9. [Troubleshooting](#-troubleshooting)

---

## 🆕 Update 4 (December 2026): Spectora data, route planner, automatic reminders, live reports, faster reporting

- **Import from Spectora** (Settings → Import from Spectora): clients, agents and past inspections. Safe to run twice — nothing is duplicated, and imported past jobs never trigger messages.
- **Today's route**: dashboard card / More → Today's route. Stops in appointment order on a map, km and drive-time estimates, a warning when two jobs are too close together, Navigate / Call buttons and "Open whole day in Google Maps".
- **Automatic reminders and receipts**: day-before reminder and payment receipt rules now send by themselves — texts through Twilio, e-mails from the Windows app through your own mailbox (Settings → E-mail sending). Reports and receipts sent from the computer then go straight out with the PDF attached, no Outlook window. Old jobs and old payments are never messaged.
- **Share live**: in the report writer, "Share live" keeps the client portal page updated about a minute after each change, with a "Report in progress" banner until you publish.
- **Faster reporting**: one-tap chips for the comments you use most on each item, and "Photo → comment" — take a photo and AI writes the comment in your template's style (needs the AI key) and attaches the photo.

## 🆕 Update 3 (December 2026): always-on sync + all Spectora templates

- **Sync computer ↔ phone, always on.** Settings → Sync devices. One-time setup on the computer (paste a GitHub access key), then the phone connects by scanning a QR code. Changes go out ~4 seconds after you make them and come in within a minute — and straight away when you open the app. A small light in the bottom corner shows the sync state; tap it if it turns orange or red.
- **All Spectora templates.** 12 templates added: CCPIA, DVPI IAQ, DVPI IAQ & Mold Analysis, DVPI Mold, DV Rental Inspection, Sandeep Sahota, Asbestos Survey, Ben Gromicko's Template, Mold/Indoor Air Quality Assessment, InterNACHI Commercial, Commercial Property Inspection, Commercial Inspection 2024 (every comment checked against Spectora).
- Template import now accepts Spectora's `.xls` export directly and keeps comments that have no title.

## 🆕 What's new (December 2026, update 2)

| Feature | Where | What it does |
|---|---|---|
| **Reports sent as PDF** | Publish → *Send the report* | Full and summary reports are attached as **PDF** on Windows, Android and in the browser (no more HTML files). *Download* on the report page also gives a PDF. |
| **Invoice / receipt to the client after payment** | Payment → *Record payment*; Stripe | After a payment is recorded (or a Stripe payment comes in) InspectPro offers to e-mail the PDF receipt. Stripe payment links also make Stripe e-mail its own invoice. New *Payment Receipt* e-mail template and *Payment receipt* automation. |
| **Camera or upload** | Report writer, property photo | Every photo box has **Camera** and **Upload** (phone gallery / computer files, several at once). On Windows you can drag photos onto the boxes. |
| **Cover (front page) photo** | Report writer → *Cover photo*; report page; inspection → Property | Take, upload or pick any report photo for the front page. |
| **Booking page fixed** | Website booking page | Requests are now e-mailed to you automatically (free FormSubmit service — click **Activate** in the first e-mail it sends you). Square feet and year built are required. If sending ever fails, the client gets e-mail / Gmail / copy buttons. |
| **AI comment suggestions** | Report writer → *✨ Suggest comment*, or type in the comment filter | Writes new comments in the same style as your template. Add a Claude API key in *Settings → AI assistant*; without one you get an offline draft. |
| **Client portal** | Report page → *Client portal*; Settings → Client portal | A private, encrypted web page per report: full report with photos and videos, summary, **repair-request builder** (repair / replace / credit, notes, print or e-mail to the agent) and the invoice with pay buttons. |
| **Photos, video and links on comments** | Report writer (under each comment); Templates → edit comment | Add videos and web links to a comment. Template comments can carry photos, video and links that are copied in each time the comment is used. |
| **Edit sections in templates** | Templates → *Edit section* (or ✎ on a section) | Rename, reorder, add and delete items, duplicate, move or delete the section. |
| **Import Spectora templates** | Templates → *Import Spectora template* | Accepts Spectora's Excel (.xlsx) or .csv export. |

## 🆕 What's new (December 2026 update)

| Feature | Where | What it does |
|---|---|---|
| **Your Spectora template built in** | Templates | All 13 sections and 1,168 comments from the DV Property Inspections Spectora template, with severities, recommendations and multiple-choice answers. All services use it. |
| **Import any Spectora template** | Templates → *Import Spectora template* | Spectora → Templates → Export gives an .xlsx file. Import it here and it becomes a template. You can also use a .csv file. |
| **Multiple-choice information** | Report writer → *Information* box | Tap one or more options, for example Roof material: *Asphalt, Metal*. The report shows "Material: Asphalt, Metal". Number answers have units, and **+ option** adds your own choice. |
| **Report e-mailed with attachments** | Publish → *Send the report* | **Windows:** makes PDF full and summary reports and opens a ready-to-send e-mail with them attached. **Android:** the share sheet opens with the report files attached (choose Gmail or Outlook). The e-mail includes report counts and the list of deficiencies. |
| **New contract** | Settings → Contracts | *Alberta Inspection Agreement (April 2024)*, typed from your contract letter, with client, address, fees and GST filled in automatically. |
| **Inspection-area map** | Dashboard | Map of today's, upcoming and recent inspections. Click a pin to open the inspection. |
| **Property photo and location map** | Inspection → Property / report cover | Photo of the house for the cover page, plus a location map in the Inspection Overview. |
| **Clickable table of contents** | Report | Contents and summary lines jump to the right section or deficiency. *✎ Edit in report writer* opens that item. |
| **Sync computer ↔ phone** | Settings → Sync devices | Changes go to your own **private** GitHub repository, and the other device picks them up within minutes. |
| **Data-plate reader** | Report writer → *Data plate* | Take a photo of a furnace, water heater or A/C label. It reads the brand, model and serial and works out the year built, age and typical service life. |
| **Two-way texting** | Messages; Settings → Text messaging | Uses your Twilio number. Text clients from the app, and their replies show up in *Messages*. Automations can text automatically. |
| **Website quote widget** | Settings → Quote widget | Copy-and-paste instant-quote box for your website. Hosted version: [quote.html](https://dvpropertyinspections-blip.github.io/inspectpro/quote.html). Booking page: [booking.html](https://dvpropertyinspections-blip.github.io/inspectpro/booking.html). |

## ⬇️ Download and install

The easiest way is the **[download page](https://dvpropertyinspections-blip.github.io/inspectpro/)**. It detects whether you're on a phone or a computer and offers the right file.

| | Windows | Android |
|---|---|---|
| **File** | `InspectPro-Setup-1.0.x.exe` is the installer (recommended).<br>`InspectPro-Portable-1.0.x.exe` runs without installing. | `InspectPro-Android-v1.x.apk` |
| **Install** | Open the file. If Windows shows *"Windows protected your PC"*, click **More info → Run anyway**. This appears because the app isn't code-signed, not because anything is wrong. | Tap the file **on your phone**. If asked, allow **Install unknown apps**, then tap **Install**. |
| **First start** | Your data folder `Documents\InspectPro Data` is created automatically. | Allow **microphone** (voice) and **camera** (photos) when asked. |

> There's no iPhone or Mac app. On those devices, open `InspectPro Mobile.html` or `InspectPro Desktop.html` in a browser.

---

## 🧭 Tour of the app

### Dashboard
Shows today's inspections, reports in progress, alerts (unsigned contracts, unpaid balances, unpublished reports), monthly revenue, a calendar, upcoming and unconfirmed jobs, messages that are due, and tasks.

![Dashboard](docs/screenshots/desktop-dashboard.png)

### Inspections list
Filters: All, Past, Yesterday, Today, Tomorrow, Future, Unconfirmed, In Progress, Unpaid, Published and Deleted. You can search by address, client, agent or order ID. **Export CSV** downloads the list, and **Import booking** brings in requests from your website. The coloured bar on each row shows its status.

![Inspections](docs/screenshots/desktop-inspections.png)

### Booking a new inspection
Pick the inspector and time. Enter the address, square footage and year built. Choose the client and agents, the services and add-ons, and an optional discount code. The **price, GST and duration update as you type**, using your square-footage tiers (for example, the Residential Inspection is $525 plus the tier for the size). You get a warning if the time is outside your hours or the day already has another inspection.

![New inspection](docs/screenshots/desktop-new-inspection.png)

### Inspection page
One page for everything about a job: status, alerts, people, fees and balance, property details, report progress, notes and an activity log. From the buttons you can start the report, sign the contract, take payment, email or text the client, get directions, duplicate the job as a re-inspection, add it to your calendar (.ics), or cancel it.

![Inspection](docs/screenshots/desktop-inspection.png)

### Report writer
The report is laid out as **Sections → Items → Comments**, the same way as the template.
* For each item, mark it **Inspected**, **Not Inspected** or **Not Present**.
* Tick comments from the library. They're grouped as Informational, Limitations and Defects.
* For each defect, set the **severity**, the **contractor type**, a **location tag** and an **estimated cost**, and add **photos**.
* You can add custom comments and save them back to the template.

![Report writer](docs/screenshots/desktop-report-writer.png)

### 🎤 Voice and smart deficiency search
Describe what you see, for example *"missing shingles at the back, about 400 dollars"*. InspectPro then:
* finds the matching comment, even if you use different words (eavestrough/gutter, plug/outlet, mould/mold, and so on),
* picks up the **location** (Rear), the **cost** ($400) and any **severity** words ("safety hazard"),
* adds it to the right item in one tap.

You can also speak commands: *next*, *previous*, *inspected*, *not present*, *go to electrical*, *note …*, *photo*. Every text box has a mic for dictation.
On Android, it uses Google's voice recognition. On Windows, click a box and press **Windows key + H**.

| Windows | Android |
|---|---|
| ![Voice search](docs/screenshots/desktop-voice-search.png) | <img src="docs/screenshots/mobile-voice-search.png" width="300"> |

### The finished report
* A cover page with company, client, inspector and weather details.
* An **automatic summary paragraph** and a count of defects by severity.
* Every section with its photos.
* **Print/PDF**, or **Download report file**: a single file you can email to the client. It includes **Pay now** buttons and a repair-request builder the client can use.
* **Publish** marks the report as delivered and opens the "Report ready" message.

![Report](docs/screenshots/desktop-report.png)

### Repair request builder
Tick defects (for example *All safety*) to build a repair-request list with locations, contractor types and costs. You can copy it or download it to send to the agent.

![Repair request](docs/screenshots/desktop-repair-request.png)

### Contracts and e-signature
In **Settings → Contracts** you can write your own agreements:
* format text (bold, headings, lists),
* insert **fields** such as `{{client_name}}`, `{{address}}` or `{{total}}`,
* insert ready-made **clauses** (scope, exclusions, liability, payment, cancellation, Alberta regulation, and more),
* choose which services each contract applies to.

The client ticks *I agree* and **signs on screen**. A signed copy is stored with the inspection.

| Contract editor | Signing |
|---|---|
| ![Contract editor](docs/screenshots/desktop-contract-editor.png) | ![Signing](docs/screenshots/desktop-contract-signing.png) |

### Payments
You can see the total, amount paid and balance for each inspection.
* **Stripe** creates a card payment link for the exact balance. Apple Pay and Google Pay also work. When the client pays, the payment is recorded automatically.
* PayPal.me, Interac e-Transfer and other instructions can be included as well.
* You can record payments manually and download an invoice or receipt.

![Payments](docs/screenshots/desktop-payments.png)

### Automations: email and text
**Rules** send a message template when something happens. There are 9 rules built in:
* booking confirmation,
* agent notice,
* contract reminder,
* reminder the day before,
* report ready (client and agent),
* payment reminder,
* review request,
* cancellation.

The **Outbox** lists messages that are due. One tap opens your email or texting app with the message filled in. If you connect a free Zapier webhook (in *Integrations*), messages are sent automatically.

| Outbox | Rules |
|---|---|
| ![Outbox](docs/screenshots/desktop-automations.png) | ![Rules](docs/screenshots/desktop-automation-rules.png) |

### Calendar, templates, contacts and metrics
| Calendar | Template editor |
|---|---|
| ![Calendar](docs/screenshots/desktop-calendar.png) | ![Templates](docs/screenshots/desktop-templates.png) |
| **Contacts** (agents and clients, CSV import and export, per-agent stats) | **Metrics** (inspections and revenue by month, referral sources, top agents, services, locations, defects) |
| ![Contacts](docs/screenshots/desktop-contacts.png) | ![Metrics](docs/screenshots/desktop-metrics.png) |

### Settings
These cover company details, **Services and fees** (base price, hours, square-footage tiers, add-ons), contracts, payments, the website booking page, discount codes, lists and tags, report text, availability, and backup.

| Services and fees | Stripe |
|---|---|
| ![Services](docs/screenshots/desktop-services-fees.png) | ![Stripe](docs/screenshots/desktop-stripe-settings.png) |

### Website booking page
**Settings → Website & Booking** creates a `booking.html` page for your website. It gives an **instant quote** from your real prices and has the contract checkbox and pay buttons. Requests arrive by email, and you paste them into **Inspections → Import booking**.

| Settings | The booking page your clients see |
|---|---|
| ![Website settings](docs/screenshots/desktop-website-booking.png) | ![Booking page](docs/screenshots/booking-page.png) |

### Android app
The Android app has the same features, laid out for one hand on site:
* a bottom tab bar,
* large buttons,
* the camera for photos,
* a floating mic button,
* **Prev/Next** to move through every item of the report.

| Dashboard | Inspection | Report sections | Writing an item |
|---|---|---|---|
| <img src="docs/screenshots/mobile-dashboard.png" width="200"> | <img src="docs/screenshots/mobile-inspection.png" width="200"> | <img src="docs/screenshots/mobile-report-sections.png" width="200"> | <img src="docs/screenshots/mobile-report-item.png" width="200"> |
| **Report** | **Inspections** | **Outbox** | **More menu** |
| <img src="docs/screenshots/mobile-report.png" width="200"> | <img src="docs/screenshots/mobile-inspections.png" width="200"> | <img src="docs/screenshots/mobile-automations.png" width="200"> | <img src="docs/screenshots/mobile-more.png" width="200"> |

---

## 🎨 Colour coding

Only a few colours are used, and each one always means the same thing:

| Colour | Inspection status | Defect severity |
|---|---|---|
| 🔵 Blue | Scheduled | Maintenance / minor |
| 🟠 Orange | In progress | Recommendation |
| 🟢 Green | Published / paid | — |
| 🔴 Red | Cancelled / unpaid | **Safety hazard** |
| ⚪ Gray | Unconfirmed / draft | — |

Orange buttons are the main actions: *New Inspection*, *Start Report*, *Publish*.

---

## 💾 Where your data is saved

| | Location | Backups |
|---|---|---|
| **Windows app** | `Documents\InspectPro Data\` holds `inspectpro-data.json` and a `photos\` folder. You can change this in **Settings → Backup & Data**. | A copy is saved automatically each day in `backups\`, and the last 60 days are kept. Put the folder in **OneDrive** for cloud backup. |
| **Android app** | The app's own storage on the phone: `inspectpro/inspectpro-data.json` and `photos/`. | A daily copy is kept, plus **Backup data now**, which you can share to Google Drive. |
| **Browser version** | The browser's storage. Clearing browser data erases it. | Use **Download full backup**. |

* **Moving between PC and phone:** **Settings → Backup & Data → Download full backup** on one device, then **Restore from backup** on the other.
* Your **Stripe key is never included** in backups.

---

## 🛠 How this repository works

```
inspectpro/
├── desktop/        Windows app (Electron)
│   ├── app/index.html      ← the InspectPro desktop app
│   ├── main.js, preload.js ← saves data as files on your drive, talks to Stripe
│   └── build-windows-exe.bat  build the EXE on your own PC (optional)
├── mobile/         Android app (Capacitor)
│   ├── www/index.html      ← the InspectPro mobile app
│   ├── assets/             app icon and splash screen
│   └── scripts/patch-android.js  adds microphone and camera permissions
├── docs/           download website (GitHub Pages) and screenshots
│   ├── index.html          the download page
│   ├── make-screenshots.js takes all the screenshots
│   └── screenshots/
└── .github/workflows/
    ├── build-android-apk.yml   builds and publishes the APK
    ├── build-windows-exe.yml   builds and publishes the installer and portable EXE
    └── docs-screenshots.yml    updates the screenshots when the app changes
```

When a file changes, GitHub's computers do the rest (in the **Actions** tab):

1. **Build Android APK** creates the Android project, adds permissions and icons, compiles, signs with your key, and publishes a release. It takes about 6 minutes.
2. **Build Windows EXE** packages the desktop app with Electron into an installer and a portable EXE, then publishes a release. It takes about 5 minutes.
3. **Update screenshots** opens both apps with demo data in a headless browser, takes all the screenshots above, and saves them in `docs/screenshots`.
4. **GitHub Pages** publishes the `docs/` folder as the download website.

---

## 📦 What the Releases are

A **Release** is a published version of the app with its files attached. Every build creates one automatically:

| Release | Attached files |
|---|---|
| **InspectPro Windows 1.0.x** (tag `windows-v1.0.x`) | `InspectPro-Setup-1.0.x.exe` is the installer (most people want this). `InspectPro-Portable-1.0.x.exe` runs without installing. |
| **InspectPro Android v1.x** (tag `android-v1.x`) | `InspectPro-Android-v1.x.apk` is the phone app. |

The number at the end goes up by one with each build. The newest release is always at the top, and the download page always points to the newest one. *Source code (zip/tar.gz)* is added by GitHub automatically, and you don't need it.

---

## 🔄 Updating the app

| What changed | Upload it as | Into folder |
|---|---|---|
| New `InspectPro Mobile.html` | `index.html` | `mobile/www/` |
| New `InspectPro Desktop.html` | `index.html` | `desktop/app/` |

To upload: open the folder on GitHub, then **Add file → Upload files → Commit changes**. The matching app rebuilds, the screenshots update, and a new release appears. Install it **over** the old version, and your data is kept.

---

## 💳 Stripe card payments

1. At dashboard.stripe.com, go to **Developers → API keys → Create restricted key**. Give it these permissions:
   * Products: Write
   * Prices: Write
   * Payment Links: Write
   * Checkout Sessions: Read
2. In InspectPro, go to **Settings → Payments**, paste the key and press **Test**.
3. On an inspection, go to **Payment → Create Stripe payment link → Send to client**.
4. When the client pays, the payment is recorded automatically. InspectPro checks every 5 minutes while it's open.

Start with a **test** key (`rk_test_…`) and the card `4242 4242 4242 4242`.

---

## ❓ Troubleshooting

| Problem | Fix |
|---|---|
| A build has a red ✗ in **Actions** | Open it, click the failed step and read the last lines. Try **Re-run all jobs**. If it still fails, ask Claude and include the error. |
| "Windows protected your PC" | Click **More info → Run anyway**. The app isn't code-signed. |
| Android says "App not installed" when updating | Versions after 1.35 use a new private signing key. Make a full backup (with photos), save it outside the app, uninstall the old app, install the new one, then restore. This is needed once. The key is in the repository secret `ANDROID_SIGNING_KEY`; don't change it. |
| Voice doesn't work on Android | Update the **Google** app and **Speech Recognition & Synthesis** from the Play Store. |
| Voice on Windows | Click a text box and press **Windows key + H**. |
| Printing on Android | Use **Download report file**, then share or print it. |

<sub>Screenshots are generated automatically from demo data. The names and addresses in them are fictional.</sub>
