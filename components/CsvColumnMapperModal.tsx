import React, { useState, useEffect, useMemo } from "react";
import { 
  X, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  UploadCloud, 
  Sparkles,
  HelpCircle
} from "lucide-react";
import { Recipient, Country } from "../types";
import { ALL_COUNTRIES } from "./constants";

export interface ParsedCsvData {
  headers: string[];
  rows: string[][];
  fileName: string;
}

export interface ColumnMapping {
  fullNameCol: string;
  accountNumberCol: string;
  amountCol: string;
  bankNameCol: string;
  routingNumberCol: string;
  purposeCol: string;
  countryCol: string;
}

interface CsvColumnMapperModalProps {
  isOpen: boolean;
  onClose: () => void;
  rawFile: File | null;
  onImportBatch: (
    recipients: Recipient[], 
    bulkSelections: { [id: string]: { amount: string; purpose: string; selected: boolean } }
  ) => void;
}

export const CsvColumnMapperModal: React.FC<CsvColumnMapperModalProps> = ({
  isOpen,
  onClose,
  rawFile,
  onImportBatch,
}) => {
  const [csvData, setCsvData] = useState<ParsedCsvData | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({
    fullNameCol: "",
    accountNumberCol: "",
    amountCol: "",
    bankNameCol: "",
    routingNumberCol: "",
    purposeCol: "",
    countryCol: "",
  });
  const [defaultAmount, setDefaultAmount] = useState<string>("100.00");
  const [defaultPurpose, setDefaultPurpose] = useState<string>("Invoice Settlement");

  // Parse CSV function with quote support
  const parseCsvText = (text: string, fileName: string): ParsedCsvData => {
    // Strip BOM if present
    const cleanText = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
    const lines = cleanText.split(/\r\n|\n/).map((l) => l.trim()).filter((l) => l.length > 0);

    if (lines.length < 2) {
      throw new Error("CSV file must contain a header row and at least one data record.");
    }

    const parseLine = (line: string): string[] => {
      const result: string[] = [];
      let curr = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if ((char === "," || char === "\t") && !inQuotes) {
          result.push(curr.trim());
          curr = "";
        } else {
          curr += char;
        }
      }
      result.push(curr.trim());
      return result;
    };

    const headers = parseLine(lines[0]);
    const rows: string[][] = [];

    for (let i = 1; i < lines.length; i++) {
      const parsed = parseLine(lines[i]);
      if (parsed.length > 0 && parsed.some((val) => val.length > 0)) {
        rows.push(parsed);
      }
    }

    return { headers, rows, fileName };
  };

  // When rawFile is passed, parse it and auto-detect columns
  useEffect(() => {
    if (!rawFile) {
      setCsvData(null);
      setParseError(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        if (!text || text.trim().length === 0) {
          setParseError("Uploaded file is empty.");
          return;
        }
        const data = parseCsvText(text, rawFile.name);
        setCsvData(data);
        setParseError(null);

        // Intelligent Auto-Mapping
        const autoMap: ColumnMapping = {
          fullNameCol: "",
          accountNumberCol: "",
          amountCol: "",
          bankNameCol: "",
          routingNumberCol: "",
          purposeCol: "",
          countryCol: "",
        };

        data.headers.forEach((h) => {
          const norm = h.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (!autoMap.fullNameCol && (norm.includes("name") || norm.includes("beneficiary") || norm.includes("payee") || norm.includes("client"))) {
            autoMap.fullNameCol = h;
          } else if (!autoMap.accountNumberCol && (norm.includes("account") || norm.includes("acct") || norm.includes("iban") || norm.includes("accnum"))) {
            autoMap.accountNumberCol = h;
          } else if (!autoMap.amountCol && (norm.includes("amount") || norm.includes("sum") || norm.includes("total") || norm.includes("debit") || norm.includes("value") || norm.includes("amt"))) {
            autoMap.amountCol = h;
          } else if (!autoMap.bankNameCol && (norm.includes("bank") || norm.includes("institution") || norm.includes("depository"))) {
            autoMap.bankNameCol = h;
          } else if (!autoMap.routingNumberCol && (norm.includes("routing") || norm.includes("swift") || norm.includes("bic") || norm.includes("sort") || norm.includes("aba"))) {
            autoMap.routingNumberCol = h;
          } else if (!autoMap.purposeCol && (norm.includes("purpose") || norm.includes("memo") || norm.includes("desc") || norm.includes("note") || norm.includes("invoice"))) {
            autoMap.purposeCol = h;
          } else if (!autoMap.countryCol && (norm.includes("country") || norm.includes("nation") || norm.includes("region") || norm.includes("currency"))) {
            autoMap.countryCol = h;
          }
        });

        // Fallbacks for required fields if not auto-detected
        if (!autoMap.fullNameCol && data.headers[0]) autoMap.fullNameCol = data.headers[0];
        if (!autoMap.accountNumberCol && data.headers[1]) autoMap.accountNumberCol = data.headers[1];
        if (!autoMap.amountCol && data.headers[2]) autoMap.amountCol = data.headers[2];

        setMapping(autoMap);
      } catch (err: any) {
        console.error("CSV parse error:", err);
        setParseError(err.message || "Failed to parse CSV file.");
      }
    };
    reader.readAsText(rawFile);
  }, [rawFile]);

  // Validation
  const isValidMapping = useMemo(() => {
    return Boolean(mapping.fullNameCol && mapping.accountNumberCol && mapping.amountCol);
  }, [mapping]);

  // Preview the first 4 mapped rows
  const previewRows = useMemo(() => {
    if (!csvData) return [];
    const getVal = (row: string[], colName: string) => {
      if (!colName) return "";
      const idx = csvData.headers.indexOf(colName);
      return idx !== -1 ? row[idx] || "" : "";
    };

    return csvData.rows.slice(0, 4).map((row, idx) => {
      const name = getVal(row, mapping.fullNameCol) || `Beneficiary ${idx + 1}`;
      const bank = getVal(row, mapping.bankNameCol) || "Sovereign Clearing Bank";
      const acct = getVal(row, mapping.accountNumberCol) || "4000100234";
      const route = getVal(row, mapping.routingNumberCol) || "021000021";
      const rawAmt = getVal(row, mapping.amountCol).replace(/[^0-9.]/g, "");
      const amt = parseFloat(rawAmt) > 0 ? parseFloat(rawAmt) : parseFloat(defaultAmount) || 100;
      const purpose = getVal(row, mapping.purposeCol) || defaultPurpose;
      const country = getVal(row, mapping.countryCol) || "US";

      return { name, bank, acct, route, amt, purpose, country };
    });
  }, [csvData, mapping, defaultAmount, defaultPurpose]);

  const handleConfirmImport = () => {
    if (!csvData || !isValidMapping) return;

    const getVal = (row: string[], colName: string) => {
      if (!colName) return "";
      const idx = csvData.headers.indexOf(colName);
      return idx !== -1 ? row[idx] || "" : "";
    };

    const newRecipients: Recipient[] = [];
    const newBulkSelections: { [id: string]: { amount: string; purpose: string; selected: boolean } } = {};

    csvData.rows.forEach((row, i) => {
      const fullName = getVal(row, mapping.fullNameCol).trim() || `Beneficiary ${i + 1}`;
      const bankName = getVal(row, mapping.bankNameCol).trim() || "Sovereign Commercial Bank";
      const accountNumber = getVal(row, mapping.accountNumberCol).trim() || `4000${100000 + i}`;
      const routingNumber = getVal(row, mapping.routingNumberCol).trim() || "021000021";
      const rawAmount = getVal(row, mapping.amountCol).replace(/[^0-9.]/g, "");
      const amountNum = parseFloat(rawAmount) > 0 ? parseFloat(rawAmount) : parseFloat(defaultAmount) || 100;
      const purpose = getVal(row, mapping.purposeCol).trim() || defaultPurpose;
      const rawCountry = getVal(row, mapping.countryCol).trim().toUpperCase();

      const matchedCountry: Country = ALL_COUNTRIES.find(
        (c) => c.code === rawCountry || c.name.toLowerCase() === rawCountry.toLowerCase()
      ) || {
        code: "US",
        name: "United States",
        currency: "USD",
        symbol: "$",
      };

      const newId = `csv-mapped-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`;
      const newRec: Recipient = {
        id: newId,
        fullName,
        bankName,
        accountNumber,
        country: matchedCountry,
        email: `${fullName.toLowerCase().replace(/[^a-z0-9]/g, "")}@transact.node`,
        realDetails: {
          accountNumber,
          routingNumber: routingNumber || "021000021",
          swiftBic: matchedCountry.code === "US" ? "FPBUSH22" : "FPBKINTL",
        },
        recipientType: "bank",
      };

      newRecipients.push(newRec);
      newBulkSelections[newId] = {
        amount: amountNum.toFixed(2),
        purpose,
        selected: true,
      };
    });

    onImportBatch(newRecipients, newBulkSelections);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] text-white">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black uppercase tracking-wider text-slate-100 flex items-center gap-2">
                <span>Batch CSV Column Mapper</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold">
                  BULK PARSER
                </span>
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                {csvData ? `${csvData.fileName} • ${csvData.rows.length} rows detected` : "Mapping configuration"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {parseError && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400 text-xs flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {csvData && (
            <>
              {/* Mapping Controls Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-300 flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Map CSV Columns to Transfer Fields</span>
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">
                    * Required fields highlighted
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
                  {/* Field 1: Recipient Full Name (Required) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-200 flex items-center justify-between">
                      <span>Recipient Name *</span>
                      <span className="text-[10px] font-mono text-emerald-400 font-bold">REQUIRED</span>
                    </label>
                    <select
                      value={mapping.fullNameCol}
                      onChange={(e) => setMapping((prev) => ({ ...prev, fullNameCol: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- Select CSV Column --</option>
                      {csvData.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Field 2: Account Number (Required) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-200 flex items-center justify-between">
                      <span>Account Number / IBAN *</span>
                      <span className="text-[10px] font-mono text-emerald-400 font-bold">REQUIRED</span>
                    </label>
                    <select
                      value={mapping.accountNumberCol}
                      onChange={(e) => setMapping((prev) => ({ ...prev, accountNumberCol: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- Select CSV Column --</option>
                      {csvData.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Field 3: Transfer Amount (Required) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-200 flex items-center justify-between">
                      <span>Transfer Amount *</span>
                      <span className="text-[10px] font-mono text-emerald-400 font-bold">REQUIRED</span>
                    </label>
                    <select
                      value={mapping.amountCol}
                      onChange={(e) => setMapping((prev) => ({ ...prev, amountCol: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- Select CSV Column --</option>
                      {csvData.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Field 4: Bank Name (Optional) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                      <span>Bank / Institution Name</span>
                      <span className="text-[10px] font-mono text-slate-500">OPTIONAL</span>
                    </label>
                    <select
                      value={mapping.bankNameCol}
                      onChange={(e) => setMapping((prev) => ({ ...prev, bankNameCol: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- (Auto-Generate / Default) --</option>
                      {csvData.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Field 5: Routing Number / SWIFT (Optional) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                      <span>Routing / SWIFT / BIC</span>
                      <span className="text-[10px] font-mono text-slate-500">OPTIONAL</span>
                    </label>
                    <select
                      value={mapping.routingNumberCol}
                      onChange={(e) => setMapping((prev) => ({ ...prev, routingNumberCol: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- (Standard FedNow Routing 021000021) --</option>
                      {csvData.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Field 6: Transfer Purpose / Memo (Optional) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                      <span>Payment Purpose / Memo</span>
                      <span className="text-[10px] font-mono text-slate-500">OPTIONAL</span>
                    </label>
                    <select
                      value={mapping.purposeCol}
                      onChange={(e) => setMapping((prev) => ({ ...prev, purposeCol: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- (Default: Invoice Settlement) --</option>
                      {csvData.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Live Preview Table */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-300">
                    Live Data Preview (First {previewRows.length} Rows)
                  </h4>
                  <span className="text-[11px] font-mono text-emerald-400">
                    {isValidMapping ? "✓ Column Mapping Validated" : "⚠️ Map required fields"}
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-950/60">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-800/80 text-slate-400 border-b border-slate-700 text-[10px] uppercase">
                      <tr>
                        <th className="py-2 px-3">Beneficiary</th>
                        <th className="py-2 px-3">Bank</th>
                        <th className="py-2 px-3">Account</th>
                        <th className="py-2 px-3">Routing</th>
                        <th className="py-2 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {previewRows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-800/30">
                          <td className="py-2 px-3 font-bold text-slate-200">{row.name}</td>
                          <td className="py-2 px-3 text-slate-400">{row.bank}</td>
                          <td className="py-2 px-3 text-slate-300">•••• {row.acct.slice(-4)}</td>
                          <td className="py-2 px-3 text-slate-400">{row.route}</td>
                          <td className="py-2 px-3 text-right font-bold text-emerald-400">
                            ${row.amt.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-800 bg-slate-900 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={handleConfirmImport}
            disabled={!isValidMapping || !csvData || csvData.rows.length === 0}
            className="flex-1 py-3 px-6 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold uppercase tracking-wider text-xs rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              Confirm & Import {csvData ? `${csvData.rows.length} Beneficiaries` : "Batch"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
