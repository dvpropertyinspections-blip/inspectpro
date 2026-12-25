// Adds microphone, camera and app-link permissions to the generated Android project.
const fs = require('fs');
const f = 'android/app/src/main/AndroidManifest.xml';
let s = fs.readFileSync(f, 'utf8');
if (!s.includes('RECORD_AUDIO')) {
  s = s.replace('<uses-permission android:name="android.permission.INTERNET" />', `<uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />
    <queries>
        <intent><action android:name="android.speech.RecognitionService" /></intent>
        <intent><action android:name="android.intent.action.SENDTO" /><data android:scheme="mailto" /></intent>
        <intent><action android:name="android.intent.action.SENDTO" /><data android:scheme="smsto" /></intent>
        <intent><action android:name="android.intent.action.VIEW" /><data android:scheme="sms" /></intent>
        <intent><action android:name="android.intent.action.DIAL" /></intent>
        <intent><action android:name="android.intent.action.VIEW" /><data android:scheme="https" /></intent>
        <intent><action android:name="android.media.action.IMAGE_CAPTURE" /></intent>
    </queries>`);
  fs.writeFileSync(f, s);
  console.log('Manifest patched');
} else console.log('Manifest already patched');

// Data plate scanner: free Google ML Kit text and barcode reader that runs on the phone.
const path = require('path');
const root = 'android/app/src/main/java/ca/dvproperty/inspectpro', main = path.join(root, 'MainActivity.java');
fs.copyFileSync(path.join(__dirname, 'LabelReaderPlugin.java'), path.join(root, 'LabelReaderPlugin.java'));
let a = fs.readFileSync(main, 'utf8');
if (!a.includes('LabelReaderPlugin')) {
  // Newer Capacitor templates already have onCreate, older ones have an empty class. The plugin must be registered before super.onCreate.
  const n = /super\.onCreate\(/.test(a)
    ? a.replace(/([ \t]*)super\.onCreate\(/, '$1registerPlugin(LabelReaderPlugin.class);\n$1super.onCreate(')
    : a.replace(/(class MainActivity extends BridgeActivity\s*\{)/, `$1
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(LabelReaderPlugin.class);
        super.onCreate(savedInstanceState);
    }
`);
  if (n === a) throw new Error('MainActivity.java has changed; the label reader could not be added');
  fs.writeFileSync(main, n);
}
const gf = 'android/app/build.gradle'; let g = fs.readFileSync(gf, 'utf8');
if (!g.includes('com.google.mlkit')) {
  const n = g.replace(/\ndependencies\s*\{/, "\ndependencies {\n    implementation 'com.google.mlkit:text-recognition:16.0.1'\n    implementation 'com.google.mlkit:barcode-scanning:17.3.0'");
  if (n === g) throw new Error('build.gradle has changed; the label reader could not be added');
  fs.writeFileSync(gf, n);
}
// The shrinker (R8) removes the constructors that Google's text reader looks up by name, and the reader then fails on every photo. Keep all code.
{ let b = fs.readFileSync(gf, 'utf8'); const n = b.replace(/minifyEnabled\s*=?\s*true/g, 'minifyEnabled false').replace(/shrinkResources\s*=?\s*true/g, 'shrinkResources false');
  if (/minifyEnabled\s*=?\s*true/.test(n) || !/minifyEnabled false/.test(n)) throw new Error('build.gradle has changed; the shrinker could not be turned off'); fs.writeFileSync(gf, n); }
console.log('Label reader added');
