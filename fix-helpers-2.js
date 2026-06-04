const fs = require('fs');
const path = require('path');

const filesToFix = [
  path.join(__dirname, 'src', 'components', 'OnboardingFlow.tsx'),
  path.join(__dirname, 'src', 'components', 'ProfileDetailView.tsx')
];

for (const filePath of filesToFix) {
  let content = fs.readFileSync(filePath, 'utf8');

  // Regex to match function declarations that do not have `const colors = useTheme();`
  // We want to match: function SomeName(ANYTHING) {
  // Using [\s\S]*? to match lazily until the last ) { before the body
  const functionRegex = /^(function\s+[a-zA-Z0-9_]+\s*\(.*?\)\s*\{)(?!\s*const colors = useTheme\(\);)/gm;

  content = content.replace(functionRegex, `$1
  const colors = useTheme();
  const s = React.useMemo(() => useStyles(colors), [colors]);`);

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Fixed helpers in ${path.basename(filePath)}`);
}
