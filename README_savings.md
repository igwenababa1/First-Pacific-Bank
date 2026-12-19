# Savings Goal Sweep feature

- Updated `SavingsGoalTracker.tsx` to include an `autoDepositPercentage` configuration.
- Added auto-sweep logic that observes state changes in the `accounts` array. When a checking account increases in balance (an incoming deposit), the background logic calculates the percentage to sweep based on active goals, credits the targeted savings accounts via the database, and subtracts the exact swept amount from the checking account to ensure ledger parity.
- The UI now reflects the active sweep configuration with a visual indicator inside the Savings Goal details panel.
