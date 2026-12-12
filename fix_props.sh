sed -i 's/<AdminWebhookReconciliation \/>/<AdminWebhookReconciliation webhookLogs={[]} allTransactions={[]} onUpdateTransaction={() => {}} \/>/g' components/AdminDashboard.tsx
sed -i 's/<GlobalCurrencyLiquidityControlPanel \/>/<GlobalCurrencyLiquidityControlPanel systemOptions={{}} onSaveSystemOptions={() => {}} addToast={() => {}} \/>/g' components/AdminDashboard.tsx
npx tsc --noEmit
