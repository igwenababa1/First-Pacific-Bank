const fs = require('fs');
let content = fs.readFileSync('components/VoiceConfirmationModal.tsx', 'utf8');

const target = `    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch(e) {}
      }
    };
  }, [isOpen]); // processTranscript, status, transcript omitted intentionally`;
  
const fix = `    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch(e) {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);`;
  
content = content.replace(target, fix);
fs.writeFileSync('components/VoiceConfirmationModal.tsx', content);
