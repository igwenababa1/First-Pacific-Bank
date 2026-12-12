const fs = require('fs');
let content = fs.readFileSync('components/Welcome.tsx', 'utf8');

content = content.replace(/\\\'hidden lg:flex lg:opacity-100\\\'/g, "'hidden lg:flex lg:opacity-100'");
content = content.replace(/\\\'flex\\\'/g, "'flex'");

fs.writeFileSync('components/Welcome.tsx', content);
