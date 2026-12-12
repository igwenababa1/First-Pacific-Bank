const fs = require('fs');
let content = fs.readFileSync('components/VoiceConfirmationModal.tsx', 'utf8');
content = content.replace(/\\`/g, '`').replace(/\\\$/g, '$');
fs.writeFileSync('components/VoiceConfirmationModal.tsx', content);
console.log("Fixed Voice Modal Escapes");
