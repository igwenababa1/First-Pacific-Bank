sed -i 's/onUpdateTransaction={() => {}}/onUpdateTransaction={async () => {}}/g' components/AdminDashboard.tsx
sed -i 's/onSaveSystemOptions={() => {}}/onSaveSystemOptions={async () => {}}/g' components/AdminDashboard.tsx
npx tsc --noEmit
