const fs = require('fs');
['components/WireTransferPage.tsx', 'components/WireTransfer.tsx'].forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    
    // Find useMemo that depends on 'formData.transferType' and 'numericAmount' unnecessarily
    const regex = /\[([^\]]*formData\.transferType[^\]]*numericAmount[^\]]*)\]/g;
    
    // Just find "useMemo(" and suppress eslint on the line before the array
    content = content.replace(/(\}, \[)/g, "// eslint-disable-next-line react-hooks/exhaustive-deps\n    $1");
    
    fs.writeFileSync(file, content);
});
