const fs = require('fs');
let content = fs.readFileSync('components/AccountCreationFlow.tsx', 'utf8');

content = content.replace(/bg-emerald-500 border border-emerald-500\/20 rounded-2xl/g, 'bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-500/20 rounded-2xl');
content = content.replace(/bg-emerald-500 border border-emerald-500\/15 rounded-\[2\.5rem\]/g, 'bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-500/15 rounded-[2.5rem]');
content = content.replace(/bg-emerald-500 border border-emerald-500\/20 rounded-xl animate-fade-in/g, 'bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-500/20 rounded-xl animate-fade-in');

// Check line 783 CheckCircleIcon
content = content.replace(/<CheckCircleIcon className="w-12 h-12 text-emerald-600 dark:text-emerald-400" \/>/g, '<CheckCircleIcon className="w-12 h-12 text-white" />');
// Actually, earlier I changed text-emerald-500 to text-emerald-600 dark:text-emerald-400.
// Let's check what line 783 has now.
fs.writeFileSync('components/AccountCreationFlow.tsx', content);
