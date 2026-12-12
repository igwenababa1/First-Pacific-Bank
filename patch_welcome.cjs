const fs = require('fs');
let content = fs.readFileSync('components/Welcome.tsx', 'utf8');

content = content.replace(
    /className="text-2xl font-bold text-white mb-6 uppercase tracking-wider text-center lg:mt-4"/g,
    'className="text-2xl font-bold text-zinc-950 dark:text-white mb-6 uppercase tracking-wider text-center lg:mt-4"'
);

// Replace button backgrounds
content = content.replace(
    /className="w-full text-left p-5 rounded-2xl bg-white\/5 hover:bg-white\/10 border border-white\/10 hover:border-([a-z0-9-]+)\/50 transition-all group flex items-center gap-4"/g,
    'className="w-full text-left p-5 rounded-2xl bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 hover:border-$1/50 transition-all group flex items-center gap-4 shadow-sm dark:shadow-none"'
);

// Replace icon container
content = content.replace(
    /className="p-3 bg-slate-900 border border-white\/10 rounded-xl group-hover:border-([a-z0-9-]+)\/30 transition-colors"/g,
    'className="p-3 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl group-hover:border-$1/30 transition-colors"'
);

// Replace text-white on h3
content = content.replace(
    /className="text-sm font-bold text-white uppercase tracking-wide/g,
    'className="text-sm font-bold text-zinc-950 dark:text-white uppercase tracking-wide'
);

// Replace text-slate-300 on p
content = content.replace(
    /className="text-xs text-slate-300 mt-1"/g,
    'className="text-xs text-slate-500 dark:text-slate-300 mt-1"'
);

// Replace icon text-white
content = content.replace(
    /className="w-6 h-6 text-white group-hover/g,
    'className="w-6 h-6 text-slate-700 dark:text-white group-hover'
);

// The main container for the right pane needs a background in light mode so the text is readable, since it's transparent by default
content = content.replace(
    /className={`w-full lg:w-1\/2 lg:h-full lg:absolute lg:top-0 lg:right-0 p-6 lg:p-8 overflow-y-auto custom-scrollbar flex flex-col justify-center \$\{!\isAccountTypeSelectorOpen \? 'hidden lg:flex lg:opacity-100' : 'flex'\}`}/g,
    'className={`w-full lg:w-1/2 lg:h-full lg:absolute lg:top-0 lg:right-0 p-6 lg:p-8 overflow-y-auto custom-scrollbar flex flex-col justify-center bg-slate-50/95 dark:bg-transparent backdrop-blur-md dark:backdrop-blur-none ${!isAccountTypeSelectorOpen ? \\\'hidden lg:flex lg:opacity-100\\\' : \\\'flex\\\'}`}'
);

// Also Left pane text should be responsive
content = content.replace(
    /className="text-slate-200 mt-2 font-medium text-base mb-10 max-w-sm"/g,
    'className="text-zinc-950 dark:text-slate-200 mt-2 font-medium text-base mb-10 max-w-sm"'
);
content = content.replace(
    /className="text-slate-300 text-sm mb-4"/g,
    'className="text-slate-600 dark:text-slate-300 text-sm mb-4 font-bold"'
);
content = content.replace(
    /className="px-8 py-3 rounded-xl border border-white\/20 text-white font-bold hover:bg-white\/10 transition-colors shadow-lg"/g,
    'className="px-8 py-3 rounded-xl border border-slate-300 dark:border-white/20 text-zinc-950 dark:text-white font-bold bg-white/50 dark:bg-transparent hover:bg-white/80 dark:hover:bg-white/10 transition-colors shadow-lg"'
);

content = content.replace(
    /className="w-16 h-16 text-white"/g,
    'className="w-16 h-16 text-zinc-950 dark:text-white"'
);

content = content.replace(
    /className="text-sm font-bold text-slate-300 hover:text-white underline"/g,
    'className="text-sm font-bold text-slate-500 dark:text-slate-300 hover:text-zinc-950 dark:hover:text-white underline"'
);

fs.writeFileSync('components/Welcome.tsx', content);
