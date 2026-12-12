const fs = require('fs');
let content = fs.readFileSync('components/Welcome.tsx', 'utf8');

content = content.replace(
    /className="bg-slate-900 border border-slate-200 dark:border-white\/10 w-full/g,
    'className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 w-full'
);

content = content.replace(
    /className="text-3xl sm:text-4xl font-black text-white mb-4 tracking-tighter uppercase"/g,
    'className="text-3xl sm:text-4xl font-black text-zinc-950 dark:text-white mb-4 tracking-tighter uppercase"'
);

// Fix the button backgrounds that are bg-slate-50 dark:bg-slate-950
// Since they are inside the modal, they can just use responsive text colors.
// h3 text-white
content = content.replace(
    /className="text-xl font-bold text-white mb-2 uppercase tracking-wide"/g,
    'className="text-xl font-bold text-zinc-950 dark:text-white mb-2 uppercase tracking-wide"'
);
content = content.replace(
    /className="text-xl font-bold text-white uppercase tracking-wide"/g,
    'className="text-xl font-bold text-zinc-950 dark:text-white uppercase tracking-wide"'
);

// icon containers
content = content.replace(
    /className="p-4 bg-slate-900 border border-slate-200 dark:border-white\/10 rounded-2xl w-fit mb-6 group-hover:border-([a-z0-9-]+)\/30 group-hover:scale-110 transition-all"/g,
    'className="p-4 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl w-fit mb-6 group-hover:border-$1/30 group-hover:scale-110 transition-all"'
);
content = content.replace(
    /className="p-4 bg-slate-900 border border-slate-200 dark:border-white\/10 rounded-2xl w-fit mb-6 group-hover:border-([a-z0-9-]+)\/30 group-hover:scale-110 transition-all flex items-center justify-center"/g,
    'className="p-4 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl w-fit mb-6 group-hover:border-$1/30 group-hover:scale-110 transition-all flex items-center justify-center"'
);

// icons
content = content.replace(
    /className="w-8 h-8 text-white group-hover/g,
    'className="w-8 h-8 text-slate-700 dark:text-white group-hover'
);

fs.writeFileSync('components/Welcome.tsx', content);
