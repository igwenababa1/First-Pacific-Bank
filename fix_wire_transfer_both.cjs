const fs = require('fs');

function injectVoice(file) {
    let content = fs.readFileSync(file, 'utf8');

    // Add import
    const importTarget = `import { BiometricAuthorizationModal } from './BiometricAuthorizationModal';`;
    if (content.includes(importTarget) && !content.includes('VoiceConfirmationModal')) {
        content = content.replace(importTarget, importTarget + `\nimport { VoiceConfirmationModal } from './VoiceConfirmationModal';`);
    }

    // Add state
    const stateTarget = `const [showBiometricPrompt, setShowBiometricPrompt] = useState(false);`;
    if (content.includes(stateTarget) && !content.includes('showVoiceConfirmation')) {
        content = content.replace(stateTarget, stateTarget + `\n    const [showVoiceConfirmation, setShowVoiceConfirmation] = useState(false);`);
    }

    // Biometric Prompt onSuccess:
    const biometricSuccessTarget = `onApproved={() => {
                        setShowBiometricPrompt(false);
                        executeTransaction();
                    }}`;
    const newBiometricSuccess = `onApproved={() => {
                        setShowBiometricPrompt(false);
                        if (numericAmount >= 10000) {
                            setTimeout(() => setShowVoiceConfirmation(true), 500);
                        } else {
                            executeTransaction();
                        }
                    }}`;
    if (content.includes(biometricSuccessTarget)) {
        content = content.replace(biometricSuccessTarget, newBiometricSuccess);
    }
    
    // Also inject JSX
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
    }

    fs.writeFileSync(file, content);
    console.log('Fixed ' + file);
}

injectVoice('components/WireTransfer.tsx');
