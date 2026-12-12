const fs = require('fs');
let content = fs.readFileSync('components/ReceiptViewerModal.tsx', 'utf8');

const target = `    if (!transaction) return null;`;
if (content.includes(target)) {
    content = content.replace(target, '');
    const jsxReturn = `    return (
        <AnimatePresence>
            {transaction && (`;
    if (content.includes(jsxReturn)) {
        content = content.replace(jsxReturn, `    if (!transaction) return null;\n\n` + jsxReturn);
    } else {
        const fallback = `    return (`;
        content = content.replace(fallback, `    if (!transaction) return null;\n\n` + fallback);
    }
    fs.writeFileSync('components/ReceiptViewerModal.tsx', content);
    console.log('Fixed ReceiptViewerModal');
}
