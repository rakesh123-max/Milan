const fs = require('fs');
const path = require('path');

const componentsDir = path.join(__dirname, 'src', 'components');
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  // Skip SettingsView as we already did it
  if (file === 'SettingsView.tsx') continue;

  const filePath = path.join(componentsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Check if it's already refactored
  if (content.includes('useStyles(colors)')) continue;

  // 1. Fix imports
  // Remove `colors` from import { ..., colors, ... } from '../theme'
  content = content.replace(/import\s*\{\s*([^}]*?)\bcolors\b([^}]*)\s*\}\s*from\s*['"]\.\.\/theme['"];?/, (match, p1, p2) => {
    let newImport = (p1 + p2).replace(/,\s*,/g, ',').trim();
    if (newImport.startsWith(',')) newImport = newImport.slice(1).trim();
    if (newImport.endsWith(',')) newImport = newImport.slice(0, -1).trim();
    
    if (newImport.length > 0) {
      return `import { ${newImport}, useTheme } from '../theme';`;
    } else {
      return `import { useTheme } from '../theme';`;
    }
  });

  // If it didn't have colors imported from theme, just make sure useTheme is there (fallback)
  if (!content.includes('useTheme')) {
    content = content.replace(/(import .* from 'react-native';)/, "$1\nimport { useTheme } from '../theme';");
  }

  // 2. Change StyleSheet.create
  content = content.replace(/const\s+s\s*=\s*StyleSheet\.create\(\{/, 'const useStyles = (colors: any) => StyleSheet.create({');

  // 3. Inject useTheme into the component function
  // We look for `export default function ComponentName(...) {`
  content = content.replace(/(export default function [^{]+\{)/, `$1
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);`);

  // Ensure React is imported for useMemo
  if (!content.includes('import React')) {
    content = `import React from 'react';\n` + content;
  }

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Refactored ${file}`);
}
