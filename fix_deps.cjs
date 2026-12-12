const fs = require('fs');
let content = fs.readFileSync('components/VoiceConfirmationModal.tsx', 'utf8');

const targetEffect = `    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [isOpen]);`;
  
const newEffect = `    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch(e) {}
      }
    };
  }, [isOpen]); // processTranscript, status, transcript omitted intentionally`;

content = content.replace(targetEffect, newEffect);
fs.writeFileSync('components/VoiceConfirmationModal.tsx', content);
