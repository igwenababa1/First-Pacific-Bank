const fs = require('fs');
let code = fs.readFileSync('components/TradeStatusHistory.tsx', 'utf8');

const startPattern = `    if (addNotification) {
      addNotification(
        NotificationType.CRYPTO,
        \`Crypto Order Received: \${newOrder.side} \${newOrder.symbol}\`,
        \`Step 1/4 initialized. Order ID: \${newOrder.id} for $\${usdAmount.toLocaleString()}.\`
      );
    }`;

const endPattern = `    }, 5600);
  };`;

const startIndex = code.indexOf(startPattern);
const endIndex = code.indexOf(endPattern, startIndex) + endPattern.length;

if (startIndex > -1 && endIndex > -1) {
  const replacement = startPattern + '\n\n    setTimeout(() => setIsSimulatingLive(false), 5600);\n  };';
  code = code.substring(0, startIndex) + replacement + code.substring(endIndex);
  fs.writeFileSync('components/TradeStatusHistory.tsx', code);
  console.log("Patch applied.");
} else {
  console.log("Could not find patterns.");
}
