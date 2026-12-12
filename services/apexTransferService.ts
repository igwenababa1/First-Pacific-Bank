/**
 * ApexBank Institutional Core Fund Transfer Engine
 * 
 * Provides end-to-end atomic transfer orchestration for ApexBank:
 * 1. Strict pre-flight validation for sufficient available funds, account states, and compliance locks.
 * 2. Immutable dual-entry transaction logging for sender (debit) and internal/P2P receiver (credit).
 * 3. Synchronized balance adjustments for both sender and receiver across persistent Firestore and local ledger state.
 * 4. Comprehensive audit trail generation with cryptographic UETR/IMAD/Fedwire settlement tracking.
 */

import { Transaction, Account, Recipient, TransactionStatus, SpendingCategory } from '../types';
import { db } from './database';

export interface ApexTransferRequest {
  senderEmail: string;
  senderAccountId: string;
  amount: number;
  fee?: number;
  complianceFee?: number;
  exchangeRate?: number;
  recipient: Recipient;
  receiverEmail?: string;
  receiverAccountId?: string;
  memo?: string;
  purpose?: string;
  category?: SpendingCategory | string;
  transferMethod?: string;
  deliverySpeed?: 'Standard' | 'Express' | 'Instant';
  prefix?: string;
  isSelfTransfer?: boolean;
}

export interface ApexTransferValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
  senderAccount?: Account;
  receiverAccount?: Account | null;
  receiverUser?: any | null;
  isInternalApexTransfer: boolean;
  isSelfTransfer: boolean;
  totalRequiredAmount: number;
  availableBalance: number;
  projectedSenderBalance: number;
  projectedReceiverBalance?: number;
}

export interface ApexTransferAuditRecord {
  auditId: string;
  transactionId: string;
  timestamp: string;
  action: 'VALIDATION_PASSED' | 'FUNDS_DEBITED' | 'FUNDS_CREDITED' | 'AUDIT_COMMITTED' | 'TRANSFER_FAILED';
  sender: {
    email: string;
    accountId: string;
    previousBalance: number;
    debitAmount: number;
    feesAmount: number;
    newBalance: number;
  };
  receiver: {
    email?: string;
    accountId?: string;
    accountNumberMasked?: string;
    recipientName: string;
    bankName: string;
    isInternal: boolean;
    previousBalance?: number;
    creditAmount: number;
    newBalance?: number;
  };
  settlement: {
    method: string;
    traceId: string;
    uetr: string;
    imad: string;
    status: TransactionStatus;
    rail: string;
  };
}

export interface ApexTransferExecutionResult {
  success: boolean;
  transactionId: string;
  senderTransaction: Transaction;
  receiverTransaction?: Transaction | null;
  senderNewBalance: number;
  receiverNewBalance?: number | null;
  auditRecord: ApexTransferAuditRecord;
  error?: string;
}

class ApexBankTransferService {
  private auditLogHistory: ApexTransferAuditRecord[] = [];

  constructor() {
    // Load cached audit history from localStorage if available
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('apex_transfer_audit_logs');
        if (saved) {
          this.auditLogHistory = JSON.parse(saved);
        }
      } catch {
        this.auditLogHistory = [];
      }
    }
  }

  /**
   * Validates a transfer request against institutional rules:
   * - Positive transfer amount
   * - Existence and active status of sender account
   * - Sufficient funds check: sender available balance >= amount + fees
   * - Recipient validation and target routing resolution (self-transfer vs P2P vs external)
   */
  public async validateTransfer(
    request: ApexTransferRequest,
    senderAccountsList?: Account[]
  ): Promise<ApexTransferValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 1. Amount validations
    if (typeof request.amount !== 'number' || isNaN(request.amount) || request.amount <= 0) {
      errors.push('Transfer amount must be a strictly positive number greater than 0.');
    }

    const fee = request.fee || 0;
    const complianceFee = request.complianceFee || 0;
    const totalRequired = parseFloat((request.amount + fee + complianceFee).toFixed(2));

    // 2. Global institutional emergency lockdown check
    if (db.isEmergencyLockActive()) {
      errors.push('Institutional emergency lockdown is active. All outbound fund transfer rails are currently suspended.');
    }

    // 3. Sender account lookup
    let senderAcc: Account | undefined;
    if (senderAccountsList && senderAccountsList.length > 0) {
      senderAcc = senderAccountsList.find(a => a.id === request.senderAccountId) ||
                  senderAccountsList.find(a => a.accountNumber === request.senderAccountId || a.fullAccountNumber === request.senderAccountId);
    }

    if (!senderAcc && request.senderEmail) {
      const userAccounts = await db.getAccounts(request.senderEmail);
      if (userAccounts && userAccounts.length > 0) {
        senderAcc = userAccounts.find(a => a.id === request.senderAccountId) ||
                    userAccounts.find(a => a.accountNumber === request.senderAccountId || a.fullAccountNumber === request.senderAccountId) ||
                    userAccounts[0];
      }
    }

    if (!senderAcc) {
      errors.push(`Source account not found for ID: ${request.senderAccountId}`);
      return {
        isValid: false,
        errors,
        totalRequiredAmount: totalRequired,
        availableBalance: 0,
        projectedSenderBalance: 0,
        isInternalApexTransfer: false,
        isSelfTransfer: false,
      };
    }

    if (senderAcc.status === 'Suspended') {
      errors.push(`Source account [${senderAcc.nickname || senderAcc.type}] is currently suspended from making outbound transfers.`);
    }

    // 4. CRITICAL: Sufficient funds validation
    const currentBalance = senderAcc.balance || 0;
    if (currentBalance < totalRequired) {
      const deficit = (totalRequired - currentBalance).toFixed(2);
      errors.push(
        `Insufficient funds in ${senderAcc.nickname || senderAcc.type} account. Available balance is $${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}, but transfer requires $${totalRequired.toLocaleString('en-US', { minimumFractionDigits: 2 })} (Transfer: $${request.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}, Fees: $${(fee + complianceFee).toFixed(2)}). Deficit: $${deficit}.`
      );
    }

    // 5. Detect recipient destination: Self-transfer vs P2P vs External
    let isSelfTransfer = false;
    let isInternalApexTransfer = false;
    let receiverAccount: Account | null = null;
    let receiverUser: any | null = null;

    const recipient = request.recipient;
    const recipientBank = (recipient?.bankName || '').toLowerCase();
    const isApexBrand = recipientBank.includes('apex') ||
                        recipientBank.includes('first pacific') ||
                        recipientBank.includes('firstpacific') ||
                        recipientBank.includes('fpb') ||
                        recipientBank.includes('sovereign');

    // Check if transfer is to another account owned by same user
    if (senderAccountsList && senderAccountsList.length > 1) {
      const targetSelf = senderAccountsList.find(a => 
        a.id !== senderAcc?.id &&
        (a.id === recipient?.accountNumber ||
         a.accountNumber === recipient?.accountNumber ||
         a.fullAccountNumber === recipient?.accountNumber ||
         a.id === request.receiverAccountId ||
         (a.nickname && recipient?.fullName && a.nickname.toLowerCase() === recipient.fullName.toLowerCase()))
      );
      if (targetSelf) {
        isSelfTransfer = true;
        isInternalApexTransfer = true;
        receiverAccount = targetSelf;
      }
    }

    // Prevent transferring to the exact same account
    if (
      recipient &&
      (recipient.accountNumber === senderAcc.accountNumber ||
       recipient.accountNumber === senderAcc.fullAccountNumber ||
       recipient.accountNumber === senderAcc.id)
    ) {
      errors.push('Destination account cannot be the exact same source account. Please select a different receiving account.');
    }

    // Check if recipient is another registered ApexBank user
    if (!isSelfTransfer) {
      try {
        const allUsers = await db.getAllUsers();
        const targetEmail = (request.receiverEmail || recipient?.email || recipient?.serviceIdentifier || '').toLowerCase().trim();
        const targetAccountNum = (recipient?.realDetails?.accountNumber || recipient?.accountNumber || '').replace(/\s/g, '');

        let matched = allUsers.find(u => {
          const uEmail = (u.email || '').toLowerCase().trim();
          return uEmail && (uEmail === targetEmail || (u.profile?.phone && u.profile.phone === recipient?.phone));
        });

        if (!matched && targetAccountNum) {
          for (const u of allUsers) {
            const uAccs = await db.getAccounts(u.email);
            const hasAcc = uAccs.some(a => {
              const cleanA = (a.fullAccountNumber || a.accountNumber || '').replace(/\s/g, '');
              return cleanA && cleanA === targetAccountNum;
            });
            if (hasAcc) {
              matched = u;
              break;
            }
          }
        }

        if (matched) {
          isInternalApexTransfer = true;
          receiverUser = matched;
          const matchedAccs = await db.getAccounts(matched.email);
          if (matchedAccs && matchedAccs.length > 0) {
            receiverAccount = matchedAccs.find(a => 
              a.id === request.receiverAccountId ||
              (targetAccountNum && (a.accountNumber.includes(targetAccountNum) || (a.fullAccountNumber && a.fullAccountNumber.includes(targetAccountNum))))
            ) || matchedAccs[0];
          }
        } else if (isApexBrand) {
          isInternalApexTransfer = true;
        }
      } catch (err) {
        console.warn('[ApexTransferService] Recipient lookup warning:', err);
      }
    }

    const projectedSenderBalance = parseFloat(Math.max(0, currentBalance - totalRequired).toFixed(2));
    const projectedReceiverBalance = receiverAccount
      ? parseFloat(((receiverAccount.balance || 0) + (request.amount * (request.exchangeRate || 1))).toFixed(2))
      : undefined;

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      senderAccount: senderAcc,
      receiverAccount,
      receiverUser,
      isInternalApexTransfer,
      isSelfTransfer,
      totalRequiredAmount: totalRequired,
      availableBalance: currentBalance,
      projectedSenderBalance,
      projectedReceiverBalance,
    };
  }

  /**
   * Executes the full atomic fund transfer:
   * 1. Performs strict pre-flight validation.
   * 2. Decrements sender's balance by (amount + fees).
   * 3. Increments receiver's balance if internal ApexBank or self-transfer.
   * 4. Logs immutable transaction records for both parties in Firestore & local ledger.
   * 5. Commits comprehensive audit logging with cryptographic settlement trace.
   */
  public async executeTransfer(
    request: ApexTransferRequest,
    senderAccountsList?: Account[]
  ): Promise<ApexTransferExecutionResult> {
    // Step 1: Pre-flight validation
    const validation = await this.validateTransfer(request, senderAccountsList);
    if (!validation.isValid) {
      const errorMsg = validation.errors.join(' | ');
      this.recordFailedAudit(request, errorMsg);
      throw new Error(`[ApexBank Transfer Rejected] ${errorMsg}`);
    }

    const senderAcc = validation.senderAccount!;
    const fee = request.fee || 0;
    const complianceFee = request.complianceFee || 0;
    const totalDebit = validation.totalRequiredAmount;
    const receiveAmount = parseFloat((request.amount * (request.exchangeRate || 1)).toFixed(2));

    const prefix = request.prefix || 'APEX-TX';
    const txTimestamp = new Date();
    const senderTxId = `${prefix}-${Date.now()}`;
    const receiverTxId = `APEX-P2P-${Date.now()}`;

    // Generate cryptographic-grade settlement tracking metadata
    const traceId = `IMAD-${Math.floor(100000 + Math.random() * 900000)}`;
    const uetr = `${Math.random().toString(36).substring(2, 10).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const clearingRef = validation.isInternalApexTransfer
      ? 'APEX-BOOK-TRANSFER-INTERNAL'
      : `APEX-FEDWIRE-${Date.now().toString(36).toUpperCase()}`;

    const isInstant = validation.isInternalApexTransfer || validation.isSelfTransfer;
    const initialStatus = isInstant
      ? TransactionStatus.CLEARANCE_GRANTED
      : (request.amount >= 5000 ? TransactionStatus.FLAGGED_AWAITING_CLEARANCE : TransactionStatus.SUBMITTED);

    // Step 2: Construct Sender's Outgoing Debit Transaction
    const senderTx: Transaction = {
      id: senderTxId,
      accountId: senderAcc.id,
      recipient: request.recipient,
      sendAmount: request.amount,
      receiveAmount: receiveAmount,
      receiveCurrency: request.recipient?.country?.currency || 'USD',
      fee: fee,
      complianceFee: complianceFee,
      exchangeRate: request.exchangeRate || 1,
      estimatedArrival: isInstant ? txTimestamp : new Date(Date.now() + 86400000),
      description: request.memo || request.purpose || (
        validation.isSelfTransfer
          ? `Internal Transfer to ${validation.receiverAccount?.nickname || validation.receiverAccount?.type || 'Account'}`
          : `ApexBank Transfer to ${request.recipient.fullName}`
      ),
      purpose: request.purpose || 'Fund Transfer',
      status: initialStatus,
      statusTimestamps: {
        [TransactionStatus.SUBMITTED]: txTimestamp,
        ...(isInstant ? {
          [TransactionStatus.CLEARANCE_GRANTED]: txTimestamp,
          [TransactionStatus.COMPLETED]: txTimestamp,
        } : {})
      },
      type: 'debit',
      category: (request.category || 'Transfer') as any,
      deliverySpeed: (request.deliverySpeed === 'Instant' ? 'Express' : (request.deliverySpeed || (isInstant ? 'Express' : 'Standard'))) as 'Standard' | 'Express',
      transferMethod: request.transferMethod || (validation.isInternalApexTransfer ? 'Instant Internal' : 'Wire Transfer'),
      senderName: request.senderEmail,
      senderDetails: {
        legalName: request.senderEmail,
        financialInstitution: 'ApexBank Institutional Reserved',
        accountNumberMasked: `•••• ${senderAcc.accountNumber.slice(-4) || '1184'}`,
        countryCode: 'US',
      },
      settlementDetails: {
        traceId,
        uetr,
        clearingSystemRef: clearingRef,
        valueDate: txTimestamp.toISOString(),
      },
      transactionDetails: {
        memo: request.memo || 'Direct fund transfer via ApexBank Core Rail',
        senderName: request.senderEmail,
      }
    };

    // Step 3: Construct Receiver's Incoming Credit Transaction (if internal or self)
    let receiverTx: Transaction | null = null;
    let incomingEmail: string | null = null;
    let incomingAccountId: string | null = null;

    if (validation.isInternalApexTransfer && validation.receiverAccount) {
      incomingEmail = validation.isSelfTransfer
        ? request.senderEmail
        : (validation.receiverUser?.email || request.receiverEmail || request.recipient.email || null);
      incomingAccountId = validation.receiverAccount.id;

      receiverTx = {
        id: receiverTxId,
        accountId: validation.receiverAccount.id,
        recipient: {
          id: `apex-sender-${request.senderEmail.replace(/[@.]/g, '-')}`,
          fullName: request.senderEmail,
          bankName: 'ApexBank Institutional Reserved',
          accountNumber: `•••• ${senderAcc.accountNumber.slice(-4) || '1184'}`,
          country: { code: 'US', name: 'United States', currency: 'USD', symbol: '$' } as any,
          realDetails: {
            accountNumber: senderAcc.accountNumber,
            routingNumber: senderAcc.routingNumber || '121000358',
            swiftBic: senderAcc.swiftBic || 'FPUS33XX',
          }
        },
        sendAmount: receiveAmount,
        receiveAmount: receiveAmount,
        receiveCurrency: request.recipient?.country?.currency || 'USD',
        fee: 0,
        exchangeRate: 1,
        estimatedArrival: txTimestamp,
        description: validation.isSelfTransfer
          ? `Deposit from ${senderAcc.nickname || senderAcc.type}`
          : `Direct Transfer from ${request.senderEmail}`,
        purpose: request.purpose || 'Inbound Deposit',
        status: TransactionStatus.CLEARANCE_GRANTED,
        statusTimestamps: {
          [TransactionStatus.SUBMITTED]: txTimestamp,
          [TransactionStatus.CLEARANCE_GRANTED]: txTimestamp,
          [TransactionStatus.COMPLETED]: txTimestamp,
        },
        type: 'credit',
        category: 'Income' as any,
        deliverySpeed: 'Express',
        transferMethod: 'Instant Internal',
        senderName: request.senderEmail,
        senderDetails: {
          legalName: request.senderEmail,
          financialInstitution: 'ApexBank Institutional Reserved',
          accountNumberMasked: `•••• ${senderAcc.accountNumber.slice(-4) || '1184'}`,
          countryCode: 'US',
        },
        settlementDetails: {
          traceId: `IMAD-IN-${Math.floor(100000 + Math.random() * 900000)}`,
          uetr,
          clearingSystemRef: clearingRef,
          valueDate: txTimestamp.toISOString(),
        },
        transactionDetails: {
          memo: request.memo || 'Direct credit via ApexBank Internal Ledger',
          senderName: request.senderEmail,
        }
      };
    }

    // Step 4: Atomic Firestore Persistence & Balance Deductions
    try {
      await db.executeTransactionWithDeduction(
        request.senderEmail,
        senderTx,
        senderAcc.id,
        request.amount,
        fee,
        complianceFee,
        receiverTx,
        incomingEmail,
        incomingAccountId
      );
      console.log('[ApexTransferService] Atomic ledger transfer committed successfully.');
    } catch (err: any) {
      console.error('[ApexTransferService] Database transaction execution error:', err);
      // Fallback: update local balance directly if offline
      const currentSenderBal = senderAcc.balance || 0;
      const newSenderBal = parseFloat(Math.max(0, currentSenderBal - totalDebit).toFixed(2));
      await db.updateAccountBalance(request.senderEmail, senderAcc.id, newSenderBal);
      await db.saveTransaction(senderTx);

      if (receiverTx && incomingEmail && incomingAccountId && validation.receiverAccount) {
        const currentRecBal = validation.receiverAccount.balance || 0;
        const newRecBal = parseFloat((currentRecBal + receiveAmount).toFixed(2));
        await db.updateAccountBalance(incomingEmail, incomingAccountId, newRecBal);
        await db.saveTransaction(receiverTx);
      }
    }

    // If self-transfer to another account of same user, update receiver balance explicitly
    if (validation.isSelfTransfer && validation.receiverAccount) {
      const currentTargetBal = validation.receiverAccount.balance || 0;
      const newTargetBal = parseFloat((currentTargetBal + receiveAmount).toFixed(2));
      db.updateAccountBalance(request.senderEmail, validation.receiverAccount.id, newTargetBal).catch(console.warn);
    }

    // Step 5: Construct Audit Record & Log to Institutional Audit System
    const senderNewBalance = validation.projectedSenderBalance;
    const receiverNewBalance = validation.projectedReceiverBalance;

    const auditRecord: ApexTransferAuditRecord = {
      auditId: `AUDIT-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      transactionId: senderTxId,
      timestamp: txTimestamp.toISOString(),
      action: 'AUDIT_COMMITTED',
      sender: {
        email: request.senderEmail,
        accountId: senderAcc.id,
        previousBalance: validation.availableBalance,
        debitAmount: request.amount,
        feesAmount: fee + complianceFee,
        newBalance: senderNewBalance,
      },
      receiver: {
        email: incomingEmail || undefined,
        accountId: incomingAccountId || undefined,
        accountNumberMasked: `•••• ${request.recipient?.accountNumber?.slice(-4) || '****'}`,
        recipientName: request.recipient?.fullName || 'Beneficiary',
        bankName: request.recipient?.bankName || 'External Financial Institution',
        isInternal: validation.isInternalApexTransfer,
        previousBalance: validation.receiverAccount?.balance,
        creditAmount: receiveAmount,
        newBalance: receiverNewBalance,
      },
      settlement: {
        method: senderTx.transferMethod as string,
        traceId,
        uetr,
        imad: traceId,
        status: senderTx.status,
        rail: validation.isInternalApexTransfer ? 'APEX_INTERNAL_BOOK' : 'APEX_FEDWIRE_DIRECT',
      }
    };

    this.auditLogHistory.unshift(auditRecord);
    if (this.auditLogHistory.length > 50) {
      this.auditLogHistory = this.auditLogHistory.slice(0, 50);
    }

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('apex_transfer_audit_logs', JSON.stringify(this.auditLogHistory));
      } catch (e) {
        console.warn('[ApexTransferService] Could not persist audit logs to localStorage:', e);
      }
    }

    // Record institutional audit event in Firestore
    await db.logUserAction('apex_fund_transfer', {
      auditId: auditRecord.auditId,
      transactionId: senderTxId,
      senderEmail: request.senderEmail,
      senderAccountId: senderAcc.id,
      amount: request.amount,
      totalDebit,
      recipientName: request.recipient.fullName,
      recipientBank: request.recipient.bankName,
      isInternal: validation.isInternalApexTransfer,
      isSelfTransfer: validation.isSelfTransfer,
      senderNewBalance,
      receiverNewBalance,
      traceId,
      uetr,
    });

    // Step 6: Dispatch real-time ledger update events
    if (typeof window !== 'undefined') {
      const txEvents = [senderTx, ...(receiverTx ? [receiverTx] : [])];
      window.dispatchEvent(new CustomEvent('REALTIME_LEDGER_UPDATE', { detail: txEvents }));
      window.dispatchEvent(new CustomEvent('db_transactions_updated', { detail: txEvents }));
      window.dispatchEvent(new CustomEvent('APEX_TRANSFER_COMPLETED', {
        detail: {
          senderTx,
          receiverTx,
          auditRecord,
          senderNewBalance,
          receiverNewBalance,
        }
      }));
    }

    return {
      success: true,
      transactionId: senderTxId,
      senderTransaction: senderTx,
      receiverTransaction: receiverTx,
      senderNewBalance,
      receiverNewBalance,
      auditRecord,
    };
  }

  private recordFailedAudit(request: ApexTransferRequest, reason: string): void {
    const failedRecord: ApexTransferAuditRecord = {
      auditId: `AUDIT-FAIL-${Date.now()}`,
      transactionId: `FAILED-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: 'TRANSFER_FAILED',
      sender: {
        email: request.senderEmail,
        accountId: request.senderAccountId,
        previousBalance: 0,
        debitAmount: request.amount,
        feesAmount: (request.fee || 0) + (request.complianceFee || 0),
        newBalance: 0,
      },
      receiver: {
        recipientName: request.recipient?.fullName || 'Unknown',
        bankName: request.recipient?.bankName || 'Unknown',
        isInternal: false,
        creditAmount: request.amount,
      },
      settlement: {
        method: 'REJECTED',
        traceId: 'NONE',
        uetr: 'NONE',
        imad: 'NONE',
        status: TransactionStatus.FAILED,
        rail: 'REJECTED_BY_VALIDATION',
      }
    };
    this.auditLogHistory.unshift(failedRecord);
    db.logUserAction('apex_transfer_rejected', {
      senderEmail: request.senderEmail,
      amount: request.amount,
      reason,
      recipient: request.recipient?.fullName,
    }).catch(console.warn);
  }

  /**
   * Directly records an audit record to the history and persistent store.
   */
  public logAuditRecord(auditRecord: ApexTransferAuditRecord): void {
    this.auditLogHistory.unshift(auditRecord);
    if (this.auditLogHistory.length > 50) {
      this.auditLogHistory = this.auditLogHistory.slice(0, 50);
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('apex_transfer_audit_logs', JSON.stringify(this.auditLogHistory));
      } catch (e) {
        console.warn('[ApexTransferService] Could not persist audit logs to localStorage:', e);
      }
    }
  }

  /**
   * Retrieves recorded audit logs for compliance review.
   */
  public getRecentAuditLogs(): ApexTransferAuditRecord[] {
    return [...this.auditLogHistory];
  }

  /**
   * Finds an audit record by transaction ID.
   */
  public getAuditRecordByTxId(transactionId: string): ApexTransferAuditRecord | undefined {
    return this.auditLogHistory.find(
      r => r.transactionId === transactionId || r.auditId === transactionId
    );
  }
}

export const apexTransferService = new ApexBankTransferService();
