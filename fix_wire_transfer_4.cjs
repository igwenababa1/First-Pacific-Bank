const fs = require('fs');
let content = fs.readFileSync('components/WireTransferPage.tsx', 'utf8');

const target = "            {showComplianceHalt && (";
const injection = `            {showVoiceConfirmation && (
                <VoiceConfirmationModal
                    isOpen={showVoiceConfirmation}
                    transferDetails={{
                        recipientName: formData.recipientName || 'External Beneficiary',
                        amount: numericAmount,
                        currency: displayCurrency
                    }}
                    onApproved={() => {
                        setShowVoiceConfirmation(false);
                        executeTransaction();
                    }}
                    onCancel={() => setShowVoiceConfirmation(false)}
                />
            )}\n\n`;

if (content.includes(target) && !content.includes('<VoiceConfirmationModal')) {
    content = content.replace(target, injection + target);
    fs.writeFileSync('components/WireTransferPage.tsx', content);
    console.log("Injected Voice Confirmation Modal");
}
