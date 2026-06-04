const fs = require('fs');
const path = require('path');

const componentsDir = path.join(__dirname, 'src', 'components');

const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  const filePath = path.join(componentsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Replace color="#fff" with color={colors.white}
  content = content.replace(/color="#fff"/g, 'color={colors.white}');
  content = content.replace(/color="#FFFFFF"/gi, 'color={colors.white}');
  
  // Replace color: '#fff' with color: colors.white
  content = content.replace(/color:\s*'#fff'/g, 'color: colors.white');
  content = content.replace(/color:\s*'#FFFFFF'/gi, 'color: colors.white');
  
  // Replace backgroundColor: '#fff' with backgroundColor: colors.white
  content = content.replace(/backgroundColor:\s*'#fff'/g, 'backgroundColor: colors.white');
  content = content.replace(/backgroundColor:\s*'#FFFFFF'/gi, 'backgroundColor: colors.white');

  // Replace rgba(255,255,255, with rgba(0,0,0,
  content = content.replace(/rgba\(255, ?255, ?255,/g, 'rgba(0,0,0,');
  
  // Replace any remaining string literals '#fff' with colors.white
  // e.g. borderColor: '#fff' -> borderColor: colors.white
  content = content.replace(/'#fff'/g, 'colors.white');
  content = content.replace(/'#FFFFFF'/gi, 'colors.white');

  fs.writeFileSync(filePath, content, 'utf8');
}

console.log("Colors updated!");
