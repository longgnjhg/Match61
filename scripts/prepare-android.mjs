import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ANDROID_DIR = path.join(ROOT_DIR, 'android');
const APP_DIR = path.join(ANDROID_DIR, 'app');
const MANIFEST_PATH = path.join(APP_DIR, 'src', 'main', 'AndroidManifest.xml');
const BUILD_GRADLE_PATH = path.join(APP_DIR, 'build.gradle');
const RES_DIR = path.join(APP_DIR, 'src', 'main', 'res');
const ICONS_DIR = path.join(ROOT_DIR, 'public', 'assets', 'exported-images', 'app-icons');

const NPX_CMD = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function runCap(args) {
  execFileSync(NPX_CMD, ['cap', ...args], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
}

export function patchManifest(manifest) {
  const vibratePermission = '<uses-permission android:name="android.permission.VIBRATE" />';
  if (manifest.includes('android.permission.VIBRATE')) {
    return manifest;
  }

  const internetPermission = '<uses-permission android:name="android.permission.INTERNET" />';
  if (manifest.includes(internetPermission)) {
    return manifest.replace(internetPermission, `${internetPermission}\n    ${vibratePermission}`);
  }

  return manifest.replace('</manifest>', `    ${vibratePermission}\n</manifest>`);
}

export function patchBuildGradle(gradle, options = {}) {
  let next = gradle;

  if (options.versionCode !== undefined && options.versionCode !== '') {
    const parsedCode = Number.parseInt(String(options.versionCode), 10);
    if (!Number.isInteger(parsedCode) || parsedCode < 1) {
      throw new Error(`Invalid ANDROID_VERSION_CODE: ${options.versionCode}`);
    }
    next = next.replace(/versionCode\s+\d+/, `versionCode ${parsedCode}`);
  }

  if (options.versionName !== undefined && options.versionName !== '') {
    const safeName = String(options.versionName).replace(/["\\\r\n]/g, '');
    if (safeName) {
      next = next.replace(/versionName\s+"[^"]*"/, `versionName "${safeName}"`);
    }
  }

  if (!next.includes('ANDROID_KEYSTORE_PATH')) {
    const signingBlock = [
      '    signingConfigs {',
      '        if (System.getenv("ANDROID_KEYSTORE_PATH")) {',
      '            release {',
      '                storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))',
      '                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")',
      '                keyAlias System.getenv("ANDROID_KEY_ALIAS")',
      '                keyPassword System.getenv("ANDROID_KEY_PASSWORD") ?: System.getenv("ANDROID_KEYSTORE_PASSWORD")',
      '            }',
      '        }',
      '    }',
      '    buildTypes {',
    ].join('\n');

    next = next.replace(/    buildTypes \{/, signingBlock);

    next = next.replace(
      /(buildTypes\s*\{\s*\n\s*release\s*\{)/,
      [
        '$1',
        '            if (System.getenv("ANDROID_KEYSTORE_PATH")) {',
        '                signingConfig signingConfigs.release',
        '            }',
      ].join('\n'),
    );
  }

  return next;
}

function applyLauncherIcons() {
  const icon512 = path.join(ICONS_DIR, 'icon-512.png');
  const maskable512 = path.join(ICONS_DIR, 'icon-maskable-512.png');
  if (!fs.existsSync(icon512) || !fs.existsSync(maskable512)) {
    return;
  }

  const xxxhdpiDir = path.join(RES_DIR, 'mipmap-xxxhdpi');
  fs.mkdirSync(xxxhdpiDir, { recursive: true });
  fs.copyFileSync(icon512, path.join(xxxhdpiDir, 'ic_launcher.png'));
  fs.copyFileSync(icon512, path.join(xxxhdpiDir, 'ic_launcher_round.png'));
  fs.copyFileSync(maskable512, path.join(xxxhdpiDir, 'ic_launcher_foreground.png'));

  // Remove Capacitor's lower-density placeholder PNGs so Android scales down from xxxhdpi.
  for (const density of ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi']) {
    for (const fileName of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      const target = path.join(RES_DIR, density, fileName);
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    }
  }

  const bgXmlPath = path.join(RES_DIR, 'values', 'ic_launcher_background.xml');
  if (fs.existsSync(bgXmlPath)) {
    const bgXml = fs.readFileSync(bgXmlPath, 'utf8');
    const updatedBgXml = bgXml.replace(/#[0-9a-fA-F]{6,8}/, '#e11d48');
    fs.writeFileSync(bgXmlPath, updatedBgXml, 'utf8');
  }
}

function main() {
  if (!fs.existsSync(ANDROID_DIR)) {
    runCap(['add', 'android']);
  }

  runCap(['sync', 'android']);

  const syncedAiStudioAssets = path.join(APP_DIR, 'src', 'main', 'assets', 'public', 'assets', 'aistudio');
  if (fs.existsSync(syncedAiStudioAssets)) {
    fs.rmSync(syncedAiStudioAssets, { recursive: true, force: true });
  }

  if (fs.existsSync(MANIFEST_PATH)) {
    const currentManifest = fs.readFileSync(MANIFEST_PATH, 'utf8');
    const updatedManifest = patchManifest(currentManifest);
    if (updatedManifest !== currentManifest) {
      fs.writeFileSync(MANIFEST_PATH, updatedManifest, 'utf8');
    }
  }

  if (fs.existsSync(BUILD_GRADLE_PATH)) {
    const currentGradle = fs.readFileSync(BUILD_GRADLE_PATH, 'utf8');
    const updatedGradle = patchBuildGradle(currentGradle, {
      versionCode: process.env.ANDROID_VERSION_CODE,
      versionName: process.env.ANDROID_VERSION_NAME,
    });
    if (updatedGradle !== currentGradle) {
      fs.writeFileSync(BUILD_GRADLE_PATH, updatedGradle, 'utf8');
    }
  }

  applyLauncherIcons();
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  main();
}
