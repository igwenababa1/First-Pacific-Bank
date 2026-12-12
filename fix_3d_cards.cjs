const fs = require('fs');
let content = fs.readFileSync('./components/AdvancedFirstPage.tsx', 'utf8');

// Insert a TiltCard component after imports
const tiltComponent = `
const TiltCard = ({ children, className }: { children: React.ReactNode, className?: string }) => {
    return (
        <motion.div
            whileHover={{ scale: 1.02, rotateX: 2, rotateY: -2, z: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className={className}
        >
            {children}
        </motion.div>
    );
};
`;

content = content.replace(/interface AdvancedFirstPageProps/, tiltComponent + '\ninterface AdvancedFirstPageProps');

content = content.replace(/<div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 w-full max-w-5xl mt-16 pt-12 border-t border-white\/15">([\s\S]*?)<\/div>\s*<\/section>/, (match) => {
    return match
        .replace(/<div className="p-5 sm:p-6 rounded-2xl/g, '<TiltCard className="p-5 sm:p-6 rounded-2xl')
        .replace(/<\/div>\n                    <div className="p-5 sm:p-6/g, '<\/TiltCard>\n                    <TiltCard className="p-5 sm:p-6')
        .replace(/this quarter<\/span>\n                        <\/div>\n                    <\/div>/, 'this quarter</span>\n                        </div>\n                    </TiltCard>');
});

// Update the 3 pillar Enterprise Compliance Grid
content = content.replace(/<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">([\s\S]*?)<\/div>\n\s*\{\/\* Long-Form/, (match) => {
    return match.replace(/<div className="p-8 rounded-\[2rem\]/g, '<TiltCard className="p-8 rounded-[2rem]')
                .replace(/<\/div>\n                    <div className="p-8/g, '</TiltCard>\n                    <TiltCard className="p-8')
                .replace(/jurisdictions\.\n                        <\/p>\n                    <\/div>\n                <\/div>/, 'jurisdictions.\n                        </p>\n                    </TiltCard>\n                </div>');
});

fs.writeFileSync('./components/AdvancedFirstPage.tsx', content);
