const fs = require('fs');
let content = fs.readFileSync('components/AccountCreationFlow.tsx', 'utf8');

// fix text-rose-500 contrast in light mode
content = content.replace(/text-rose-500/g, 'text-rose-600 dark:text-rose-400');
content = content.replace(/text-rose-400/g, 'text-rose-600 dark:text-rose-400');

// fix emerald button text
content = content.replace(/bg-emerald-600 hover:bg-emerald-500 text-zinc-950 dark:text-white/g, 'bg-emerald-600 hover:bg-emerald-500 text-white');

fs.writeFileSync('components/AccountCreationFlow.tsx', content);
