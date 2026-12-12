const fs = require('fs');
const content = fs.readFileSync('components/Welcome.tsx', 'utf-8');

let newContent = content.replace(
  /<div className="min-h-\[100dvh\] flex items-center justify-center p-4 relative overflow-y-auto custom-scrollbar bg-transparent">/g,
  '<div className="min-h-[100dvh] flex relative overflow-y-auto custom-scrollbar bg-transparent">'
);

newContent = newContent.replace(
  /className={`w-full max-w-5xl relative z-20 auth-card h-auto lg:h-\[700px\] flex flex-col lg:flex-row bg-white\/5 dark:bg-slate-900\/60 backdrop-blur-2xl rounded-3xl border border-white\/20 shadow-2xl \${isAccountTypeSelectorOpen \? 'show-signup' : ''}`}/g,
  "className={`w-full min-h-screen relative z-20 auth-card flex flex-col lg:flex-row bg-transparent ${isAccountTypeSelectorOpen ? 'show-signup' : ''}`}"
);

newContent = newContent.replace(
  /w-full lg:w-1\/2 lg:h-full lg:absolute lg:top-0 lg:right-0 auth-overlay bg-white\/95 dark:bg-slate-900\/95 backdrop-blur-2xl shadow-2xl lg:rounded-3xl border border-slate-200\/80 dark:border-white\/10 p-6 sm:p-10 flex flex-col justify-center/g,
  "w-full lg:w-1/2 lg:h-full lg:absolute lg:top-0 lg:right-0 auth-overlay bg-white dark:bg-[#0B0F19] lg:rounded-none border-none p-6 sm:p-16 flex flex-col justify-center"
);

fs.writeFileSync('components/Welcome.tsx', newContent);
