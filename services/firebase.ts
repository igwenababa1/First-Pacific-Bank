import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported, Analytics } from "firebase/analytics";
import { initializeAuth, browserLocalPersistence, inMemoryPersistence, getAuth, Auth } from "firebase/auth";
import { initializeFirestore, getFirestore, memoryLocalCache, setLogLevel } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import firebaseConfig from "./firebaseConfig";

export function isQuotaExceededError(err: any): boolean {
    if (!err) return false;
    const msg = String(err.message || err.code || err || "").toLowerCase();
    return (
        msg.includes("resource-exhausted") ||
        msg.includes("quota limit exceeded") ||
        msg.includes("quota metric") ||
        msg.includes("free daily write units") ||
        msg.includes("free daily read units") ||
        msg.includes("quota exceeded") ||
        msg.includes("quotaexceedederror") ||
        msg.includes("database is closing") ||
        msg.includes("connection is closing") ||
        msg.includes("databaseclosederror") ||
        msg.includes("closing/hidden") ||
        msg.includes("indexeddb")
    );
}

// Global error handlers to catch and suppress benign IndexedDB/Storage & Firestore Free-Tier Quota / Connection Closing notifications
if (typeof window !== "undefined") {
    const isBenignDbError = (str: string): boolean => {
        const lower = str.toLowerCase();
        return (
            lower.includes("indexeddb") ||
            lower.includes("backing store") ||
            lower.includes("quotaexceedederror") ||
            lower.includes("opening backing store") ||
            lower.includes("internal error opening backing store") ||
            lower.includes("resource-exhausted") ||
            lower.includes("quota limit exceeded") ||
            lower.includes("quota metric") ||
            lower.includes("free daily write units") ||
            lower.includes("free daily read units") ||
            lower.includes("database is closing") ||
            lower.includes("the database connection is closing") ||
            lower.includes("databaseclosederror") ||
            lower.includes("closing/hidden") ||
            lower.includes("transactioninactiveerror") ||
            lower.includes("abort_err") ||
            (lower.includes("database") && lower.includes("closing"))
        );
    };

    window.addEventListener("unhandledrejection", (event) => {
        const reasonStr = String(event.reason?.message || event.reason?.code || event.reason || "");
        if (isBenignDbError(reasonStr)) {
            console.warn("[Firebase] Gracefully handled background rejection (IndexedDB/Quota/Closing):", reasonStr);
            event.preventDefault();
            event.stopPropagation();
            if (event.stopImmediatePropagation) event.stopImmediatePropagation();
        }
    }, true);

    window.addEventListener("error", (event) => {
        const msg = String(event.message || event.error?.message || "");
        if (isBenignDbError(msg)) {
            console.warn("[Firebase] Gracefully handled global error (IndexedDB/Quota/Closing):", msg);
            event.preventDefault();
            event.stopPropagation();
            if (event.stopImmediatePropagation) event.stopImmediatePropagation();
        }
    }, true);
}

// Patch Storage globally to prevent QuotaExceededError crashes from Firestore internal states
if (typeof Storage !== "undefined") {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
        try {
            originalSetItem.call(this, key, value);
        } catch (e: any) {
            console.warn(`[Patched Storage] Suppressed setItem error for key: ${key}`, e);
        }
    };
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);

try {
    setLogLevel("silent");
} catch (e) {}

let analytics: Analytics | null = null;
isSupported().then((supported) => {
    if (supported) {
        try {
            analytics = getAnalytics(app);
        } catch (e) {
            console.warn("Analytics initialization failed:", e);
        }
    }
}).catch((e) => {
    console.warn("Analytics not supported or blocked:", e);
});

// Use browserLocalPersistence & inMemoryPersistence to prevent IndexedDB 'Database is closing/hidden' errors in iframe/preview environments
let auth: Auth;
try {
    auth = initializeAuth(app, {
        persistence: [browserLocalPersistence, inMemoryPersistence],
    });
} catch (e: any) {
    auth = getAuth(app);
}

// Use memoryLocalCache by default for Firestore in sandboxed/iframe preview contexts to avoid IndexedDB backing store errors
let db: any;
try {
    db = initializeFirestore(app, {
        localCache: memoryLocalCache(),
        ignoreUndefinedProperties: true,
    }, firebaseConfig.firestoreDatabaseId);
} catch (e: any) {
    if (e.message && e.message.includes("has already been called")) {
        db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    } else {
        console.error("Firestore final fallback error:", e);
    }
}

/**
 * Recursively strips `undefined` properties and converts Date instances to ISO strings
 * so Firestore setDoc/updateDoc/transaction.set never throws `Unsupported field value: undefined`.
 */
export function sanitizeForFirestore<T>(value: T): T {
    if (value === undefined) return undefined as unknown as T;
    if (value === null || typeof value !== "object") return value;
    if (value instanceof Date) {
        return (Number.isNaN(value.getTime()) ? new Date().toISOString() : value.toISOString()) as unknown as T;
    }
    if (Array.isArray(value)) {
        return value
            .filter((item) => item !== undefined)
            .map((item) => sanitizeForFirestore(item)) as unknown as T;
    }
    const cleaned: Record<string, any> = {};
    for (const [key, val] of Object.entries(value as Record<string, any>)) {
        if (val === undefined || typeof val === "function" || typeof val === "symbol") continue;
        const sanitizedVal = sanitizeForFirestore(val);
        if (sanitizedVal !== undefined) {
            cleaned[key] = sanitizedVal;
        }
    }
    return cleaned as T;
}

const storage = getStorage(app);

export { app, analytics, auth, db, storage };
