const fs = require('fs');
const file = 'f:/soulbound-marwadi/src/index.css';
let text = fs.readFileSync(file, 'utf8');

const bsStart = text.indexOf('.bottom-sheet {');
const toastStart = text.indexOf('.toast-container {');

if (bsStart !== -1 && toastStart !== -1) {
    const before = text.substring(0, bsStart);
    const after = text.substring(toastStart);
    
    // We need to un-indent the after part since the formatter messed it up
    const fixedAfter = after.split('\n').map(line => {
        if (line.startsWith('  ')) return line.substring(2);
        return line;
    }).join('\n');

    const replacement = `.bottom-sheet {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 51;
  background: #1c1b1c;
  border-top-left-radius: 24px;
  border-top-right-radius: 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  max-height: 85vh;
  overflow-y: auto;
}

.bottom-sheet-handle {
  width: 36px;
  height: 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.2);
  margin: 12px auto 8px;
}

/* ========================================
   TAB BAR
   ======================================== */

.tab-bar {
  width: 100%;
  z-index: 40;
  background: rgba(20, 20, 22, 0.97);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}

.tab-indicator {
  position: absolute;
  height: 3px;
  border-radius: 3px;
  background: linear-gradient(90deg, #8083ff, #c0c1ff);
  top: 0;
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

/* ========================================
   TOAST NOTIFICATIONS
   ======================================== */

`;

    fs.writeFileSync(file, before + replacement + fixedAfter);
    console.log('Fixed index.css layout successfully!');
} else {
    console.log('Could not find markers');
}
