const fs = require('fs');
let content = fs.readFileSync('./components/AdvancedFirstPage.tsx', 'utf8');

// Soften major headings
content = content.replace(/className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight leading-\[1.05\] max-w-5xl mb-6 text-white"/g, 
  'className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-tight max-w-5xl mb-6 text-slate-100"');

content = content.replace(/<span className="text-primary underline decoration-primary\/40 underline-offset-8">/g, 
  '<span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-emerald-400">');

content = content.replace(/className="text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white/g, 
  'className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-100');

content = content.replace(/className="text-2xl font-bold text-white uppercase tracking-tight/g, 
  'className="text-2xl font-semibold text-slate-100 tracking-tight');

content = content.replace(/className="text-2xl sm:text-3xl font-bold uppercase text-white tracking-tight"/g, 
  'className="text-2xl sm:text-3xl font-semibold text-slate-100 tracking-tight"');

content = content.replace(/className="text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white/g,
  'className="text-3xl sm:text-4xl font-semibold text-slate-100 tracking-tight');

content = content.replace(/text-slate-300 font-normal/g, 'text-slate-400 font-medium');

// Improve colors
content = content.replace(/bg-slate-950/g, 'bg-[#040810]');
content = content.replace(/bg-slate-900\/80/g, 'bg-[#0a0f1c]/90');
content = content.replace(/bg-slate-900/g, 'bg-[#0a0f1c]');
content = content.replace(/border-slate-800/g, 'border-slate-800/60');
content = content.replace(/border-slate-700/g, 'border-slate-700/40');

fs.writeFileSync('./components/AdvancedFirstPage.tsx', content);
