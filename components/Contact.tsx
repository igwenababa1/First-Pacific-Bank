
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FAQS } from './constants';
import { PhoneIcon, EnvelopeIcon, ChatBubbleLeftRightIcon, MapPinIcon, ChevronDownIcon, SparklesIcon } from './Icons';
import { BANK_IDENTITY } from '../config/bankIdentity';

interface ContactProps {
    onContactSupport: () => void;
}

const ContactCard: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode; action?: React.ReactNode }> = ({ icon, title, children, action }) => (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6">
        <div className="flex items-center space-x-3.5 mb-4">
            <div className="flex-shrink-0 w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-[#0B1F3A] dark:text-slate-100">
                {icon}
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
        </div>
        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2">
            {children}
        </div>
        {action && <div className="mt-4">{action}</div>}
    </div>
);

const FaqItem: React.FC<{ faq: { question: string, answer: string } }> = ({ faq }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-300 last:border-b-0">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex justify-between items-center text-left py-4">
                <span className="font-semibold text-[#1E293B]">{faq.question}</span>
                <ChevronDownIcon className={`w-5 h-5 text-zinc-950 dark:text-white transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="pb-4 text-sm text-zinc-950 dark:text-white animate-fade-in-down">
                    {faq.answer}
                </div>
            )}
            <style>{`
                @keyframes fade-in-down {
                    0% { opacity: 0; transform: translateY(-10px); }
                    100% { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-down { animation: fade-in-down 0.3s ease-out forwards; }
            `}</style>
        </div>
    );
};

export const Contact: React.FC<ContactProps> = ({ onContactSupport }) => {
    return (
        <div className="space-y-12 max-w-5xl mx-auto">
            <div className="text-center">
                <h2 className="text-4xl font-extrabold text-[#1E293B] dark:text-white">Get in Touch</h2>
                <p className="text-lg text-slate-600 dark:text-slate-300 mt-2 max-w-2xl mx-auto">We're available 24/7 to help you with any questions or concerns. Choose the method that works best for you.</p>
            </div>

            {/* Quick Link to AI Support */}
            <div data-keep-dark="true" className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-8 text-white shadow-lg flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center space-x-4">
                    <SparklesIcon className="w-10 h-10 flex-shrink-0 text-white" />
                    <div>
                        <h3 className="text-2xl font-bold text-white">Need a Quick Answer?</h3>
                        <p className="text-emerald-50/90">Our AI Assistant can answer most questions instantly.</p>
                    </div>
                </div>
                <Link to="/support" className="bg-white text-emerald-700 font-bold py-3 px-6 rounded-lg shadow-md hover:bg-slate-100 transition-colors flex-shrink-0">
                    Ask AI Assistant
                </Link>
            </div>

            {/* Contact Methods Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <ContactCard icon={<PhoneIcon className="w-5 h-5" />} title="Client Support">
                    <p><strong>Treasury &amp; Account Services:</strong><br/><a href={`mailto:${BANK_IDENTITY.email}`} className="text-[#0B1F3A] dark:text-blue-400 font-medium hover:underline">{BANK_IDENTITY.email}</a></p>
                    <p><strong>24/7 Direct Line:</strong><br/><a href={`tel:${BANK_IDENTITY.phone.replace(/[^+\d]/g, '')}`} className="text-[#0B1F3A] dark:text-blue-400 font-medium hover:underline">{BANK_IDENTITY.phone}</a></p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Priority response within one business day.</p>
                </ContactCard>
                <ContactCard icon={<EnvelopeIcon className="w-5 h-5" />} title="Private Client Desk">
                    <div className="flex items-center space-x-3 mb-3">
                        <div className="w-11 h-11 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center font-serif font-bold text-sm shrink-0">
                            {BANK_IDENTITY.signatories.privateBanking.name.split(' ').map(p => p[0]).slice(0, 2).join('')}
                        </div>
                        <div>
                            <p className="font-semibold text-slate-900 dark:text-white leading-tight">{BANK_IDENTITY.signatories.privateBanking.name}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{BANK_IDENTITY.signatories.privateBanking.title}</p>
                        </div>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">{BANK_IDENTITY.signatories.privateBanking.division} — dedicated relationship coverage and institutional onboarding.</p>
                    <a href={`mailto:${BANK_IDENTITY.email}?subject=Private%20Client%20Inquiry`} className="w-full py-2.5 text-xs font-semibold text-[#0B1F3A] dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex justify-center items-center gap-2">
                        <EnvelopeIcon className="w-4 h-4" />
                        Contact Relationship Desk
                    </a>
                </ContactCard>
                <ContactCard icon={<ChatBubbleLeftRightIcon className="w-5 h-5" />} title="Live Support" action={
                    <button onClick={onContactSupport} className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#16325C] rounded-xl transition-colors cursor-pointer">
                        Start Live Chat
                    </button>
                }>
                    <p className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">Specialists Available</span>
                    </p>
                    <p>Connect directly with a client services specialist for real-time account assistance.</p>
                </ContactCard>
            </div>

            {/* FAQ Section */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
                <div className="p-6 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Frequently Asked Questions</h3>
                </div>
                <div className="px-6">
                    {FAQS.map((faq, i) => <FaqItem key={i} faq={faq} />)}
                </div>
            </div>

             {/* Headquarters Location */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
                 <div className="md:col-span-1">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center"><MapPinIcon className="w-5 h-5 mr-2 text-[#0B1F3A] dark:text-blue-400" /> Headquarters</h3>
                    <address className="not-italic text-sm text-slate-600 dark:text-slate-300 space-y-1">
                        <p className="font-semibold text-slate-900 dark:text-white">{BANK_IDENTITY.legalName}</p>
                        <p>{BANK_IDENTITY.headquarters}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">{BANK_IDENTITY.charterNumber} · {BANK_IDENTITY.fdicCertificate}</p>
                        <p className="pt-2"><a href={`mailto:${BANK_IDENTITY.email}`} className="text-[#0B1F3A] dark:text-blue-400 hover:underline">{BANK_IDENTITY.email}</a></p>
                        <p><a href={`tel:${BANK_IDENTITY.phone.replace(/[^+\d]/g, '')}`} className="text-[#0B1F3A] dark:text-blue-400 hover:underline">{BANK_IDENTITY.phone}</a></p>
                    </address>
                 </div>
                 <div className="md:col-span-2 h-64 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                     <div className="w-full h-full bg-cover bg-center" style={{ backgroundImage: "url('/assets/banners/skyline_banner.jpg')" }}></div>
                 </div>
            </div>

        </div>
    );
};
