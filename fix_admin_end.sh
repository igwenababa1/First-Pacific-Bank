head -n 8143 components/AdminDashboard.tsx > temp.tsx
cat << 'ENDFIX' >> temp.tsx
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
    };

    const renderContent = () => {
        switch (activeTab) {
            case 'overview': return renderOverview();
            case 'users': return renderUsers();
            case 'transactions': return renderTransactions();
            case 'interventions': return renderInterventions();
            case 'clearance': return <AdminWebhookReconciliation />;
            case 'compliance-audit': return <ComplianceAuditView />;
            case 'system': return <BankSystemInfrastructurePanel />;
            case 'currencies': return <GlobalCurrencyLiquidityControlPanel />;
            case 'geo-compliance': return <GeoComplianceHeatmap />;
            case 'audit': return <AdminEventLoggerHUD />;
            default: return renderOverview();
        }
    };

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-slate-50 dark:bg-slate-900 text-zinc-950 dark:text-white">
            <header className="shrink-0 h-16 border-b border-black/5 dark:border-white/5 flex items-center justify-between px-6 bg-white dark:bg-slate-950">
                <h1 className="text-xl font-black uppercase tracking-widest text-primary">Admin Control Center</h1>
                <button onClick={onExit} className="px-4 py-2 bg-red-500/10 text-red-500 rounded-lg text-xs font-bold uppercase hover:bg-red-500/20">Exit Admin</button>
            </header>
            <div className="flex flex-1 overflow-hidden">
                <aside className="w-64 border-r border-black/5 dark:border-white/5 overflow-y-auto p-4 bg-slate-50 dark:bg-slate-900/50 flex flex-col gap-1">
                    {['overview', 'users', 'transactions', 'interventions', 'clearance', 'compliance-audit', 'system', 'currencies', 'geo-compliance', 'audit'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab as any)}
                            className={`text-left px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${activeTab === tab ? 'bg-primary text-white shadow-md shadow-primary/20' : 'hover:bg-black/5 dark:hover:bg-white/5'}`}
                        >
                            {tab.replace('-', ' ')}
                        </button>
                    ))}
                </aside>
                <main className="flex-1 overflow-y-auto p-6 md:p-10 relative">
                    {renderContent()}
                </main>
            </div>
        </div>
    );
};
ENDFIX
mv temp.tsx components/AdminDashboard.tsx
npx tsc --noEmit
