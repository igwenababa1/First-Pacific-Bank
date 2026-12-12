const fs = require('fs');
let content = fs.readFileSync('components/SmartyAddressInput.tsx', 'utf8');

content = content.replace(/dark:border-slate-300/g, 'dark:border-slate-700');
content = content.replace(/text-\[#0F172A\] dark:text-\[#1E293B\]/g, 'text-[#0F172A] dark:text-white');
content = content.replace(/bg-slate-100 dark:bg-slate-900 text-\[#0F172A\] rounded-lg/g, 'bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-slate-300 rounded-lg');
content = content.replace(/text-\[#0F172A\]" \/>/g, 'text-[#0F172A] dark:text-slate-400" />');

fs.writeFileSync('components/SmartyAddressInput.tsx', content);
