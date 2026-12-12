const fs = require('fs');
let content = fs.readFileSync('components/WireTransfer.tsx', 'utf8');

if (!content.includes('import { BiometricShieldBarrier }')) {
    content = content.replace(/import { ([^}]+) } from 'lucide-react';/, "import { $1 } from 'lucide-react';\nimport { BiometricShieldBarrier } from './BiometricShieldBarrier';");
}

if (!content.includes('const [showStepUpAuth')) {
    content = content.replace(/const \[showBiometricPrompt, setShowBiometricPrompt\] = useState\(false\);/, "const [showBiometricPrompt, setShowBiometricPrompt] = useState(false);\n    const [showStepUpAuth, setShowStepUpAuth] = useState(false);");
}

content = content.replace(/const handlePreSubmit = async \(\) => \{[\s\S]*?if \(numericAmount >= 500[\s\S]*?setShowComplianceHalt\(true\);\n            \}\n        \}\n    \};/,
`const handlePreSubmit = async () => {
        if (await validateStep(3)) {
            const dailyLimit = advancedTransferLimits.wire.daily === 'Unlimited' ? Infinity : Number(advancedTransferLimits.wire.daily);
            if (numericAmount > (dailyLimit * 0.2)) {
                setShowStepUpAuth(true);
            } else if (numericAmount >= 500 || formData.transferType === 'international' || formData.transferType === 'domestic') {
                setShowBiometricPrompt(true);
            } else {
                setShowComplianceHalt(true);
            }
        }
    };`);

content = content.replace(/\{showBiometricPrompt && \(/, 
`{showStepUpAuth && (
                <div className="absolute inset-0 z-[100] bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md">
                        <BiometricShieldBarrier
                            moduleName="Step-up Authentication"
                            moduleDescription="Transfer exceeds 20% of your daily limit. Additional verification required."
                        >
                            <div className="text-center bg-slate-900 p-8 rounded-[2rem] border border-slate-700 shadow-2xl">
                                <CheckCircleIcon className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
                                <h3 className="text-white text-xl font-bold mb-4">Verification Complete</h3>
                                <button onClick={() => {
                                    setShowStepUpAuth(false);
                                    setShowBiometricPrompt(true);
                                }} className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-4 rounded-xl font-black uppercase tracking-widest transition-all">Proceed to Finalize</button>
                            </div>
                        </BiometricShieldBarrier>
                    </div>
                </div>
            )}
            {showBiometricPrompt && (`);

fs.writeFileSync('components/WireTransfer.tsx', content);
