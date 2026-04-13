// Run with: node check-deps.js

const fs = require('fs');
const path = require('path');

const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));

console.log('=== Dependency Check ===\n');

const criticalDeps = [
  'react',
  'react-dom',
  '@mui/material',
  '@emotion/react',
  '@emotion/styled',
  'react-router-dom'
];

criticalDeps.forEach(dep => {
  const version = packageJson.dependencies[dep];
  if (version) {
    console.log(`✅ ${dep}: ${version}`);
  } else {
    console.log(`❌ ${dep}: MISSING`);
  }
});

console.log('\n=== Checking node_modules ===\n');

criticalDeps.forEach(dep => {
  const depPath = path.join('./node_modules', dep, 'package.json');
  if (fs.existsSync(depPath)) {
    const depPkg = JSON.parse(fs.readFileSync(depPath, 'utf8'));
    console.log(`✅ ${dep} installed: ${depPkg.version}`);
  } else {
    console.log(`❌ ${dep} NOT installed`);
  }
});