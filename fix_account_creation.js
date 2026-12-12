const fs = require('fs');
let content = fs.readFileSync('components/AccountCreationFlow.tsx', 'utf8');

// Fix bg-white hover:bg-white which creates invisible text in dark mode
content = content.replace(/bg-white hover:bg-white rounded-full/g, 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full');
content = content.replace(/bg-white rounded-\[2rem\] border border-slate-100 dark:border-white\/10  hover:bg-white/g, 'bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700');
content = content.replace(/bg-white hover:bg-white text-zinc-950 dark:text-white hover:text-slate-950 dark:hover:text-white border/g, 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white border');
content = content.replace(/hover:bg-white\[0\.02\]/g, 'hover:bg-black/5 dark:hover:bg-white/5');

// Fix primary buttons
content = content.replace(/bg-primary hover:bg-text-primary600 text-zinc-950 dark:text-white/g, 'bg-primary hover:bg-primary/90 text-white');
content = content.replace(/bg-primary hover:bg-text-primary600/g, 'bg-primary hover:bg-primary/90');
content = content.replace(/bg-primary text-white dark:text-zinc-950/g, 'bg-primary text-white');
content = content.replace(/CameraIcon className="w-4 h-4 text-zinc-950 dark:text-white"/g, 'CameraIcon className="w-4 h-4 text-white"');

// Fix dark:hover:bg-white creating white-on-white text in dark mode
content = content.replace(/dark:hover:bg-white text-zinc-950 dark:text-white/g, 'dark:hover:bg-slate-800 text-zinc-950 dark:text-white');
content = content.replace(/dark:hover:bg-white rounded-full/g, 'dark:hover:bg-slate-700 rounded-full');

// Fix other missing dark:bg- on bg-white
content = content.replace(/'bg-white border-slate-100/g, "'bg-white dark:bg-slate-800 border-slate-200");
content = content.replace(/bg-white text-zinc-950 dark:text-white font-black/g, "bg-white dark:bg-slate-800 text-zinc-950 dark:text-white font-black");

// Fix red error box
content = content.replace(/bg-red-500 border border-red-500\/20/g, 'bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20');
content = content.replace(/text-red-400 uppercase tracking-wide/g, 'text-red-600 dark:text-red-400 uppercase tracking-wide');

// Fix dark:text-[#1E293B] on dark background
content = content.replace(/dark:text-\[#1E293B\]/g, 'dark:text-slate-300');
content = content.replace(/dark:text-\[\#1E293B\]/g, 'dark:text-slate-300');

// Fix missing dark:bg on bg-slate-50 if any important ones
content = content.replace(/className="bg-slate-50 dark:bg-slate-800/g, 'className="bg-slate-50 dark:bg-slate-800'); // already has dark
content = content.replace(/className="w-full bg-slate-50 dark:bg-slate-800/g, 'className="w-full bg-slate-50 dark:bg-slate-800'); // already has dark

// Fix progress bar bg-white
content = content.replace(/ : 'bg-white'}/g, " : 'bg-slate-200 dark:bg-slate-800'}");

fs.writeFileSync('components/AccountCreationFlow.tsx', content);
