const fs = require('fs');

let content = fs.readFileSync('components/WireTransferPage.tsx', 'utf8');

// Add import
const importTarget = `import { BiometricAuthorizationModal } from './BiometricAuthorizationModal';`;
if (content.includes(importTarget)) {
    content = content.replace(importTarget, importTarget + `\nimport { VoiceConfirmationModal } from './VoiceConfirmationModal';`);
}

// Add state
const stateTarget = `const [showBiometricPrompt, setShowBiometricPrompt] = useState(false);`;
if (content.includes(stateTarget)) {
    content = content.replace(stateTarget, stateTarget + `\n    const [showVoiceConfirmation, setShowVoiceConfirmation] = useState(false);`);
}

// Modify executeTransaction logic (specifically handlePreSubmit and biometric onApproved)
// 1. handlePreSubmit: if numericAmount >= 10000 -> biometrics -> then voice -> then execute
// Currently handlePreSubmit does:
// if (numericAmount >= 500 ...) setShowBiometricPrompt(true) else setShowComplianceHalt(true)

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

// Add Voice Confirmation Modal below Biometric Modal
const modalTarget = `                />
            )}
            
            {showComplianceHalt && (`;
const voiceModalCode = `                />
            )}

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

            {showComplianceHalt && (`;
            
if (content.includes(modalTarget)) {
    content = content.replace(modalTarget, voiceModalCode);
} else {
    // try a slightly different replacement
    const modalTarget2 = `                />
            )}
            {showComplianceHalt && (`;
    if (content.includes(modalTarget2)) {
         content = content.replace(modalTarget2, voiceModalCode.replace('            \n', ''));
    }
}

fs.writeFileSync('components/WireTransferPage.tsx', content);
console.log('Fixed WireTransferPage');
