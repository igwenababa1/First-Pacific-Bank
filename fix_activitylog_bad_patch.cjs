const fs = require('fs');
let content = fs.readFileSync('components/ActivityLog.tsx', 'utf8');

const buttonHtml = `
                                {allTags.length > 0 && (
                                    <button
                                        onClick={handleAutoTagIncoming}
                                        disabled={isAutoTagging}
                                        className="ml-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg disabled:opacity-50"
                                    >
                                        <ZapIcon className="w-3 h-3" />
                                        {isAutoTagging ? 'Tagging...' : 'Auto-Tag Incoming (AI)'}
                                    </button>
                                )}
`;

content = content.replace(/(<span className="text-\[10px\] font-black text-zinc-950 dark:text-white uppercase tracking-widest mr-2">Filter by Tag:<\/span>)/, buttonHtml + "\n$1");

fs.writeFileSync('components/ActivityLog.tsx', content);
