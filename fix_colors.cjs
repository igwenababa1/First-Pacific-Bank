const fs = require('fs');
let content = fs.readFileSync('components/AccountCreationFlow.tsx', 'utf8');

// Fix text-emerald-400 in light mode (too light against white)
content = content.replace(/text-emerald-400/g, 'text-emerald-600 dark:text-emerald-400');
// Also text-emerald-500 can be hard to read
content = content.replace(/text-emerald-500/g, 'text-emerald-600 dark:text-emerald-400');

// But wait, line 1293: `bg-emerald-500 text-emerald-400` ?
// Wait, `bg-emerald-500 text-emerald-400` is weird. Emerald text on emerald background?
content = content.replace(/bg-emerald-500 text-emerald-600 dark:text-emerald-400 border border-emerald-500\/20/g, 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20');
content = content.replace(/bg-emerald-500 px-3 py-1/g, 'bg-emerald-100 dark:bg-emerald-500/20 px-3 py-1');

// Let's replace the fixed things properly:
fs.writeFileSync('components/AccountCreationFlow.tsx', content);
