
import React from 'react';
import { LEADERSHIP_TEAM } from './constants';
import { ShieldCheckIcon, SparklesIcon, GlobeAmericasIcon, UserGroupIcon, TrophyIcon, StarIcon, PremiumReservedBankLogo } from './Icons';

const ValueCard: React.FC<{ icon: React.ReactNode; title: string; description: string }> = ({ icon, title, description }) => (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-white/10 text-center shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-center w-14 h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl mb-4 mx-auto border border-slate-200/60 dark:border-white/5">
            {icon}
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{description}</p>
    </div>
);

const AwardCard: React.FC<{ icon: React.ReactNode; title: string; issuer: string; }> = ({ icon, title, issuer }) => (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-white/10 text-center shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-center w-14 h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl mb-4 mx-auto border border-slate-200/60 dark:border-white/5">
            {icon}
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">{issuer}</p>
    </div>
);


export const About: React.FC = () => {
    return (
        <div className="space-y-12">
            {/* Hero Section */}
            <div className="relative rounded-3xl p-8 md:p-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-center overflow-hidden shadow-sm">
                <div 
                    className="absolute inset-0 z-0 bg-cover bg-center opacity-15" 
                    style={{ backgroundImage: "url('https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=2940&auto=format&fit=crop')" }}
                ></div>
                <div className="relative z-10">
                    <PremiumReservedBankLogo className="w-16 h-16 mx-auto" />
                    <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight mt-4">Our Mission</h1>
                    <p className="mt-4 text-base md:text-lg text-slate-600 dark:text-slate-300 max-w-3xl mx-auto leading-relaxed">
                        To build the world's most customer-centric financial platform, empowering individuals and businesses to move money securely, instantly, and without borders.
                    </p>
                </div>
            </div>

            {/* Our Values */}
            <div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white text-center mb-8 tracking-tight">The Values That Drive Us</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <ValueCard icon={<ShieldCheckIcon className="w-7 h-7 text-primary" />} title="Uncompromising Security" description="Your trust is our foundation. We employ multi-layered security protocols to protect every transaction." />
                    <ValueCard icon={<SparklesIcon className="w-7 h-7 text-primary" />} title="Relentless Innovation" description="We are constantly pushing the boundaries of technology to create a faster, smarter, and more intuitive banking experience." />
                    <ValueCard icon={<GlobeAmericasIcon className="w-7 h-7 text-primary" />} title="Global Accessibility" description="Finance should be borderless. Our platform is designed for a global audience, connecting economies and people." />
                    <ValueCard icon={<UserGroupIcon className="w-7 h-7 text-primary" />} title="Customer-Centricity" description="Every feature we build, every decision we make, starts and ends with you, our customer." />
                </div>
            </div>

            {/* Leadership */}
            <div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white text-center mb-8 tracking-tight">Meet Our Leadership</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {LEADERSHIP_TEAM.map(member => (
                        <div key={member.name} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl p-6 text-center shadow-sm">
                            <img src={member.imageUrl} alt={member.name} className="w-20 h-20 rounded-full mx-auto mb-4 shadow-md object-cover border border-slate-200 dark:border-white/10" />
                            <h4 className="font-bold text-base text-slate-900 dark:text-white">{member.name}</h4>
                            <p className="text-xs font-semibold text-primary mt-0.5">{member.title}</p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{member.bio}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Global Presence */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-white/10 p-6 md:p-8 shadow-sm">
                 <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white text-center mb-8 tracking-tight">Our Global Presence</h2>
                 <div className="relative h-64 md:h-80 w-full rounded-2xl overflow-hidden shadow-inner bg-slate-950 border border-slate-200 dark:border-white/10">
                    <div 
                        className="w-full h-full bg-cover bg-center opacity-60 grayscale brightness-50"
                        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop')" }}
                    ></div>
                    {/* Office dots */}
                    <div className="absolute w-4 h-4 bg-primary border-2 border-white rounded-full animate-pulse z-10 shadow-[0_0_10px_#0EA5E9]" style={{ top: '32%', left: '26%' }} title="New York (HQ)"></div>
                    <div className="absolute w-3 h-3 bg-primary border-2 border-white rounded-full animate-pulse z-10 shadow-[0_0_10px_#0EA5E9]" style={{ top: '26%', left: '48%' }} title="London"></div>
                    <div className="absolute w-3 h-3 bg-primary border-2 border-white rounded-full animate-pulse z-10 shadow-[0_0_10px_#0EA5E9]" style={{ top: '55%', left: '76%' }} title="Singapore"></div>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 text-center text-sm">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-white/5"><h5 className="font-bold text-slate-900 dark:text-white">New York (HQ)</h5><p className="text-xs text-slate-600 dark:text-slate-400 mt-1">45 Rockefeller Plaza</p></div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-white/5"><h5 className="font-bold text-slate-900 dark:text-white">London</h5><p className="text-xs text-slate-600 dark:text-slate-400 mt-1">789 Canary Wharf</p></div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-white/5"><h5 className="font-bold text-slate-900 dark:text-white">Singapore</h5><p className="text-xs text-slate-600 dark:text-slate-400 mt-1">456 Marina Bay</p></div>
                 </div>
            </div>

             {/* Awards */}
            <div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white text-center mb-8 tracking-tight">Awards & Recognition</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <AwardCard icon={<TrophyIcon className="w-7 h-7 text-amber-500" />} title="Best Digital Bank 2024" issuer="Global Finance Magazine" />
                    <AwardCard icon={<StarIcon className="w-7 h-7 text-emerald-500" />} title="100% Trusted Treasury Partner" issuer="Fintech Innovators Forum" />
                    <AwardCard icon={<ShieldCheckIcon className="w-7 h-7 text-sky-500" />} title="Most Secure Banking App" issuer="Cybersecurity Excellence Awards" />
                </div>
            </div>

        </div>
    );
};
