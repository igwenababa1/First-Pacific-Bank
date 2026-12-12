const fs = require('fs');
let content = fs.readFileSync('components/WireTransferPage.tsx', 'utf8');

const regex = /(<BiometricAuthorizationModal[\s\S]*?\/>\s*\}\s*\))/;
const voiceModalCode = `
            {showVoiceConfirmation && (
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
            )}
`;

if (regex.test(content) && !content.includes('<VoiceConfirmationModal')) {
    content = content.replace(regex, `$1${voiceModalCode}`);
    fs.writeFileSync('components/WireTransferPage.tsx', content);
    console.log("Injected Voice Confirmation Modal JSX via Regex");
} else {
    console.log("Failed or already injected");
}
