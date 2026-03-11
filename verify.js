const fs = require('fs');
const path = require('path');

console.log('Checking if files exist...');

const files = [
  'src/renderer/hooks/useKeyboardShortcuts.ts',
  'src/renderer/features/settings/LLMSettings.tsx',
  'src/renderer/features/editor/Editor.tsx',
  'src/renderer/App.tsx'
];

files.forEach(f => {
  const fullPath = path.join(__dirname, f);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf8');
    console.log(`✓ ${f} exists (${content.length} chars)`);
  } else {
    console.log(`✗ ${f} NOT FOUND`);
  }
});

console.log('\nChecking built output...');
const outFiles = [
  'out/main/index.js',
  'out/renderer/index.html',
  'out/preload/index.js'
];

outFiles.forEach(f => {
  const fullPath = path.join(__dirname, f);
  if (fs.existsSync(fullPath)) {
    console.log(`✓ ${f} exists`);
  } else {
    console.log(`✗ ${f} NOT FOUND`);
  }
});
