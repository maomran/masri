// Copies the web app into www/, the folder the iOS app (Capacitor) ships.
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const FILES = [
  'index.html', 'styles.css', 'icon.svg', 'manifest.webmanifest',
  'app.js', 'audio.js', 'audiokey.js', 'conversations.js', 'lessons.js', 'scenes.js', 'map.js',
  'audio',
];
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of FILES) cpSync(f, `www/${f}`, { recursive: true });
console.log(`www/ ready (${FILES.length} entries)`);
