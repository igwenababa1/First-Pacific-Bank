const fs = require('fs');
let content = fs.readFileSync('components/ActivityLog.tsx', 'utf8');

if (!content.includes('autoCategorizeTransactionWithGemini')) {
    content = content.replace(/import { db } from '\.\.\/services\/database';/, "import { db } from '../services/database';\nimport { autoCategorizeTransactionWithGemini } from '../services/geminiService';");
}

if (!content.includes('const [isAutoTagging')) {
    content = content.replace(/const \[tagFilter, setTagFilter\] = useState<string>\('All'\);/, "const [tagFilter, setTagFilter] = useState<string>('All');\n    const [isAutoTagging, setIsAutoTagging] = useState(false);");
}

if (!content.includes('const handleAutoTagIncoming')) {
    const handleFunc = `
    const handleAutoTagIncoming = async () => {
        setIsAutoTagging(true);
        try {
            const incomingUncategorized = transactions.filter(t => t.type === 'credit' && (!t.tags || t.tags.length === 0));
            const updatedTxs = [];
            for (const tx of incomingUncategorized) {
                const res = await autoCategorizeTransactionWithGemini(
                    tx.description,
                    tx.receiveAmount || tx.sendAmount,
                    tx.recipient?.bankName || tx.recipient?.fullName || tx.senderName
                );
                if (res && !res.isError) {
                    const updatedTx = { ...tx, category: res.category, tags: res.tags, confidence: res.confidence };
                    await db.saveTransaction(updatedTx);
                    updatedTxs.push(updatedTx);
                }
            }
            if (updatedTxs.length > 0) {
                onUpdateTransactions(updatedTxs.map(t => t.id), { tags: updatedTxs[0].tags }); // Optimistic trigger, real reload comes from DB subscription usually. 
            }
        } catch (e) {
            console.error("Failed to auto-tag incoming transactions", e);
        } finally {
            setIsAutoTagging(false);
        }
    };
    `;
    content = content.replace(/const allTags = useMemo\(/, handleFunc + "\n    const allTags = useMemo(");
}

if (!content.includes('Auto-Tag Incoming')) {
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
    content = content.replace(/\{allTags\.map\(tag => \([\s\S]*?\}\)\}/, "$&\n" + buttonHtml);
}

fs.writeFileSync('components/ActivityLog.tsx', content);
