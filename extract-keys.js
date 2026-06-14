const fs = require('fs');
const path = require('path');
const componentsDir = path.join(process.cwd(), 'src/components');
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('.tsx'));
const keys = {};
const regex = /t\(['"]([^'"]+)['"]\s*,\s*['"](.*?)['"]\)/g;
for (const file of files) {
  const content = fs.readFileSync(path.join(componentsDir, file), 'utf-8');
  let match;
  while ((match = regex.exec(content)) !== null) {
    keys[match[1]] = match[2];
  }
}
fs.writeFileSync('keys.json', JSON.stringify(keys, null, 2));
console.log('Extracted keys to keys.json');
