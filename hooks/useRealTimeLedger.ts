import { useEffect, useState, useRef } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db, isQuotaExceededError } from "../services/firebase";
import { Transaction, TransactionStatus, UserProfile, Account, NotificationType } from "../types";

// Cooldown to avoid re-subscribing to Firestore immediately after hitting daily read quota
let ledgerQuotaCooldownUntil = 0;

export const useRealTimeLedger = (
  userProfile: UserProfile | null,
  accounts: Account[],
  addNotification: (type: NotificationType, title: string, message: string) => void
) => {
  const [isUpdatingLedger, setIsUpdatingLedger] = useState(false);
  const prevAwaitingIdsRef = useRef<string[]>([]);
  const isFirstRunRef = useRef(true);
  const accountsRef = useRef<Account[]>(accounts);
  const addNotificationRef = useRef(addNotification);

  useEffect(() => {
    accountsRef.current = accounts;
  }, [accounts]);

  useEffect(() => {
    addNotificationRef.current = addNotification;
  }, [addNotification]);

  const accountIdsKey = accounts.map(a => a.id).sort().join(",");

  useEffect(() => {
    if (!userProfile?.email || !accountIdsKey) return;

    const processAwaitingIds = (currentAwaitingIds: string[]) => {
      if (isFirstRunRef.current) {
        prevAwaitingIdsRef.current = currentAwaitingIds;
        isFirstRunRef.current = false;
        return;
      }

      const transitionedOut = prevAwaitingIdsRef.current.filter(
        id => !currentAwaitingIds.includes(id)
      );

      if (transitionedOut.length > 0) {
        setIsUpdatingLedger(true);

        addNotificationRef.current(
          NotificationType.TRANSACTION,
          "Clearinghouse Update In Progress",
          "Your transaction is clearing verification. The clearinghouse is currently updating the Global Ledger in real-time."
        );

        window.dispatchEvent(new CustomEvent("REALTIME_LEDGER_UPDATE", {
          detail: { transitionedIds: transitionedOut }
        }));

        setTimeout(() => {
          setIsUpdatingLedger(false);
        }, 4000);
      }

      prevAwaitingIdsRef.current = currentAwaitingIds;
    };

    // Local ledger fallback listener so real-time transitions still work when Firestore quota is exhausted
    const handleLocalTransactionsUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<Transaction[]>;
      const txs = customEvent.detail;
      if (!Array.isArray(txs)) return;
      const userAccountIds = accountsRef.current.map(a => a.id);
      const currentAwaitingIds = txs
        .filter(tx => tx && tx.id && tx.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION && userAccountIds.includes(tx.accountId))
        .map(tx => tx.id);
      processAwaitingIds(currentAwaitingIds);
    };

    window.addEventListener("db_transactions_updated", handleLocalTransactionsUpdated);

    if (Date.now() < ledgerQuotaCooldownUntil) {
      return () => {
        window.removeEventListener("db_transactions_updated", handleLocalTransactionsUpdated);
      };
    }

    const q = query(
      collection(db, "transactions"),
      where("status", "==", TransactionStatus.AWAITING_PAYMENT_VERIFICATION)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const userAccountIds = accountsRef.current.map(a => a.id);
      const currentAwaitingIds: string[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data && data.id && userAccountIds.includes(data.accountId)) {
          currentAwaitingIds.push(data.id);
        }
      });

      processAwaitingIds(currentAwaitingIds);
    }, (error) => {
      if (isQuotaExceededError(error)) {
        ledgerQuotaCooldownUntil = Date.now() + 10 * 60 * 1000; // 10-minute cooldown
        console.warn("[useRealTimeLedger] Firestore read quota reached; using local ledger event stream fallback.");
        return;
      }
      const errInfo = {
        error: error.message,
        operationType: "list",
        path: "transactions",
        authInfo: {
          email: userProfile?.email
        }
      };
      console.warn("Firestore Error in useRealTimeLedger: ", JSON.stringify(errInfo));
    });

    return () => {
      unsubscribe();
      window.removeEventListener("db_transactions_updated", handleLocalTransactionsUpdated);
    };
  }, [userProfile?.email, accountIdsKey]);

  return { isUpdatingLedger };
};
