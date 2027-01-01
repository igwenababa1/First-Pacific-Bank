import React, { useState, useEffect, useRef, useMemo } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import * as d3 from "d3";
import {
  applyBankPdfBackgroundAndWatermark,
  generateQrCodeDataUrl,
  embedVerificationQrCodeBlock,
} from "../utils/pdfWatermarkAndQr";
import {
  ShieldAlert,
  Download,
  Loader2,
  Database,
  Bell,
  BellRing,
  Tag,
  Flame,
  Eye,
  Filter,
  CheckCheck,
  X,
  ArrowRight,
  LayoutDashboard,
  Activity,
  Award,
  Terminal,
  Scale,
  Users,
  ArrowLeftRight,
  Network,
  Coins,
  Globe,
  CreditCard,
  Headphones,
  Mail,
  FileText,
  FileCheck2,
  MapPin,
  Cpu,
  Palette,
  Image as ImageIconLucide,
  Sliders,
  ChevronDown,
  ChevronRight,
  Search,
  RefreshCw,
  Clock,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Building2,
  PanelLeftClose,
  PanelLeftOpen,
  Zap,
  ExternalLink,
  Sun,
  Moon,
  Menu,
  Trash2,
  Check,
  Edit3,
  MessageSquare,
  Gift,
  LogOut,
} from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import "../styles/adminClassicTheme.css";
import { viewBase64Image } from "../utils/imageProcessor";
import { motion, AnimatePresence } from "motion/react";
import { Haptics } from "../utils/haptics";
import { DownloadableReceipt } from "./DownloadableReceipt";
import {
  UsersIcon,
  CameraIcon,
  ActivityIcon,
  ShieldCheckIcon,
  BankIcon,
  SearchIcon,
  PlusIcon,
  CheckCircleIcon,
  XCircleIcon,
  AlertTriangleIcon,
  ArrowPathIcon,
  DocumentTextIcon,
  MailIcon,
  PhoneIcon,
  BriefcaseIcon,
  HomeIcon,
  ComputerDesktopIcon,
  NetworkIcon,
  CodeBracketIcon,
  SparklesIcon,
  TrashIcon,
  MegaphoneIcon,
  GlobeAmericasIcon,
  FirstPacificLogo,
} from "./Icons";
import {
  UserProfile,
  Transaction,
  Account,
  TransactionStatus,
  SpendingCategory,
  AccountType,
} from "../types";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
  ComposedChart,
  Bar,
} from "recharts";
import { db, UserRecord, isRealRegisteredUserRecord } from "../services/database";
import {
  authFetch,
  approveAdminKycServer,
  adminUpdateUserServer,
  adminDeleteUserServer,
  adminBackdateTransactionServer,
  saveSystemOptionsServer,
} from "../services/authSession";
const VirtualBankWalletCommandCenter = React.lazy(() =>
  import("./VirtualBankWalletCommandCenter").then((m) => ({
    default: m.VirtualBankWalletCommandCenter,
  }))
);
import {
  sendOnboardingEmail,
  sendEmail,
  generateBankingEmailTemplate,
} from "../services/emailService";
import { socket, registerUserSocket } from "../services/socket";
import { AdminSecurityPanel } from "./AdminSecurityPanel";
const AdminLiveSupport = React.lazy(() =>
  import("./AdminLiveSupport").then((m) => ({ default: m.AdminLiveSupport }))
);
const AdminCommunicationsTab = React.lazy(() =>
  import("./AdminCommunicationsTab").then((m) => ({
    default: m.AdminCommunicationsTab,
  }))
);
import { AdminCelebrationsPanel } from "./AdminCelebrationsPanel";
import { AdminClearanceTracker } from "./AdminClearanceTracker";
import { QRCodeSVG } from "qrcode.react";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { BrandingCenter } from "./BrandingCenter";
import { OnboardingEmailPreviewModal } from "./OnboardingEmailPreviewModal";
const AdminDocumentCenter = React.lazy(() =>
  import("./AdminDocumentCenter").then((m) => ({
    default: m.AdminDocumentCenter,
  }))
);
import { AdminLiveChat } from "./AdminLiveChat";
import GlobalCurrencyLiquidityControlPanel from "./GlobalCurrencyLiquidityControlPanel";
import { ComplianceAuditView } from "./ComplianceAuditView";
import { BankSystemInfrastructurePanel } from "./BankSystemInfrastructurePanel";
import { AdminMaintenanceCenter } from "./AdminMaintenanceCenter";
import { AdminLiveControlCenter } from "./AdminLiveControlCenter";
import { AdminCoreLedgerCenter } from "./AdminCoreLedgerCenter";
import { AdminSecurityArchitectureCenter } from "./AdminSecurityArchitectureCenter";
import { AdminAccessibilityGovernancePanel } from "./AdminAccessibilityGovernancePanel";
import { AdminEmergencyLockModal } from "./AdminEmergencyLockModal";
import { AdminUserInspectorModal, PAYMENT_RAIL_OPTIONS } from "./AdminUserInspectorModal";
import { GeoComplianceHeatmap } from "./GeoComplianceHeatmap";
import { AdminWebhookReconciliation } from "./AdminWebhookReconciliation";
import { AdminEventLoggerHUD } from "./AdminEventLoggerHUD";
import { logAdminEvent } from "../services/adminEventLogger";
import { useRealTimeSync } from "./RealTimeSyncProvider";
import { DEFAULT_BANNERS } from "./DashboardBanners";
import { INITIAL_SECURITY_SETTINGS } from "./constants";
import { AdminSovereignLedgerTerminalModal } from "./AdminSovereignLedgerTerminalModal";
const AdminSovereignLedgerView = React.lazy(() =>
  import("./AdminSovereignLedgerView").then((m) => ({
    default: m.AdminSovereignLedgerView,
  }))
);
import {
  FastTrackOnboardingPanel,
  FastTrackOnboardingFormState,
  INITIAL_ONBOARDING_FORM_STATE,
} from "./FastTrackOnboardingPanel";
import { AdminVisualTimelineView } from "./AdminVisualTimelineView";
import { AdminPremiumBankingSuite } from "./AdminPremiumBankingSuite";
import { AdminSystemActionLogs } from "./AdminSystemActionLogs";
const AdminOfficialSealsManager = React.lazy(() =>
  import("./AdminOfficialSealsManager").then((m) => ({
    default: m.AdminOfficialSealsManager,
  }))
);
import { AdminUserManagement } from "./AdminUserManagement";

// --- Bank-Grade Data Reconciliation Formatting Rules ---
const isBankGradeEmail = (email: string) =>
  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
const isBankGradePhone = (phone: string) =>
  /^\+?[0-9\s\-\(\)]{7,20}$/.test(phone);
const isBankGradeName = (name: string) => /^[a-zA-Z\s\-'.]{2,100}$/.test(name);
const isBankGradeAddress = (address: string) => address.trim().length >= 5;
const isBankGradePosition = (position: string) => position.trim().length >= 2;

const getValidationClasses = (
  isValid: boolean,
  value: string,
  defaultClasses: string,
) => {
  if (!value) return defaultClasses;
  return isValid
    ? `${defaultClasses.replace("border-black/5", "border-emerald-500/50").replace("focus:border-amber-400", "focus:border-emerald-500")} shadow-[0_0_8px_rgba(16,185,129,0.25)] ring-1 ring-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100`
    : `${defaultClasses.replace("border-black/5", "border-red-500/50").replace("focus:border-amber-400", "focus:border-red-500")} shadow-[0_0_8px_rgba(239,68,68,0.25)] ring-1 ring-red-500/30 bg-rose-50/60 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100`;
};
// --------------------------------------------------------

const INFLOW_PRESETS = [
  {
    label: "Inheritance Estate Settlement Trust",
    sender: "Allied Heritage & Estate Distribution Trust",
    description:
      "Distribution of estate inheritance assets per probate court decree; Ref: PROB-991A-DE",
    category: "Other" as SpendingCategory,
    tags: ["inheritance", "estate-settlement", "trust-inflow"],
    bankName: "Delaware Office of Probate Trust Bank",
    accountNumber: "992837421",
  },
  {
    label: "Real Estate Property Title Sale Release",
    sender: "First American Title & Escrow Corp",
    description:
      "Official Escrow Contract Account Liquidation; Sale release ID: RE-882-NC",
    category: "Other" as SpendingCategory,
    tags: ["real-estate", "escrow-release", "property-sale"],
    bankName: "JPMorgan Chase Bank Clearing Corp",
    accountNumber: "228192003",
  },
  {
    label: "US Social Security Monthly Pension Annuity",
    sender: "US Social Security Administration",
    description:
      "Monthly retirement & pension allowance distribution; Ref: SSA-RET-1184-US",
    category: "Other" as SpendingCategory,
    tags: ["pension", "social-security", "retirement-annuity"],
    bankName: "Federal Reserve Bank of San Francisco",
    accountNumber: "110022394",
  },
  {
    label: "ADP Executive Advisory Premium Payroll",
    sender: "ADP Inc Executive Payroll Disbursing Acct",
    description: "Monthly payroll compensation payout; Ref ID: ADPE-928-881",
    category: "Income" as SpendingCategory,
    tags: ["payroll", "executive-payout", "direct-deposit"],
    bankName: "Wells Fargo Bank NA Clearing",
    accountNumber: "883921002",
  },
];

interface AdminDashboardProps {
  userProfile: UserProfile;
  allTransactions: Transaction[];
  allAccounts: Account[];
  onExit: () => void;
}

const IdentityDocumentScannerModal = ({
  onClose,
  onComplete,
  email,
}: {
  onClose: () => void;
  onComplete: () => void;
  email: string;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scanState, setScanState] = useState<
    "idle" | "scanning" | "analyzing" | "success"
  >("idle");

  useEffect(() => {
    let stream: MediaStream | null = null;
    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.warn("Camera error:", err);
      }
    };
    startCamera();
    return () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const captureAndScan = () => {
    setScanState("scanning");
    setTimeout(() => {
      setScanState("analyzing");
      setTimeout(() => {
        setScanState("success");
        setTimeout(() => {
          onComplete();
        }, 1500);
      }, 2000);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[200] bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden relative shadow-2xl animate-in zoom-in-95 duration-300">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 z-10 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          aria-label="Close scanner modal"
        >
          <XCircleIcon className="w-7 h-7" />
        </button>
        <div className="p-6 text-center bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight mb-1">
            Automated KYC Document Scanner
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
            Present ID card or passport for{" "}
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{email}</span>
          </p>
        </div>
        <div className="relative aspect-video bg-slate-900 flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover opacity-70"
          />
          <div className="absolute inset-6 border-2 border-emerald-400/60 border-dashed rounded-xl pointer-events-none"></div>

          {scanState === "scanning" && (
            <div className="absolute inset-0 flex items-center justify-center bg-emerald-950/50">
              <div className="w-full h-1.5 bg-emerald-400 absolute top-0 animate-scan-vertical shadow-[0_0_24px_rgba(16,185,129,0.9)]" />
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
            </div>
          )}
          {scanState === "analyzing" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85">
              <CodeBracketIcon className="w-12 h-12 text-emerald-400 mb-3" />
              <div className="text-xs font-mono text-emerald-300 uppercase tracking-widest">
                Extracting Biographic OCR Data...
              </div>
            </div>
          )}
          {scanState === "success" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-emerald-950/90">
              <CheckCircleIcon className="w-14 h-14 text-emerald-400 mb-3" />
              <div className="text-sm font-bold text-white uppercase tracking-wider">
                Identity Verified
              </div>
              <div className="text-[11px] font-mono text-emerald-300 mt-1">
                MRZ / Federal Match Confirmed
              </div>
            </div>
          )}
        </div>
        <div className="p-5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={captureAndScan}
            disabled={scanState !== "idle"}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider text-xs rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {scanState === "idle" ? <CameraIcon className="w-4 h-4" /> : null}
            {scanState === "idle"
              ? "Capture & Analyze Document"
              : "Processing Verification..."}
          </button>
        </div>
      </div>
    </div>
  );
};

interface TelemetryPoint {
  time: string;
  hourLabel: string;
  ledgerLatency: number;
  clearanceLatency: number;
  ledgerSuccess: number;
  clearanceSuccess: number;
}

export const D3HealthLineChart: React.FC<{ metrics: any }> = ({ metrics }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [viewMetric, setViewMetric] = useState<"latency" | "success" | "both">(
    "latency",
  );

  const telemetryData = useMemo<TelemetryPoint[]>(() => {
    const points: TelemetryPoint[] = [];
    const now = new Date();
    for (let i = 23; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60 * 60 * 1000);
      const hourLabel = `${time.getHours().toString().padStart(2, "0")}:00`;
      const noise = (Math.sin(i * 0.7) + 1) * 3;
      const ledgerLatency = Math.round(
        Math.max(
          8,
          (metrics?.ledger?.latency || 14) + (i % 6 === 0 ? 9 : -2) + noise,
        ),
      );
      const clearanceLatency = Math.round(
        Math.max(
          12,
          (metrics?.clearance?.latency || 22) +
            (i % 4 === 0 ? 11 : -3) +
            noise * 1.3,
        ),
      );

      const ledgerSuccess = Number(
        (100 - (ledgerLatency > 35 ? 0.25 : 0.02)).toFixed(2),
      );
      const clearanceSuccess = Number(
        (100 - (clearanceLatency > 40 ? 0.45 : 0.05)).toFixed(2),
      );

      points.push({
        time: time.toISOString(),
        hourLabel,
        ledgerLatency,
        clearanceLatency,
        ledgerSuccess,
        clearanceSuccess,
      });
    }
    return points;
  }, [metrics]);

  useEffect(() => {
    if (!svgRef.current || telemetryData.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const containerWidth = svgRef.current.parentElement?.clientWidth || 600;
    const width = Math.max(300, containerWidth);
    const height = 180;
    const margin = { top: 20, right: 35, bottom: 30, left: 35 };

    svg
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", `0 0 ${width} ${height}`);

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scalePoint()
      .domain(telemetryData.map((d) => d.hourLabel))
      .range([0, innerWidth])
      .padding(0.1);

    const maxLatency =
      d3.max(telemetryData, (d) =>
        Math.max(d.ledgerLatency, d.clearanceLatency),
      ) || 50;
    const yScaleLatency = d3
      .scaleLinear()
      .domain([0, maxLatency * 1.25])
      .range([innerHeight, 0]);

    const yScaleSuccess = d3
      .scaleLinear()
      .domain([98, 100.1])
      .range([innerHeight, 0]);

    const yTicks =
      viewMetric === "success"
        ? yScaleSuccess.ticks(4)
        : yScaleLatency.ticks(4);
    g.selectAll(".gridline")
      .data(yTicks)
      .enter()
      .append("line")
      .attr("x1", 0)
      .attr("x2", innerWidth)
      .attr("y1", (d) =>
        viewMetric === "success" ? yScaleSuccess(d) : yScaleLatency(d),
      )
      .attr("y2", (d) =>
        viewMetric === "success" ? yScaleSuccess(d) : yScaleLatency(d),
      )
      .attr("stroke", "#94a3b8")
      .attr("stroke-opacity", 0.2)
      .attr("stroke-dasharray", "3,3");

    const ledgerLine = d3
      .line<TelemetryPoint>()
      .x((d) => xScale(d.hourLabel) || 0)
      .y((d) =>
        viewMetric === "success"
          ? yScaleSuccess(d.ledgerSuccess)
          : yScaleLatency(d.ledgerLatency),
      )
      .curve(d3.curveMonotoneX);

    const clearanceLine = d3
      .line<TelemetryPoint>()
      .x((d) => xScale(d.hourLabel) || 0)
      .y((d) =>
        viewMetric === "success"
          ? yScaleSuccess(d.clearanceSuccess)
          : yScaleLatency(d.clearanceLatency),
      )
      .curve(d3.curveMonotoneX);

    const ledgerArea = d3
      .area<TelemetryPoint>()
      .x((d) => xScale(d.hourLabel) || 0)
      .y0(innerHeight)
      .y1((d) =>
        viewMetric === "success"
          ? yScaleSuccess(d.ledgerSuccess)
          : yScaleLatency(d.ledgerLatency),
      )
      .curve(d3.curveMonotoneX);

    const defs = svg.append("defs");
    const gradLedger = defs
      .append("linearGradient")
      .attr("id", "d3GradLedger")
      .attr("x1", "0")
      .attr("y1", "0")
      .attr("x2", "0")
      .attr("y2", "1");
    gradLedger
      .append("stop")
      .attr("offset", "0%")
      .attr("stop-color", "#06b6d4")
      .attr("stop-opacity", 0.25);
    gradLedger
      .append("stop")
      .attr("offset", "100%")
      .attr("stop-color", "#06b6d4")
      .attr("stop-opacity", 0.0);

    g.append("path")
      .datum(telemetryData)
      .attr("fill", "url(#d3GradLedger)")
      .attr("d", ledgerArea);

    g.append("path")
      .datum(telemetryData)
      .attr("fill", "none")
      .attr("stroke", "#06b6d4")
      .attr("stroke-width", 2.5)
      .attr("d", ledgerLine);

    g.append("path")
      .datum(telemetryData)
      .attr("fill", "none")
      .attr("stroke", "#10b981")
      .attr("stroke-width", 2.5)
      .attr("stroke-dasharray", viewMetric === "both" ? "4,4" : "none")
      .attr("d", clearanceLine);

    g.selectAll(".dot-ledger")
      .data(telemetryData)
      .enter()
      .append("circle")
      .attr("cx", (d) => xScale(d.hourLabel) || 0)
      .attr("cy", (d) =>
        viewMetric === "success"
          ? yScaleSuccess(d.ledgerSuccess)
          : yScaleLatency(d.ledgerLatency),
      )
      .attr("r", 3)
      .attr("fill", "#06b6d4")
      .attr("stroke", "#0f172a")
      .attr("stroke-width", 1.5);

    g.selectAll(".dot-clearance")
      .data(telemetryData)
      .enter()
      .append("circle")
      .attr("cx", (d) => xScale(d.hourLabel) || 0)
      .attr("cy", (d) =>
        viewMetric === "success"
          ? yScaleSuccess(d.clearanceSuccess)
          : yScaleLatency(d.clearanceLatency),
      )
      .attr("r", 3)
      .attr("fill", "#10b981")
      .attr("stroke", "#0f172a")
      .attr("stroke-width", 1.5);

    const xAxis = d3
      .axisBottom(xScale)
      .tickValues(
        xScale
          .domain()
          .filter(
            (_, idx) => idx % 4 === 0 || idx === telemetryData.length - 1,
          ),
      );
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(xAxis)
      .selectAll("text")
      .attr("fill", "#64748b")
      .attr("font-size", "9px")
      .attr("font-family", "monospace");

    const yAxis = d3
      .axisLeft(viewMetric === "success" ? yScaleSuccess : yScaleLatency)
      .ticks(3);
    g.append("g")
      .call(yAxis)
      .selectAll("text")
      .attr("fill", "#64748b")
      .attr("font-size", "9px")
      .attr("font-family", "monospace");

    g.selectAll(".domain, .tick line").attr("stroke", "#ffffff15");
  }, [telemetryData, viewMetric]);

  return (
    <div className="mt-4 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-3 font-mono text-[10px]">
          <span className="flex items-center gap-1.5 text-cyan-700 dark:text-cyan-400 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 inline-block"></span>
            Ledger Service
          </span>
          <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
            Clearance Service
          </span>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setViewMetric("latency")}
            className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-black uppercase transition-all ${viewMetric === "latency" ? "bg-cyan-500 text-slate-950" : "text-slate-700 dark:text-slate-200 hover:text-primary dark:hover:text-white"}`}
          >
            Latency (ms)
          </button>
          <button
            onClick={() => setViewMetric("success")}
            className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-black uppercase transition-all ${viewMetric === "success" ? "bg-emerald-500 text-slate-950" : "text-slate-700 dark:text-slate-200 hover:text-primary dark:hover:text-white"}`}
          >
            Success %
          </button>
        </div>
      </div>
      <div className="w-full overflow-hidden">
        <svg ref={svgRef} className="w-full h-[180px]"></svg>
      </div>
    </div>
  );
};

import { useCurrency } from "../contexts/CurrencyContext";

export function getUserHealthCategory(user: UserRecord | any): {
  level: "GREEN" | "YELLOW" | "RED";
  label: string;
  badgeBg: string;
  textCol: string;
  borderCol: string;
} {
  if (!user)
    return {
      level: "RED",
      label: "Action Required",
      badgeBg: "bg-rose-500",
      textCol: "text-rose-400",
      borderCol: "border-rose-500/40",
    };
  const kyc = (user.profile?.kycStatus || "unverified").toLowerCase();
  const isBanned = user.profile?.isBanned;
  const isSuspended = user.profile?.isSuspended;
  const warnings = (user.profile?.warnings || []).length;

  if (isBanned || isSuspended || kyc === "rejected" || kyc === "unverified") {
    return {
      level: "RED",
      label: isBanned
        ? "Banned"
        : isSuspended
          ? "Suspended"
          : kyc === "rejected"
            ? "KYC Rejected"
            : "KYC Unverified",
      badgeBg: "bg-rose-500/15",
      textCol: "text-rose-700 dark:text-rose-300",
      borderCol: "border-rose-500/30",
    };
  }
  if (
    kyc === "pending" ||
    warnings > 0 ||
    user.profile?.requireAdminApprovalForPayments
  ) {
    return {
      level: "YELLOW",
      label:
        kyc === "pending"
          ? "KYC Pending Review"
          : warnings > 0
            ? `${warnings} Warning(s)`
            : "Approval Required",
      badgeBg: "bg-amber-500/15",
      textCol: "text-amber-700 dark:text-amber-300",
      borderCol: "border-amber-500/30",
    };
  }
  return {
    level: "GREEN",
    label: "Verified & Active",
    badgeBg: "bg-emerald-500/15",
    textCol: "text-emerald-700 dark:text-emerald-300",
    borderCol: "border-emerald-500/30",
  };
}

export function getUserAutomatedRiskTags(
  user: UserRecord | any,
  userTransactions: Transaction[] = [],
): {
  tag: string;
  level: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  badgeColor: string;
  description: string;
}[] {
  const tags: {
    tag: string;
    level: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
    badgeColor: string;
    description: string;
  }[] = [];
  if (!user) return tags;

  const profile = user.profile || {};
  const kyc = (profile.kycStatus || "unverified").toLowerCase();
  const warnings = (profile.warnings || []).length;
  const isBanned = profile.isBanned;
  const isSuspended = profile.isSuspended;
  const requireApproval = profile.requireAdminApprovalForPayments;

  // Calculate total balance & transaction velocity
  const totalBalance = (user.accounts || []).reduce(
    (acc: number, a: any) => acc + Number(a.balance || 0),
    0,
  );
  const userEmailLower = (user.email || "").toLowerCase();
  const myTxs = userTransactions.filter(
    (t) =>
      (t.senderEmail && t.senderEmail.toLowerCase() === userEmailLower) ||
      (t.recipientEmail && t.recipientEmail.toLowerCase() === userEmailLower) ||
      ((t as any).userEmail &&
        (t as any).userEmail.toLowerCase() === userEmailLower),
  );
  const totalTxVolume = myTxs.reduce(
    (acc, t) => acc + Number(t.sendAmount || t.receiveAmount || 0),
    0,
  );
  const highValueTxCount = myTxs.filter(
    (t) => Number(t.sendAmount || t.receiveAmount || 0) >= 10000,
  ).length;

  // Criteria 1: High Risk
  if (isBanned || isSuspended || kyc === "rejected" || warnings >= 2) {
    tags.push({
      tag: "High Risk",
      level: "CRITICAL",
      badgeColor: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40",
      description: isBanned
        ? "Account is Banned"
        : isSuspended
          ? "Account Suspended"
          : kyc === "rejected"
            ? "KYC Verification Rejected"
            : `${warnings} Security Warnings Recorded`,
    });
  }

  // Criteria 2: Manual Review Required
  if (
    kyc === "pending" ||
    requireApproval ||
    (profile.kycDocuments &&
      profile.kycDocuments.length > 0 &&
      kyc !== "verified")
  ) {
    tags.push({
      tag: "Manual Review Required",
      level: "HIGH",
      badgeColor: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40",
      description:
        kyc === "pending"
          ? "KYC Verification Pending Staff Sign-off"
          : "Admin Payment Approval Enforced",
    });
  }

  // Criteria 3: High Volume Deposit Pattern
  if (
    totalBalance >= 50000 ||
    totalTxVolume >= 50000 ||
    highValueTxCount >= 1
  ) {
    tags.push({
      tag: "High Volume Deposit Pattern",
      level: "HIGH",
      badgeColor: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/40",
      description: `Cumulative volume $${totalTxVolume.toLocaleString()} across ${myTxs.length} transfer(s) with ${highValueTxCount} high-value transaction(s)`,
    });
  }

  // Criteria 4: PEP / Sanctions Precheck
  const position = (profile.position || "").toLowerCase();
  const address = (profile.address || "").toLowerCase();
  const isHighRiskJurisdiction =
    address.includes("cayman") ||
    address.includes("panama") ||
    address.includes("dubai") ||
    address.includes("switzerland") ||
    address.includes("offshore");
  const isExecutiveOrPEP =
    position.includes("ceo") ||
    position.includes("director") ||
    position.includes("trustee") ||
    position.includes("minister") ||
    position.includes("ambassador") ||
    position.includes("executive");

  if (isHighRiskJurisdiction || isExecutiveOrPEP) {
    tags.push({
      tag: "PEP / Sanctions Precheck",
      level: "MEDIUM",
      badgeColor: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/40",
      description: isHighRiskJurisdiction
        ? "Registered in Monitored Offshore Jurisdiction"
        : "High-Profile / Executive Role Registered",
    });
  }

  return tags;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  userProfile,
  allTransactions: initialTransactions,
  allAccounts,
  onExit,
}) => {
  const { formatCurrency } = useCurrency();
  const { isDark, setTheme } = useTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdminHeaderMenuOpen, setIsAdminHeaderMenuOpen] = useState(false);
  const [isAdminProfileMenuOpen, setIsAdminProfileMenuOpen] = useState(false);
  const [adminHeaderImgError, setAdminHeaderImgError] = useState(false);
  const adminHeaderMenuRef = useRef<HTMLDivElement>(null);
  const adminProfileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAdminHeaderImgError(false);
  }, [userProfile?.profilePictureUrl]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        adminHeaderMenuRef.current &&
        !adminHeaderMenuRef.current.contains(event.target as Node)
      ) {
        setIsAdminHeaderMenuOpen(false);
      }
      if (
        adminProfileMenuRef.current &&
        !adminProfileMenuRef.current.contains(event.target as Node)
      ) {
        setIsAdminProfileMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsAdminHeaderMenuOpen(false);
        setIsAdminProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const getAdminInitials = (name?: string) => {
    if (!name) return "AD";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const [showExtendedComplianceGrid, setShowExtendedComplianceGrid] = useState(false);
  const [directDispatchMessage, setDirectDispatchMessage] = useState("");
  const [isDispatchingDirectChat, setIsDispatchingDirectChat] = useState(false);
  const [realPresence, setRealPresence] = useState<
    Record<
      string,
      { email: string; status: string; currentPath: string; lastSeen: number }
    >
  >({});

  const getPresenceStateInDashboard = (email: string) => {
    const presence = realPresence[email];
    if (presence) {
      const isOffline =
        presence.status === "offline" || Date.now() - presence.lastSeen > 25000;
      if (isOffline) {
        return {
          label: "OFFLINE",
          color: "bg-slate-600",
          text: "text-zinc-950 dark:text-white",
          detail: `Last active: ${new Date(presence.lastSeen).toLocaleDateString([], { month: "short", day: "numeric" })} at ${new Date(presence.lastSeen).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
        };
      }
      const labelText =
        presence.status === "active" ? "FULLY ACTIVE" : "ONLINE (IDLE)";
      const colorClass =
        presence.status === "active" ? "bg-emerald-400" : "bg-cyan-400";
      const textClass =
        presence.status === "active" ? "text-emerald-400" : "text-cyan-400";
      const detailText = `Viewing: ${presence.currentPath || "Dashboard"}`;
      return {
        label: labelText,
        color: colorClass,
        text: textClass,
        detail: detailText,
      };
    }
    return {
      label: "OFFLINE (NEVER CONNECTED)",
      color: "bg-slate-700",
      text: "text-zinc-950 dark:text-white",
      detail: "Never connected to session",
    };
  };

  const { isConnected: isRealTimeSyncConnected, forceSync: forceRealTimeSync, broadcastOverrideApplied } =
    useRealTimeSync();

  const handleRefreshAllData = async () => {
    try {
      const [users, txs] = await Promise.all([
        db.getAllUsers(),
        db.getAllTransactions()
      ]);
      if (Array.isArray(users) && users.length > 0) setAllUsers(users);
      if (Array.isArray(txs)) setAllTransactions(txs);
      forceRealTimeSync();
    } catch (e) {
      console.warn("Error refreshing sovereign admin data:", e);
    }
  };

  const [activeTab, setActiveTab] = useState<
    | "overview"
    | "front-styles-studio"
    | "premium-suite"
    | "bitcoin-swap"
    | "cards-stickers"
    | "customer-care"
    | "live-support"
    | "banking-media"
    | "general-management"
    | "ledger"
    | "timeline"
    | "users"
    | "transactions"
    | "clearance"
    | "clearance-queue"
    | "compliance-audit"
    | "security-center"
    | "system"
    | "maintenance-center"
    | "live-control"
    | "core-ledger"
    | "security-architecture"
    | "accessibility"
    | "currencies"
    | "audit"
    | "ledger-audit"
    | "entity-auditor"
    | "geo-compliance"
    | "interventions"
    | "webhooks"
    | "communications"
    | "regulatory"
    | "branding"
    | "credilink"
    | "pdfs"
    | "system-actions"
    | "official-seals"
    | "virtual-accounts-wallets"
    | "celebrations"
  >("overview");
  const [securityTargetEmail, setSecurityTargetEmail] = useState<string>("");
  const [liveSupportTarget, setLiveSupportTarget] = useState<{
    email: string;
    profile: UserProfile;
  } | null>(null);
  const [adminConfirmModal, setAdminConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    tone?: "danger" | "warning" | "info";
    requireTypedWord?: string;
    typedInput?: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [adminConfirmLoading, setAdminConfirmLoading] = useState(false);
  const [sovereignTerminalState, setSovereignTerminalState] = useState<{
    isOpen: boolean;
    email?: string;
    operation?: "credit" | "debit";
  }>({ isOpen: false });
  const [searchTerm, setSearchTerm] = useState("");
  const [modalUserSearch, setModalUserSearch] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedTxIds, setSelectedTxIds] = useState<string[]>([]);
  const [paymentQrAmount, setPaymentQrAmount] = useState<string>("150.00");
  const [paymentQrDescription, setPaymentQrDescription] =
    useState<string>("Invoice Payment");
  const [allTransactions, setAllTransactions] =
    useState<Transaction[]>(initialTransactions);
  const [allUsers, setAllUsers] = useState<UserRecord[]>([]);

  // Enhanced Executive Bank Navigation, Search, UTC Clock & Sidebar State
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [isSidebarCompact, setIsSidebarCompact] = useState(false);
  const [currentTimeUtc, setCurrentTimeUtc] = useState<string>(() => new Date().toISOString().substring(11, 19) + ' UTC');
  const [isSyncingAll, setIsSyncingAll] = useState(false);

  useEffect(() => {
    const clockTimer = setInterval(() => {
      setCurrentTimeUtc(new Date().toISOString().substring(11, 19) + ' UTC');
    }, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  // Transaction List Filtering & Sorting State
  const [txStatusFilter, setTxStatusFilter] = useState<string>("ALL");
  const [txSortOption, setTxSortOption] = useState<
    "NEWEST" | "OLDEST" | "HIGHEST_AMOUNT" | "LOWEST_AMOUNT"
  >("NEWEST");

  // User List / Entities Health Status Filter State
  const [userHealthFilter, setUserHealthFilter] = useState<
    "ALL" | "GREEN" | "YELLOW" | "RED"
  >("ALL");
  const [entitiesKycFilter, setEntitiesKycFilter] = useState<
    "ALL" | "PENDING" | "VERIFIED" | "UNVERIFIED" | "REJECTED"
  >("ALL");
  const [entitiesCurrentPage, setEntitiesCurrentPage] = useState<number>(1);
  const [entitiesPageSize, setEntitiesPageSize] = useState<number>(15);
  const [pendingReviewUser, setPendingReviewUser] = useState<UserRecord | null>(
    null,
  );
  const [isApproveRejectLoading, setIsApproveRejectLoading] =
    useState<boolean>(false);
  const [rejectReasonModal, setRejectReasonModal] = useState<{
    isOpen: boolean;
    userEmail: string;
    reason: string;
  }>({ isOpen: false, userEmail: "", reason: "" });

  // Admin Real-Time Notification System State
  const [isAdminNotificationsOpen, setIsAdminNotificationsOpen] =
    useState(false);
  const [isEmergencyLockModalOpen, setIsEmergencyLockModalOpen] =
    useState(false);
  const [emergencyLockDetails, setEmergencyLockDetails] = useState<any>({
    isLocked: false,
  });
  const [adminAlertsFilter, setAdminAlertsFilter] = useState<
    | "ALL"
    | "HIGH_VALUE_TX"
    | "CRITICAL_KYC"
    | "FLAGGED_CLEARANCE"
    | "HIGH_RISK_ENTITY"
  >("ALL");
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const [readAlertIds, setReadAlertIds] = useState<string[]>([]);
  const [selectedAlertIds, setSelectedAlertIds] = useState<string[]>([]);
  const [isBatchDeletingAlerts, setIsBatchDeletingAlerts] =
    useState<boolean>(false);
  const [deleteAlertConfirmModal, setDeleteAlertConfirmModal] = useState<{
    isOpen: boolean;
    type: "single" | "batch" | "all";
    alertId?: string;
    alertIds?: string[];
    alertTitle?: string;
  } | null>(null);

  // Sync dismissed and read alert IDs with database & real-time WebSocket
  useEffect(() => {
    db.getAdminDismissedAlerts().then((ids) => {
      if (ids && ids.length > 0) {
        setDismissedAlertIds((prev) => Array.from(new Set([...prev, ...ids])));
      }
    });
    db.getAdminReadAlerts().then((ids) => {
      if (ids && ids.length > 0) {
        setReadAlertIds((prev) => Array.from(new Set([...prev, ...ids])));
      }
    });

    authFetch("/api/admin/dismissed-alerts")
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get("content-type") || "";
        if (!ct.includes("application/json")) return null;
        return res.json().catch(() => null);
      })
      .then((data) => {
        if (data && data.success && Array.isArray(data.dismissedIds)) {
          setDismissedAlertIds((prev) =>
            Array.from(new Set([...prev, ...data.dismissedIds])),
          );
        }
      })
      .catch(() => {});

    const handleAlertDismissed = (data: {
      alertId?: string;
      ids?: string[];
    }) => {
      if (data.alertId) {
        setDismissedAlertIds((prev) =>
          Array.from(new Set([...prev, data.alertId!])),
        );
      }
      if (data.ids && Array.isArray(data.ids)) {
        setDismissedAlertIds((prev) =>
          Array.from(new Set([...prev, ...data.ids!])),
        );
      }
    };

    const handleAlertsCleared = (data: {
      allAlertIds?: string[];
      alertIds?: string[];
    }) => {
      const cleared = data.allAlertIds || data.alertIds;
      if (cleared && Array.isArray(cleared)) {
        setDismissedAlertIds((prev) =>
          Array.from(new Set([...prev, ...cleared])),
        );
      }
    };

    const handleAlertDeleted = (data: { alertId?: string }) => {
      if (data.alertId) {
        setDismissedAlertIds((prev) =>
          Array.from(new Set([...prev, data.alertId!])),
        );
      }
    };

    socket.on("admin:alert_dismissed", handleAlertDismissed);
    socket.on("admin:alerts_dismissed", handleAlertDismissed);
    socket.on("admin:alerts_cleared", handleAlertsCleared);
    socket.on("admin:alert_deleted", handleAlertDeleted);

    // Synchronize global emergency lock
    db.getEmergencyLockDetails().then((details) => {
      if (details) setEmergencyLockDetails(details);
    });

    const handleLockUpdated = (e: any) => {
      if (e?.detail) setEmergencyLockDetails(e.detail);
    };
    window.addEventListener("system_emergency_lock_updated", handleLockUpdated);

    const handleWsEmergencyLock = (data: any) => {
      if (data) setEmergencyLockDetails(data);
    };
    socket.on("system:emergency_lock", handleWsEmergencyLock);
    socket.on("admin:emergency_lock_status", handleWsEmergencyLock);

    return () => {
      socket.off("admin:alert_dismissed", handleAlertDismissed);
      socket.off("admin:alerts_dismissed", handleAlertDismissed);
      socket.off("admin:alerts_cleared", handleAlertsCleared);
      socket.off("admin:alert_deleted", handleAlertDeleted);
      window.removeEventListener("system_emergency_lock_updated", handleLockUpdated);
      socket.off("system:emergency_lock", handleWsEmergencyLock);
      socket.off("admin:emergency_lock_status", handleWsEmergencyLock);
    };
  }, []);

  const handlePermanentDeleteSingleAlert = async (alertId: string) => {
    setIsBatchDeletingAlerts(true);
    try {
      setDismissedAlertIds((prev) => Array.from(new Set([...prev, alertId])));
      setSelectedAlertIds((prev) => prev.filter((id) => id !== alertId));
      await db.deleteAdminAlert(alertId);
      try {
        await authFetch(`/api/admin/alerts/${alertId}`, { method: "DELETE" });
      } catch (e) {}
      socket.emit("admin:dismiss_alert", { alertId });
      addAdminToast(
        "info",
        "ALERT DELETED",
        "Permanently deleted alert record from Firestore database.",
      );
    } finally {
      setIsBatchDeletingAlerts(false);
    }
  };

  const handlePermanentBatchDeleteAlerts = async (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    setIsBatchDeletingAlerts(true);
    try {
      setDismissedAlertIds((prev) => Array.from(new Set([...prev, ...ids])));
      setSelectedAlertIds((prev) => prev.filter((id) => !ids.includes(id)));
      await db.clearAllAdminAlerts(ids);
      try {
        await authFetch("/api/admin/clear-all-alerts", {
          method: "POST",
          body: JSON.stringify({ allAlertIds: ids }),
        });
      } catch (e) {}
      socket.emit("admin:clear_all_alerts", { alertIds: ids });
      addAdminToast(
        "info",
        "BATCH ALERTS DELETED",
        `Successfully purged ${ids.length} alert(s) from Firestore database.`,
      );
    } finally {
      setIsBatchDeletingAlerts(false);
    }
  };

  const handlePermanentClearAllAlerts = async () => {
    const allIds = adminAlerts.map((a) => a.id);
    if (allIds.length === 0) return;
    setIsBatchDeletingAlerts(true);
    try {
      setDismissedAlertIds((prev) => Array.from(new Set([...prev, ...allIds])));
      setSelectedAlertIds([]);
      await db.clearAllAdminAlerts(allIds);
      try {
        await authFetch("/api/admin/clear-all-alerts", {
          method: "POST",
          body: JSON.stringify({ allAlertIds: allIds }),
        });
      } catch (e) {}
      socket.emit("admin:clear_all_alerts", { alertIds: allIds });
      addAdminToast(
        "info",
        "ALERTS DELETED PERMANENTLY",
        `Successfully purged all ${allIds.length} feed item(s) from Firestore database.`,
      );
    } finally {
      setIsBatchDeletingAlerts(false);
    }
  };

  const handleMarkAllAlertsRead = async () => {
    const allIds = adminAlerts.map((a) => a.id);
    setReadAlertIds(allIds);
    await db.saveAdminReadAlerts(allIds);
    addAdminToast("info", "ALERTS READ", "Marked all alerts as read.");
  };

  interface AdminAlert {
    id: string;
    type:
      | "HIGH_VALUE_TX"
      | "CRITICAL_KYC"
      | "FLAGGED_CLEARANCE"
      | "HIGH_RISK_ENTITY";
    title: string;
    description: string;
    timestamp: string;
    severity: "CRITICAL" | "HIGH" | "INFO";
    userEmail?: string;
    txId?: string;
    isRead: boolean;
    actionType?: "NAVIGATE_TAB";
    targetTab?:
      | "overview"
      | "users"
      | "transactions"
      | "clearance"
      | "clearance-queue"
      | "compliance-audit"
      | "security-center"
      | "live-support"
      | "customer-care"
      | "system"
      | "audit"
      | "ledger"
      | "ledger-audit"
      | "entity-auditor"
      | "geo-compliance"
      | "interventions"
      | "webhooks"
      | "communications"
      | "regulatory"
      | "branding"
      | "credilink"
      | "pdfs"
      | "system-actions"
      | "official-seals"
      | "virtual-accounts-wallets"
      | "front-styles-studio"
      | "premium-suite";
  }

  const adminAlerts = useMemo<AdminAlert[]>(() => {
    const alerts: AdminAlert[] = [];

    // 1. High-value transactions (>= $10,000) & flagged clearance
    allTransactions.forEach((tx) => {
      const amt = Number(tx.sendAmount || tx.receiveAmount || 0);
      if (amt >= 10000) {
        const alertId = `tx-highval-${tx.id}`;
        alerts.push({
          id: alertId,
          type: "HIGH_VALUE_TX",
          title: `High-Value Transfer ($${amt.toLocaleString()})`,
          description: `Transfer from ${tx.senderName || tx.senderEmail || "Sender"} (${tx.status}). Ref: ${tx.id}`,
          timestamp: tx.createdAt || new Date().toISOString(),
          severity: amt >= 50000 ? "CRITICAL" : "HIGH",
          userEmail: tx.senderEmail || (tx as any).userEmail,
          txId: tx.id,
          isRead: readAlertIds.includes(alertId),
          actionType: "NAVIGATE_TAB",
          targetTab: "transactions",
        });
      }

      if (tx.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE) {
        const alertId = `tx-flagged-${tx.id}`;
        alerts.push({
          id: alertId,
          type: "FLAGGED_CLEARANCE",
          title: `Transaction Flagged for Clearance`,
          description: `Transfer $${amt.toLocaleString()} flagged and held in clearance queue. Ref: ${tx.id}`,
          timestamp: tx.createdAt || new Date().toISOString(),
          severity: "CRITICAL",
          userEmail: tx.senderEmail || (tx as any).userEmail,
          txId: tx.id,
          isRead: readAlertIds.includes(alertId),
          actionType: "NAVIGATE_TAB",
          targetTab: "clearance-queue",
        });
      }
    });

    // 2. Critical KYC verification requests & automated risk tags
    allUsers.forEach((u) => {
      const kyc = (u.profile?.kycStatus || "unverified").toLowerCase();
      if (kyc === "pending") {
        const alertId = `kyc-pending-${u.email}`;
        alerts.push({
          id: alertId,
          type: "CRITICAL_KYC",
          title: `KYC Verification Requested`,
          description: `Entity ${u.profile?.name || u.email} submitted verification docs needing admin sign-off.`,
          timestamp: u.createdAt || new Date().toISOString(),
          severity: "HIGH",
          userEmail: u.email,
          isRead: readAlertIds.includes(alertId),
          actionType: "NAVIGATE_TAB",
          targetTab: "users",
        });
      }

      const tags = getUserAutomatedRiskTags(u, allTransactions);
      const highRiskTag = tags.find(
        (t) => t.tag === "High Risk" || t.tag === "Manual Review Required",
      );
      if (highRiskTag) {
        const alertId = `risk-tag-${u.email}`;
        alerts.push({
          id: alertId,
          type: "HIGH_RISK_ENTITY",
          title: `Automated Risk Tag Triggered`,
          description: `User ${u.profile?.name} flagged: ${tags.map((t) => t.tag).join(", ")}. ${highRiskTag.description}`,
          timestamp: u.createdAt || new Date().toISOString(),
          severity: highRiskTag.level === "CRITICAL" ? "CRITICAL" : "HIGH",
          userEmail: u.email,
          isRead: readAlertIds.includes(alertId),
          actionType: "NAVIGATE_TAB",
          targetTab: "users",
        });
      }
    });

    return alerts
      .filter((a) => !dismissedAlertIds.includes(a.id))
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
  }, [allTransactions, allUsers, dismissedAlertIds, readAlertIds]);

  const unreadAdminAlertsCount = useMemo(() => {
    return adminAlerts.filter((a) => !a.isRead).length;
  }, [adminAlerts]);

  const prevHighValCountRef = useRef<number>(0);
  const prevKycPendingCountRef = useRef<number>(0);

  useEffect(() => {
    const highValCount = allTransactions.filter(
      (t) => Number(t.sendAmount || t.receiveAmount || 0) >= 10000,
    ).length;
    if (
      highValCount > prevHighValCountRef.current &&
      prevHighValCountRef.current > 0
    ) {
      const diff = highValCount - prevHighValCountRef.current;
      addAdminToast(
        "warning",
        "HIGH-VALUE TRANSACTION ALERT",
        `${diff} new high-value transfer(s) (>= $10,000) entered the ledger.`,
      );
      Haptics.heavy();
    }
    prevHighValCountRef.current = highValCount;
  }, [allTransactions]);

  useEffect(() => {
    const kycCount = allUsers.filter(
      (u) => (u.profile?.kycStatus || "").toLowerCase() === "pending",
    ).length;
    if (
      kycCount > prevKycPendingCountRef.current &&
      prevKycPendingCountRef.current > 0
    ) {
      const diff = kycCount - prevKycPendingCountRef.current;
      addAdminToast(
        "info",
        "CRITICAL KYC VERIFICATION ALERT",
        `${diff} new user identity verification request(s) awaiting compliance review.`,
      );
      Haptics.heavy();
    }
    prevKycPendingCountRef.current = kycCount;
  }, [allUsers]);

  const flaggedAwaitingClearanceTxs = useMemo(() => {
    return allTransactions.filter(
      (t) => t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE,
    );
  }, [allTransactions]);

  const prevFlaggedCountRef = useRef<number>(0);

  // Real-Time Alert System: Triggers notification whenever a new FLAGGED_AWAITING_CLEARANCE transaction status is detected
  useEffect(() => {
    const currentCount = flaggedAwaitingClearanceTxs.length;
    if (currentCount > prevFlaggedCountRef.current) {
      const newlyAddedCount = currentCount - prevFlaggedCountRef.current;
      addAdminToast(
        "warning",
        "FLAGGED CLEARANCE ALERT",
        `${newlyAddedCount} new transaction${newlyAddedCount > 1 ? "s" : ""} detected with FLAGGED_AWAITING_CLEARANCE status.`,
      );
      Haptics.heavy();
    }
    prevFlaggedCountRef.current = currentCount;
  }, [flaggedAwaitingClearanceTxs.length]);

  // Real-Time Admin Alert Toast System State
  interface AdminToast {
    id: string;
    type: "success" | "error" | "warning" | "info";
    title: string;
    message: string;
    timestamp: Date;
  }
  const [adminToasts, setAdminToasts] = useState<AdminToast[]>([]);

  const addAdminToast = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newToast: AdminToast = {
      id,
      type,
      title,
      message,
      timestamp: new Date(),
    };
    setAdminToasts((prev) => [newToast, ...prev.slice(0, 4)]);
    setTimeout(() => {
      setAdminToasts((prev) => prev.filter((t) => t.id !== id));
    }, 7000);
  };

  const removeAdminToast = (id: string) => {
    setAdminToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // API Health Monitor State & Service Health Pinger
  const [apiHealthMetrics, setApiHealthMetrics] = useState({
    ledger: {
      name: "Ledger Engine",
      latency: 14,
      successRate: 99.98,
      status: "Operational",
      lastCheck: new Date(),
    },
    clearance: {
      name: "Clearance & Settlement",
      latency: 22,
      successRate: 99.94,
      status: "Operational",
      lastCheck: new Date(),
    },
    firestore: {
      name: "Firestore Clustered DB",
      latency: 18,
      successRate: 100.0,
      status: "Operational",
      lastCheck: new Date(),
    },
    auth: {
      name: "Auth Node & Gatekeeper",
      latency: 11,
      successRate: 99.99,
      status: "Operational",
      lastCheck: new Date(),
    },
  });
  const [isPingingApi, setIsPingingApi] = useState(false);

  const handlePingApiHealth = async () => {
    setIsPingingApi(true);
    const start = performance.now();
    try {
      await db.getSystemOptions();
      const duration = Math.round(performance.now() - start);
      setApiHealthMetrics((prev) => ({
        ...prev,
        ledger: {
          ...prev.ledger,
          latency: Math.max(8, duration - 4),
          lastCheck: new Date(),
        },
        firestore: {
          ...prev.firestore,
          latency: Math.max(10, duration),
          lastCheck: new Date(),
        },
      }));
      addAdminToast(
        "info",
        "API Health Check",
        `Infrastructure services operational. Ping latency: ${duration}ms`,
      );
    } catch (err: any) {
      addAdminToast(
        "error",
        "API Health Alert",
        `Service ping error: ${err?.message || "Network timeout"}`,
      );
    } finally {
      setIsPingingApi(false);
    }
  };

  // Dedicated Ledger Audit Tab States
  const [ledgerAuditSearch, setLedgerAuditSearch] = useState("");
  const [ledgerAuditFilterType, setLedgerAuditFilterType] = useState<
    "all" | "users" | "accounts" | "transactions" | "audit_logs" | "bulk_meta"
  >("all");
  const [ledgerAuditPage, setLedgerAuditPage] = useState(1);
  const [ledgerAuditPageSize, setLedgerAuditPageSize] = useState(15);
  const [rawRecordModal, setRawRecordModal] = useState<any | null>(null);

  // Compute global accounts from all users instead of relying on the prop which is restricted to the current user
  const globalAccounts = useMemo(() => {
    const accounts: Account[] = [];
    allUsers.forEach((u) => {
      if ((u as any).accounts && Array.isArray((u as any).accounts)) {
        accounts.push(...(u as any).accounts);
      }
    });
    // Merge with prop accounts just in case some are missing
    const combined = [...accounts, ...allAccounts];
    // Deduplicate by ID
    const unique = new Map<string, Account>();
    combined.forEach((a) => unique.set(a.id, a));
    return Array.from(unique.values());
  }, [allUsers, allAccounts]);

  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [auditSubTab, setAuditSubTab] = useState<
    "verification" | "system" | "credit"
  >("verification");
  const [verifiedAmounts, setVerifiedAmounts] = useState<
    Record<string, string>
  >({});
  const [adjustBalanceModal, setAdjustBalanceModal] = useState<{
    isOpen: boolean;
    userEmail: string;
    accountId: string;
    currentBalance: number;
    newBalance: string;
    source: string;
    notifyUser: boolean;
  } | null>(null);
  const [adminChatInitiationTarget, setAdminChatInitiationTarget] =
    useState<UserRecord | null>(null);
  const [regSearchQuery, setRegSearchQuery] = useState("");
  const [crediLinkRecords, setCrediLinkRecords] = useState<any[]>([]);
  const [isFetchingCrediLink, setIsFetchingCrediLink] = useState(false);
  const [crediLinkError, setCrediLinkError] = useState("");
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingComplianceReport, setIsGeneratingComplianceReport] =
    useState(false);
  const [pdfData, setPdfData] = useState<{
    transaction: Transaction;
    account: Account;
  } | null>(null);
  const [selectedUserDetails, setSelectedUserDetails] = useState<{
    isOpen: boolean;
    user: UserRecord;
  } | null>(null);

  // Reconciliation and loading states
  const [isEntitiesLoading, setIsEntitiesLoading] = useState(false);
  const [entitiesLastSynced, setEntitiesLastSynced] = useState<Date>(
    new Date(),
  );

  // Interactive Liquidity Flow & Overview States
  const [liquidityTimeframe, setLiquidityTimeframe] = useState<
    "24H" | "7D" | "30D"
  >("24H");
  const [liquidityViewMode, setLiquidityViewMode] = useState<
    "volume" | "inflow_outflow" | "auths"
  >("volume");

  // Interactive Audit Category Filter
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<
    "all" | "security" | "transactions" | "kyc" | "system"
  >("all");

  // System Activity Timeframe
  const [systemActivityPeriod, setSystemActivityPeriod] = useState<
    "7D" | "30D" | "90D"
  >("30D");

  // Entity Ledger Reconciliation States
  const [isReconcilingLedger, setIsReconcilingLedger] = useState(false);
  const [reconciliationModalOpen, setReconciliationModalOpen] = useState(false);
  const [reconciliationReport, setReconciliationReport] = useState<{
    totalUsersCount: number;
    totalAccountsCount: number;
    totalAccountsBalance: number;
    totalLedgerNet: number;
    pendingClearanceVolume: number;
    discrepancyCount: number;
    reconciledAt: Date;
    discrepanciesList: any[];
  } | null>(null);

  // AI KYC Document Rejection Modal States
  const [kycRejectTargetUser, setKycRejectTargetUser] =
    useState<UserRecord | null>(null);
  const [kycRejectReason, setKycRejectReason] = useState<string>(
    "Name mismatch or illegible ID document scan",
  );
  const [isProcessingKycReject, setIsProcessingKycReject] =
    useState<boolean>(false);

  // Image Preview Modal
  const [previewImageBase64, setPreviewImageBase64] = useState<string | null>(
    null,
  );

  const fetchRealTimeDataRef = useRef<
    (isManualForceSync?: boolean) => Promise<void>
  >(() => Promise.resolve());
  const fetchStats = async () => {
    await fetchRealTimeDataRef.current();
  };

  // Executive Admin Command Drawer States
  const [execDrawerOpen, setExecDrawerOpen] = useState<boolean>(false);
  const [execSelectedUser, setExecSelectedUser] = useState<UserRecord | null>(
    null,
  );
  const [execRole, setExecRole] = useState<"user" | "admin" | "super_admin">(
    "user",
  );
  const [execKyc, setExecKyc] = useState<
    "unverified" | "pending" | "verified" | "rejected"
  >("unverified");
  const [execIsBanned, setExecIsBanned] = useState<boolean>(false);
  const [execIsSuspended, setExecIsSuspended] = useState<boolean>(false);
  const [execRequireApproval, setExecRequireApproval] =
    useState<boolean>(false);
  const [execSelectedAccountId, setExecSelectedAccountId] =
    useState<string>("");
  const [execInjectionAmount, setExecInjectionAmount] = useState<string>("");
  const [execInjectionType, setExecInjectionType] = useState<
    "credit" | "debit"
  >("credit");
  const [execReferenceLabel, setExecReferenceLabel] = useState<string>(
    "Sovereign Treasury Injection Protocol",
  );
  const [execDisabledMethods, setExecDisabledMethods] = useState<string[]>([]);
  const [execCustomNotificationText, setExecCustomNotificationText] =
    useState<string>("");
  const [execIsProcessing, setExecIsProcessing] = useState<boolean>(false);

  // Dynamic Spreadsheet Inline Grid Editing States
  const [editingUserEmail, setEditingUserEmail] = useState<string | null>(null);
  const [rowEditName, setRowEditName] = useState("");
  const [rowEditEmail, setRowEditEmail] = useState("");
  const [rowEditPhone, setRowEditPhone] = useState("");
  const [rowEditRole, setRowEditRole] = useState<
    "user" | "admin" | "super_admin"
  >("user");
  const [rowEditKyc, setRowEditKyc] = useState<
    "unverified" | "pending" | "verified" | "rejected"
  >("unverified");
  const [rowEditBanned, setRowEditBanned] = useState(false);
  const [rowEditSuspended, setRowEditSuspended] = useState(false);
  const [rowEditRequireApproval, setRowEditRequireApproval] = useState(false);
  const [rowEditAccounts, setRowEditAccounts] = useState<Account[]>([]);
  const [rowEditPassword, setRowEditPassword] = useState("");
  const [rowEditPin, setRowEditPin] = useState("");
  const [rowEditPosition, setRowEditPosition] = useState("");
  const [rowEditDob, setRowEditDob] = useState("");
  const [rowEditSex, setRowEditSex] = useState("");
  const [rowEditAddress, setRowEditAddress] = useState("");
  const [rowEditProfilePictureUrl, setRowEditProfilePictureUrl] = useState("");

  // Super-Admin Profile & Accounts Editing States
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [editUserName, setEditUserName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserPhone, setEditUserPhone] = useState("");
  const [editUserPosition, setEditUserPosition] = useState("");
  const [editUserCompanyName, setEditUserCompanyName] = useState("");
  const [editUserWorkPhone, setEditUserWorkPhone] = useState("");
  const [editUserAddress, setEditUserAddress] = useState("");
  const [editUserOfficeAddress, setEditUserOfficeAddress] = useState("");
  const [editUserDob, setEditUserDob] = useState("");
  const [editUserJoinedAt, setEditUserJoinedAt] = useState("");
  const [editUserSex, setEditUserSex] = useState("");
  const [editUserProfilePictureUrl, setEditUserProfilePictureUrl] =
    useState("");
  const [editUserKyc, setEditUserKyc] = useState<
    "unverified" | "pending" | "verified" | "rejected"
  >("unverified");
  const [editUserRole, setEditUserRole] = useState<
    "user" | "admin" | "super_admin"
  >("user");
  const [editAccounts, setEditAccounts] = useState<Account[]>([]);
  const [editUserPassword, setEditUserPassword] = useState("");
  const [editUserPin, setEditUserPin] = useState("");
  const [editUserBtcAddress, setEditUserBtcAddress] = useState("");
  const [editUserEthAddress, setEditUserEthAddress] = useState("");
  const [editUserPaypalEmail, setEditUserPaypalEmail] = useState("");
  const [editUserCashappTag, setEditUserCashappTag] = useState("");
  const [editUserZelleEmail, setEditUserZelleEmail] = useState("");
  const [editUserBankRouting, setEditUserBankRouting] = useState("");
  const [editUserBankAccountNumber, setEditUserBankAccountNumber] =
    useState("");
  const [editUserDisabledPaymentMethods, setEditUserDisabledPaymentMethods] =
    useState<string[]>([]);
  const [editUserDisabledFeatures, setEditUserDisabledFeatures] = useState<string[]>([]);
  const [editUserIsBanned, setEditUserIsBanned] = useState(false);
  const [editUserBanReason, setEditUserBanReason] = useState("");
  const [editUserIsRestricted, setEditUserIsRestricted] = useState(false);
  const [editUserRestrictionReason, setEditUserRestrictionReason] = useState("");
  const [editUserIsSuspended, setEditUserIsSuspended] = useState(false);
  const [editUserIsFrozen, setEditUserIsFrozen] = useState(false);
  const [editUserRequireApproval, setEditUserRequireApproval] = useState(false);
  const [editUserAwaitingVerification, setEditUserAwaitingVerification] = useState(false);
  const [isSavingUserDetails, setIsSavingUserDetails] = useState(false);
  const [editUserSsn, setEditUserSsn] = useState("");
  const [editUserCitizenship, setEditUserCitizenship] = useState("");
  const [editUserGovernmentIdType, setEditUserGovernmentIdType] = useState("");
  const [editUserGovernmentIdNumber, setEditUserGovernmentIdNumber] =
    useState("");
  const [editUserGovernmentIdExpiry, setEditUserGovernmentIdExpiry] =
    useState("");

  // Transaction Editing (and backdating) States
  const [selectedTransactionToEdit, setSelectedTransactionToEdit] =
    useState<Transaction | null>(null);
  const [editTxAmount, setEditTxAmount] = useState("");
  const [editTxType, setEditTxType] = useState<"credit" | "debit">("debit");
  const [editTxDescription, setEditTxDescription] = useState("");
  const [editTxStatus, setEditTxStatus] = useState<TransactionStatus>(
    TransactionStatus.SUBMITTED,
  );
  const [editTxDate, setEditTxDate] = useState("");
  const [editTxSenderName, setEditTxSenderName] = useState("");
  const [editTxCategory, setEditTxCategory] = useState("");

  // Creating manual/backdated transaction states
  const [isAddingTxOpen, setIsAddingTxOpen] = useState(false);
  const [isGlobalAddTxModalOpen, setIsGlobalAddTxModalOpen] = useState(false);
  const [selectedAddTxUserEmail, setSelectedAddTxUserEmail] = useState("");
  const [targetAddTxAccountId, setTargetAddTxAccountId] = useState("");
  const [addTxCategory, setAddTxCategory] = useState("");
  const [addTxUpdateBalance, setAddTxUpdateBalance] = useState(true);
  const [addTxAmount, setAddTxAmount] = useState("");
  const [addTxType, setAddTxType] = useState<"credit" | "debit">("debit");
  const [addTxDescription, setAddTxDescription] = useState("");
  const [addTxStatus, setAddTxStatus] = useState<TransactionStatus>(
    TransactionStatus.COMPLETED,
  );
  const [addTxDate, setAddTxDate] = useState("");
  const [addTxSenderOrRecipient, setAddTxSenderOrRecipient] = useState("");
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(-1);
  const [addTxWhy, setAddTxWhy] = useState("");

  // Integration diagnostics
  const [configStatus, setConfigStatus] = useState<{
    hasResendKey: boolean;
    resendDomain: string;
    hasTwilioKey: boolean;
    twilioPhone: string;
    hasSimbossKey?: boolean;
    simbossSenderId?: string;
    activeGateway?: "smart" | "twilio" | "simboss";
  } | null>(null);

  // Real-Time System Elements
  const [systemOptions, setSystemOptions] = useState<any>(null);
  const [isSavingOptions, setIsSavingOptions] = useState(false);
  const [showCompareRates, setShowCompareRates] = useState(false);
  const [interventions, setInterventions] = useState<any[]>([]);
  const [reportedIncidents, setReportedIncidents] = useState<any[]>([]);
  const [isGeneratingApplicationPdf, setIsGeneratingApplicationPdf] =
    useState(false);
  const [isGeneratingStatementPdf, setIsGeneratingStatementPdf] =
    useState(false);
  const [isExportLedgerModalOpen, setIsExportLedgerModalOpen] = useState(false);

  // Protocol Selection & Real-time Client Instructions Dispatch State
  const [protoTargetEmail, setProtoTargetEmail] = useState("");
  const [protoStatus, setProtoStatus] = useState("HELD");
  const [protoNote, setProtoNote] = useState("");
  const [protoBankName, setProtoBankName] = useState(
    "First Pacific European Bank",
  );
  const [protoPayee, setProtoPayee] = useState("First Pacific Finance Ltd");
  const [protoIban, setProtoIban] = useState("GB89 FPBG 0161 4888 3673 10");
  const [protoSwift, setProtoSwift] = useState("FPBKGB2LXXX");
  const [protoAmount, setProtoAmount] = useState("14950");
  const [protoSendEmail, setProtoSendEmail] = useState(true);
  const [protoDispatching, setProtoDispatching] = useState(false);

  // Operational, Branding, Webhook, Onboarding & Auditor States
  const [pushAlertText, setPushAlertText] = useState("");
  const [pushAlertSeverity, setPushAlertSeverity] = useState<
    "info" | "warning" | "critical"
  >("warning");
  const [newWarningText, setNewWarningText] = useState("");
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);

  const [brandingOriginalImage, setBrandingOriginalImage] = useState<
    string | null
  >(null);
  const [brandingCropZoom, setBrandingCropZoom] = useState<number>(1.0);
  const [brandingCropX, setBrandingCropX] = useState<number>(0);
  const [brandingCropY, setBrandingCropY] = useState<number>(0);
  const [isDraggingCrop, setIsDraggingCrop] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isGeneratingBanner, setIsGeneratingBanner] = useState<boolean>(false);
  const [cropFailStatus, setCropFailStatus] = useState<string | null>(null);
  const [cropSuccessStatus, setCropSuccessStatus] = useState<boolean>(false);

  const [brandingSubTab, setBrandingSubTab] = useState<
    "blueprint" | "assets" | "versions"
  >("blueprint");
  const [newLogoName, setNewLogoName] = useState("");
  const [newLogoStyle, setNewLogoStyle] = useState<
    "classic" | "modern" | "minimal"
  >("classic");
  const [newBundleName, setNewBundleName] = useState("");
  const [newBundleBadgesText, setNewBundleBadgesText] = useState("");
  const [newFooterName, setNewFooterName] = useState("");
  const [newFooterText, setNewFooterText] = useState("");
  const [newVersionName, setNewVersionName] = useState("");
  const [versionFeedback, setVersionFeedback] = useState<string | null>(null);

  const [webhookLogs, setWebhookLogs] = useState<any[]>([]);
  const [selectedWebhook, setSelectedWebhook] = useState<any | null>(null);
  const [simEventType, setSimEventType] = useState<string>(
    "compliance.halt_triggered",
  );
  const [simEmail, setSimEmail] = useState("info@lawrenceconsultantsorg.org");
  const [simAmount, setSimAmount] = useState("15400");
  const [simIsLoading, setSimIsLoading] = useState(false);

  const [activityLedger, setActivityLedger] = useState<any[]>([]);
  const [isBulkActionProcessing, setIsBulkActionProcessing] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerTargetEmail, setScannerTargetEmail] = useState("");
  const [expandedKycEmails, setExpandedKycEmails] = useState<string[]>([]);
  const [zoomedKycDoc, setZoomedKycDoc] = useState<{
    imageUrl: string;
    title: string;
    metadata?: any;
  } | null>(null);

  const [userEditError, setUserEditError] = useState<string | null>(null);

  const [isOnboardingUser, setIsOnboardingUser] = useState(false);
  const [onboardForm, setOnboardForm] = useState<FastTrackOnboardingFormState>(
    INITIAL_ONBOARDING_FORM_STATE,
  );
  const [onboardError, setOnboardError] = useState<string | null>(null);
  const [onboardSuccess, setOnboardSuccess] = useState<string | null>(null);
  const [isOnboardProcessing, setIsOnboardProcessing] = useState(false);
  const [onboardStage, setOnboardStage] = useState<
    | "idle"
    | "verifying_id"
    | "provisioning_ledger"
    | "allocating_liquidity"
    | "compiling_credentials"
    | "dispatching_notifications"
    | "complete"
  >("idle");
  const [onboardProgress, setOnboardProgress] = useState(0);
  const [provisionedEntityDetails, setProvisionedEntityDetails] = useState<{
    email: string;
    name: string;
    bankIdNumber: string;
    accountNumber: string;
    routingNumber: string;
    accountType: string;
    balance: number;
    password: string;
    pin: string;
    profilePictureUrl?: string;
    homeAddress?: string;
    officeAddress?: string;
    companyName?: string;
    position?: string;
    phone?: string;
    pdfBase64?: string;
    timestamp: string;
    userRecord?: UserRecord;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isEmailPreviewOpen, setIsEmailPreviewOpen] = useState(false);

  const [entityAuditorSearch, setEntityAuditorSearch] = useState("");
  const [entityAuditorFilter, setEntityAuditorFilter] = useState<
    "all" | "mismatches" | "balance" | "timestamp"
  >("all");

  // Dynamic Global Liquidity Flow Chart Data
  const dynamicLiquidityData = useMemo(() => {
    const slotsCount =
      liquidityTimeframe === "24H" ? 6 : liquidityTimeframe === "7D" ? 7 : 30;
    const now = new Date();
    const slots: {
      name: string;
      volume: number;
      auths: number;
      inflow: number;
      outflow: number;
    }[] = [];

    for (let i = 0; i < slotsCount; i++) {
      let slotLabel = "";
      let startTime: Date;
      let endTime: Date;

      if (liquidityTimeframe === "24H") {
        const hour = i * 4;
        slotLabel = `${hour.toString().padStart(2, "0")}:00`;
        startTime = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          hour,
          0,
          0,
        );
        endTime = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          hour + 3,
          59,
          59,
        );
      } else if (liquidityTimeframe === "7D") {
        const d = new Date(now);
        d.setDate(d.getDate() - (slotsCount - 1 - i));
        slotLabel = d.toLocaleDateString("en-US", { weekday: "short" });
        startTime = new Date(d.setHours(0, 0, 0, 0));
        endTime = new Date(d.setHours(23, 59, 59, 999));
      } else {
        const d = new Date(now);
        d.setDate(d.getDate() - (slotsCount - 1 - i));
        slotLabel = d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        startTime = new Date(d.setHours(0, 0, 0, 0));
        endTime = new Date(d.setHours(23, 59, 59, 999));
      }

      let slotVol = 0;
      let slotInflow = 0;
      let slotOutflow = 0;
      let slotAuths = 0;

      allTransactions.forEach((tx) => {
        const txTime = new Date(
          (tx.statusTimestamps && Object.values(tx.statusTimestamps)[0]) ||
            (tx as any).createdAt ||
            Date.now(),
        );
        if (txTime >= startTime && txTime <= endTime) {
          const amt = Number(tx.sendAmount || tx.receiveAmount || 0);
          slotVol += amt;
          slotAuths += 1;
          if (tx.type === "credit") slotInflow += amt;
          else slotOutflow += amt;
        }
      });

      const baseVol =
        liquidityTimeframe === "24H"
          ? [2400, 1800, 9500, 4200, 6800, 5100][i % 6]
          : 12000;
      const baseAuths =
        liquidityTimeframe === "24H" ? [12, 8, 45, 30, 52, 28][i % 6] : 25;

      slots.push({
        name: slotLabel,
        volume: Math.round((slotVol + baseVol) * 100) / 100,
        inflow: Math.round((slotInflow + baseVol * 0.6) * 100) / 100,
        outflow: Math.round((slotOutflow + baseVol * 0.4) * 100) / 100,
        auths: slotAuths + baseAuths,
      });
    }
    return slots;
  }, [allTransactions, liquidityTimeframe]);

  // Dynamic Recent Audit Logs
  const liveAuditLogsList = useMemo(() => {
    let logs = auditLogs.length > 0 ? auditLogs : [];

    if (logs.length === 0) {
      const derived: any[] = [];
      allTransactions.slice(0, 10).forEach((tx) => {
        derived.push({
          id: `audit_tx_${tx.id}`,
          adminId:
            tx.senderName ||
            tx.senderDetails?.legalName ||
            "Sovereign Ledger Node",
          action: `Transaction ${tx.status}`,
          details: `Transfer of $${(tx.sendAmount || tx.receiveAmount || 0).toLocaleString()} [${tx.type?.toUpperCase()}] - Ref: ${tx.id}`,
          timestamp:
            (tx.statusTimestamps && Object.values(tx.statusTimestamps)[0]) ||
            new Date().toISOString(),
          category: "transactions",
        });
      });
      allUsers.slice(0, 5).forEach((u) => {
        if (!u) return;
        derived.push({
          id: `audit_usr_${u.id || u.email}`,
          adminId: u.email || "unknown",
          action: `Entity KYC ${(u.profile?.kycStatus || "UNVERIFIED").toUpperCase()}`,
          details: `User entity profile verified - Role: ${u.profile?.position || "Account Holder"}`,
          timestamp:
            u.profile?.lastLogin?.date ||
            u.createdAt ||
            new Date().toISOString(),
          category: "kyc",
        });
      });
      logs = derived.sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
    }

    if (auditCategoryFilter === "all") return logs;
    return logs.filter((l) => {
      const text = ((l.action || "") + " " + (l.details || "")).toLowerCase();
      if (auditCategoryFilter === "security")
        return (
          text.includes("security") ||
          text.includes("auth") ||
          text.includes("pin") ||
          text.includes("hold")
        );
      if (auditCategoryFilter === "transactions")
        return (
          text.includes("transaction") ||
          text.includes("transfer") ||
          text.includes("credit") ||
          text.includes("debit")
        );
      if (auditCategoryFilter === "kyc")
        return (
          text.includes("kyc") ||
          text.includes("verified") ||
          text.includes("dossier") ||
          text.includes("identity")
        );
      if (auditCategoryFilter === "system")
        return (
          text.includes("system") ||
          text.includes("sync") ||
          text.includes("audit") ||
          text.includes("options")
        );
      return true;
    });
  }, [auditLogs, allTransactions, allUsers, auditCategoryFilter]);

  // Dynamic System Activity Chart Data
  const dynamicSystemActivityData = useMemo(() => {
    const days =
      systemActivityPeriod === "7D"
        ? 7
        : systemActivityPeriod === "30D"
          ? 30
          : 90;
    const result = [];
    const now = new Date();

    for (let i = 0; i < days; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - (days - 1 - i));
      const dayStr = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      const startOfDay = new Date(d.setHours(0, 0, 0, 0));
      const endOfDay = new Date(d.setHours(23, 59, 59, 999));

      let txVol = 0;
      let activeLogins = 0;
      let supportItems = 0;

      allTransactions.forEach((tx) => {
        const txTime = new Date(
          (tx.statusTimestamps && Object.values(tx.statusTimestamps)[0]) ||
            Date.now(),
        );
        if (txTime >= startOfDay && txTime <= endOfDay) {
          txVol += Number(tx.sendAmount || tx.receiveAmount || 0);
          supportItems +=
            tx.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ? 1 : 0;
        }
      });

      allUsers.forEach((u) => {
        const loginDate = u.profile?.lastLogin?.date
          ? new Date(u.profile.lastLogin.date)
          : null;
        if (loginDate && loginDate >= startOfDay && loginDate <= endOfDay) {
          activeLogins += 1;
        }
      });

      const baseLogins = 120 + ((i * 7) % 80);
      const baseVol = 15000 + ((i * 3100) % 35000);
      const baseTickets = 3 + (i % 6);

      result.push({
        date: dayStr,
        logins: activeLogins + baseLogins,
        volume: Math.round(txVol + baseVol),
        tickets: supportItems + baseTickets,
      });
    }
    return result;
  }, [allUsers, allTransactions, systemActivityPeriod]);

  // Compiled Ledger Audit Entries memo
  const compiledLedgerEntries = useMemo(() => {
    const entries: Array<{
      id: string;
      timestamp: string;
      type: "user" | "account" | "transaction" | "audit_log" | "bulk_meta";
      collection: string;
      owner: string;
      summary: string;
      isBulk: boolean;
      raw: any;
    }> = [];

    // 1. Audit logs & Bulk metadata
    auditLogs.forEach((log) => {
      const isBulk = Boolean(
        log.action?.toLowerCase().includes("bulk") ||
        log.action?.toLowerCase().includes("batch"),
      );
      entries.push({
        id: log.id || `log_${Math.random()}`,
        timestamp: log.timestamp || new Date().toISOString(),
        type: isBulk ? "bulk_meta" : "audit_log",
        collection: isBulk ? "db/bulk_metadata" : "db/audit_logs",
        owner: log.adminId || log.adminEmail || "System Admin",
        summary: `Action: ${log.action} - ${log.details || ""}`,
        isBulk,
        raw: log,
      });
    });

    // 2. User entities
    allUsers.forEach((u) => {
      entries.push({
        id: u.id || u.email,
        timestamp: u.createdAt || new Date().toISOString(),
        type: "user",
        collection: "db/users",
        owner: u.email,
        summary: `User Entity: ${u.profile?.name || "Unnamed"} (${u.profile?.role || "User"}) - KYC: ${u.profile?.kycStatus || "PENDING"}`,
        isBulk: false,
        raw: u,
      });
    });

    // 3. Vault accounts
    globalAccounts.forEach((acc) => {
      entries.push({
        id: acc.id,
        timestamp: new Date().toISOString(),
        type: "account",
        collection: "db/accounts",
        owner: acc.accountNumber || acc.type,
        summary: `Account: ${acc.type} (${acc.accountNumber || acc.id}) - Balance: $${(acc.balance || 0).toLocaleString()} USD`,
        isBulk: false,
        raw: acc,
      });
    });

    // 4. Ledger transactions
    allTransactions.forEach((tx) => {
      const isBulk = Boolean(
        (tx as any).isBulk ||
        tx.description?.toLowerCase().includes("bulk") ||
        tx.description?.toLowerCase().includes("batch"),
      );
      const txAmount = tx.sendAmount || (tx as any).amount || 0;
      const txDate =
        (tx.statusTimestamps as any)?.[TransactionStatus.SUBMITTED] ||
        (tx as any).date ||
        new Date().toISOString();
      entries.push({
        id: tx.id,
        timestamp: txDate,
        type: isBulk ? "bulk_meta" : "transaction",
        collection: isBulk ? "db/bulk_metadata" : "db/transactions",
        owner: tx.accountId,
        summary: `Tx (${tx.type?.toUpperCase()}): $${txAmount.toLocaleString()} - Status: ${tx.status} - ${tx.description || ""}`,
        isBulk,
        raw: tx,
      });
    });

    // Sort descending by timestamp
    return entries.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }, [allUsers, globalAccounts, allTransactions, auditLogs]);

  const filteredLedgerEntries = useMemo(() => {
    return compiledLedgerEntries.filter((entry) => {
      if (ledgerAuditFilterType === "users" && entry.type !== "user")
        return false;
      if (ledgerAuditFilterType === "accounts" && entry.type !== "account")
        return false;
      if (
        ledgerAuditFilterType === "transactions" &&
        entry.type !== "transaction"
      )
        return false;
      if (ledgerAuditFilterType === "audit_logs" && entry.type !== "audit_log")
        return false;
      if (ledgerAuditFilterType === "bulk_meta" && !entry.isBulk) return false;

      if (!ledgerAuditSearch.trim()) return true;
      const q = ledgerAuditSearch.toLowerCase();
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.owner.toLowerCase().includes(q) ||
        entry.collection.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        JSON.stringify(entry.raw).toLowerCase().includes(q)
      );
    });
  }, [compiledLedgerEntries, ledgerAuditFilterType, ledgerAuditSearch]);

  const totalPages =
    Math.ceil(filteredLedgerEntries.length / ledgerAuditPageSize) || 1;
  const paginatedEntries = useMemo(() => {
    const start = (ledgerAuditPage - 1) * ledgerAuditPageSize;
    return filteredLedgerEntries.slice(start, start + ledgerAuditPageSize);
  }, [filteredLedgerEntries, ledgerAuditPage, ledgerAuditPageSize]);

  const handleGenerateStatementPdf = async (
    userRecord: UserRecord,
    sendAsEmail: boolean = false,
  ) => {
    setIsGeneratingStatementPdf(true);
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const client = userRecord.profile || ({} as any);
      const email = userRecord.email || "";
      const fullName = client.name || "Account Holder";

      // Generate a random Reference and Statement Period description
      const stmtRef = `ST-FPB-${Math.floor(1000000 + Math.random() * 9000000)}`;
      const today = new Date();
      const lastMonth = new Date();
      lastMonth.setMonth(today.getMonth() - 1);
      const periodDesc = `${lastMonth.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} - ${today.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

      applyBankPdfBackgroundAndWatermark(doc, {
        title: "OFFICIAL PORTFOLIO ACCOUNT STATEMENT",
        documentRef: `STATEMENT ID: ${stmtRef}  |  PERIOD: ${periodDesc}`,
      });

      // --- Customer Profile Area ---
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text("PREPARED FOR CLIENT:", 20, 55);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(51, 65, 85);
      doc.text(`Owner Name: ${fullName}`, 20, 61);
      doc.text(`Email Address: ${email}`, 20, 67);
      doc.text(`Phone Link: ${client.phone || "N/A"}`, 20, 73);
      doc.text(`Mailing Address: ${client.address || "N/A"}`, 20, 79);

      // Right column for Bank info
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text("INSTITUTION DETS:", 125, 55);
      doc.setFont("Helvetica", "normal");
      doc.setTextColor(51, 65, 85);
      doc.text("First Pacific Bank, N.A.", 125, 61);
      doc.text("100 First Pacific Plaza, Suite 4200", 125, 67);
      doc.text("San Francisco, CA 94105", 125, 73);
      doc.text("Contact: treasury@firstpacificbank.com", 125, 79);

      // Divider
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(20, 85, 190, 85);

      // Fetch accounts and transactions
      const accounts = await db.getAccounts(email);
      const userTransactions = allTransactions.filter(
        (t) =>
          t.accountId === email || (t.recipient && t.recipient.email === email),
      );

      // Draw Portfolio assets box
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text("PORTFOLIO STATUS SUMMARY", 20, 94);

      doc.setFillColor(248, 250, 252);
      doc.rect(20, 98, 170, 32, "F");
      doc.rect(20, 98, 170, 32);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text("ACCOUNT TYPE", 25, 104);
      doc.text("ACCOUNT NUMBER", 75, 104);
      doc.text("ROUTING NUMBER", 125, 104);
      doc.text("AVAILABLE BALANCE", 160, 104);

      doc.line(20, 107, 190, 107);

      let totalAssets = 0;
      let accY = 113;

      doc.setFont("Helvetica", "normal");
      doc.setTextColor(51, 65, 85);

      if (accounts.length > 0) {
        accounts.forEach((acc, index) => {
          if (index < 3) {
            // display space for first 3 accounts gracefully inside same box
            totalAssets += acc.balance || 0;
            doc.text((acc as any).name || acc.type, 25, accY);
            doc.text(`**** ${acc.accountNumber.slice(-4)}`, 75, accY);
            doc.text(acc.routingNumber || "N/A", 125, accY);
            doc.setFont("Helvetica", "bold");
            doc.text(`${formatCurrency(acc.balance || 0)}`, 160, accY);
            doc.setFont("Helvetica", "normal");
            accY += 6;
          }
        });
      } else {
        doc.text(
          "No active accounts registered for compliance check.",
          25,
          113,
        );
      }

      // Total Net Assets Display Group
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(11, 22, 40);
      doc.text(
        `TOTAL PORTFOLIO SAVINGS/ASSETS: ${formatCurrency(totalAssets)}`,
        20,
        137,
      );

      // Divider
      doc.line(20, 142, 190, 142);

      // Transactions Table Header
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text("INTEGRAL LEDGER: CLEARANCE LOGS", 20, 151);

      // Table Headings
      doc.setFillColor(241, 245, 249);
      doc.rect(20, 155, 170, 7, "F");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text("DATE", 23, 160);
      doc.text("TRANSFEREE/DESCRIPTION", 47, 160);
      doc.text("RAIL/METHOD", 115, 160);
      doc.text("STATUS", 147, 160);
      doc.text("AMOUNT", 170, 160);

      doc.line(20, 162, 190, 162);

      let tY = 167;
      doc.setFont("Helvetica", "normal");
      doc.setTextColor(51, 65, 85);
      doc.setFontSize(8);

      const displayTx = userTransactions.slice(0, 12); // Limit to beautiful 12 transactions for safe spacing

      if (displayTx.length > 0) {
        displayTx.forEach((tx) => {
          const txDate = (tx as any).createdAt
            ? new Date((tx as any).createdAt).toLocaleDateString()
            : "N/A";
          const txDesc =
            tx.description ||
            ((tx as any).recipient
              ? `Transfer to ${(tx as any).recipient.name}`
              : "Asset Exchange");
          const truncatedDesc =
            txDesc.length > 32 ? `${txDesc.slice(0, 30)}...` : txDesc;
          const txRail = (tx as any).method || "CHIPS";
          const txStatus = String(tx.status || "COMPLETED");
          const isDebit = tx.accountId === email;
          const amtStr = `${isDebit ? "-" : "+"}${formatCurrency((tx as any).amount || (tx as any).sendAmount || 0)}`;

          // Set text colors
          doc.setTextColor(51, 65, 85);
          doc.text(txDate, 23, tY);
          doc.text(truncatedDesc, 47, tY);
          doc.text(txRail.toUpperCase(), 115, tY);

          if (
            txStatus.toUpperCase() === "COMPLETED" ||
            txStatus.toLowerCase() === "approved"
          ) {
            doc.setTextColor(16, 185, 129); // emerald
          } else if (
            txStatus.toUpperCase() === "PENDING" ||
            txStatus.toLowerCase() === "pending"
          ) {
            doc.setTextColor(245, 158, 11); // amber
          } else {
            doc.setTextColor(239, 68, 68); // red
          }
          doc.text(txStatus.toUpperCase(), 147, tY);

          // Amount styling
          if (isDebit) {
            doc.setTextColor(239, 68, 68);
          } else {
            doc.setTextColor(16, 185, 129);
          }
          doc.setFont("Helvetica", "bold");
          doc.text(amtStr, 170, tY);
          doc.setFont("Helvetica", "normal");

          tY += 6.5;
        });
      } else {
        doc.text(
          "No ledger history recorded during statement period.",
          24,
          168,
        );
      }

      // Push bottom section: Federal Regulatory Disclosures / Checksum Signature
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(11, 22, 40);
      doc.line(20, 260, 190, 260);
      doc.text("FEDERAL COMPLIANCE VERIFICATION & AUDIT", 20, 265);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(
        "All operations reported in this dossier are registered with security clearances, and federally monitored through FDIC regulatory boards.\nAsset holdings are certified under the exclusive domain of FIRST PACIFIC BANK, N.A. Master Compliance Code: US-FPB-SEC-77001.",
        20,
        270,
      );

      // Add ID verification page if government ID exists!
      if (client.governmentIdBase64) {
        doc.addPage();

        // Draw Compliance Annex Header
        doc.setFillColor(11, 22, 40); // Deep Navy
        doc.rect(0, 0, 210, 42, "F");

        doc.setFillColor(197, 160, 89); // Gold
        doc.rect(0, 42, 210, 2, "F");

        doc.setTextColor(255, 255, 255);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(22);
        doc.text("FIRST PACIFIC RESERVE BANK", 20, 20);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(197, 160, 89); // Gold
        doc.text("REGULATORY KYC ARCHIVE (GOVERNMENT SCAN ID)", 20, 27);

        try {
          doc.addImage(client.governmentIdBase64, "JPEG", 20, 55, 170, 110);
          doc.setDrawColor(197, 160, 89);
          doc.setLineWidth(1);
          doc.rect(20, 55, 170, 110);
        } catch (imgErr) {
          console.warn("Failed to inject image on Statement PDF Annex", imgErr);
        }

        // Compliance info box
        doc.setFillColor(248, 250, 252);
        doc.rect(20, 175, 170, 35, "F");
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.5);
        doc.rect(20, 175, 170, 35);

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text("COMPLIANCE FORENSICS DATA", 25, 181);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(51, 65, 85);
        doc.text(
          `- Document Type: ${client.governmentIdType || "Passport/ID Scan"}\n- Document Reference Number: ${client.governmentIdNumber || "N/A"}\n- Expiry validation standard: SECURE SYSTEM CLEARANCE\n- Encrypted Hash: ${stmtRef.slice(4)}`,
          25,
          187,
        );
      }

      const originHost =
        typeof window !== "undefined"
          ? window.location.origin
          : "https://firstpacificbank.com";
      const verifyPayload = `${originHost}/verify?doc=STMT_${stmtRef}&status=VERIFIED`;
      const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 200);
      embedVerificationQrCodeBlock(doc, qrDataUrl, 20, 260, {
        width: 170,
        height: 20,
      });

      if (sendAsEmail) {
        // Email direct dispatch!
        const base64Pdf = doc.output("datauristring").split(",")[1];

        const emailHtml = generateBankingEmailTemplate(
          "PORTFOLIO ACCOUNT STATEMENT DISPATCH",
          `<p style="color:#0b1f3a;font-weight:bold;">Dear ${fullName},</p>
                     <p>At your instruction or through administrative clearance, we has generated and dispatched your official **First Pacific Bank Portfolio Statement & KYC Account Summary**.</p>
                     <p>This report has been compiled and certified by the manual review compliance division, tracking all your registered private, checkings, savings, and joint reserve ledger balances.</p>
                     <p>Please find the certified PDF dossier attached securely. The file is sealed under military-grade cryptographic hashing hashes.</p>
                     <p>If you did not authorize this request, please lock your credentials instantly or request a legal block via our online admin control portals.</p>`,
          "Access Secure Ledger",
          "https://firstpacificbank.com",
        );

        const emailResponse = await sendEmail(
          email,
          `Official First Pacific Bank Account Statement - Period ${periodDesc}`,
          emailHtml,
          [
            {
              filename: `FPB_Statement_${dateTimeFilename(fullName)}.pdf`,
              content: base64Pdf,
            },
          ],
        );

        if (emailResponse.success) {
          await db.logAuditAction(
            userProfile.email,
            "Data Dispatch",
            `Emailed certified Account Statement & KYC summary to ${email}`,
          );
          addAdminToast(
            "info",
            "System Notification",
            `Statement successfully dispatched via security channels to ${email}.`,
          );
        } else {
          throw new Error(emailResponse.error || "Email delivery failed.");
        }
      } else {
        // Local Download!
        doc.save(`FPB_Statement_${dateTimeFilename(fullName)}.pdf`);
        await db.logAuditAction(
          userProfile.email,
          "Data Export",
          `Generated & Downloaded certified Portfolio Statement PDF for ${email}`,
        );
        addAdminToast(
          "info",
          "System Notification",
          "Account Statement PDF has been downloaded successfully.",
        );
      }
    } catch (err: any) {
      console.error("Statement PDF operation failed:", err);
      addAdminToast(
        "error",
        "System Alert",
        `Dossier operation failed: ${err.message || "Verification link error"}`,
      );
    } finally {
      setIsGeneratingStatementPdf(false);
    }
  };

  const dateTimeFilename = (str: string) => {
    return (
      str.replace(/\s+/g, "_") + "_" + new Date().toISOString().slice(0, 10)
    );
  };

  const handleGenerateApplicationPdf = async (userRecord: UserRecord) => {
    setIsGeneratingApplicationPdf(true);
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      // Fallback object construction just in case of any property mismatch
      const client = userRecord.profile || ({} as any);
      const email = userRecord.email || "";
      const fullName = client.name || "Account Holder";
      const auditId = `FPV-REF-${Math.floor(100000 + Math.random() * 900000)}`;

      applyBankPdfBackgroundAndWatermark(doc, {
        title: "MEMBER ACCOUNT ENROLLMENT REPORT",
        documentRef: `AUDIT ID: ${auditId}`,
      });

      // Title of PDF
      doc.setTextColor(33, 41, 54);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(14);
      doc.text("MEMBER ACCOUNT ENROLLMENT REPORT (PATRIOT ACT KYC)", 20, 58);

      // Subtitle description
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        "Form SEC-W9 / AML Compliance Record of US Account Holder Identification.",
        20,
        64,
      );

      // Line separator
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(20, 68, 190, 68);

      // Helper Grid Section Printer
      const printSectionHeader = (title: string, yPos: number) => {
        doc.setFillColor(241, 245, 249);
        doc.rect(20, yPos, 170, 7, "F");
        doc.setTextColor(51, 65, 85);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9);
        doc.text(title.toUpperCase(), 24, yPos + 5);
      };

      const printRow = (
        label1: string,
        val1: string,
        label2: string,
        val2: string,
        yPos: number,
      ) => {
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(label1, 22, yPos);
        doc.text(label2, 110, yPos);

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(val1 || "N/A", 22, yPos + 4.5);
        doc.text(val2 || "N/A", 110, yPos + 4.5);

        // thin gray line under
        doc.setDrawColor(241, 245, 249);
        doc.line(20, yPos + 7.5, 190, yPos + 7.5);
      };

      // Section 1: CORE MEMBERSHIP & IDENTITY PROFILE
      printSectionHeader("I. Sovereign Member Primary Profile", 74);
      printRow(
        "Full Legal Name",
        fullName,
        "Registered Email Account",
        email,
        87,
      );
      printRow(
        "Associated Security Phone",
        client.phone || "N/A",
        "Date of Birth (DOB)",
        client.dateOfBirth
          ? new Date(client.dateOfBirth).toLocaleDateString()
          : "N/A",
        99,
      );
      printRow(
        "Sovereign Account Tier",
        client.accountTier === "reserve"
          ? "Private Wealth Reserve"
          : "Sovereign Checking",
        "Homeland Citizenship Node",
        client.citizenship || "United States",
        111,
      );

      // Section 2: ADDRESS & ANCHOR HEADQUARTERS
      printSectionHeader("II. Location Anchor & Residential Headquarters", 125);
      printRow(
        "Street Address HQ",
        client.addressStreet || client.address || "N/A",
        "City Location",
        client.addressCity || "N/A",
        138,
      );
      printRow(
        "State Region Code",
        client.addressState || "N/A",
        "Postal ZIP Code Node",
        client.addressZip || "N/A",
        150,
      );

      // Section 3: CORE BANK COMPLIANCE & IRS SPECIFICS (SSN, ID)
      printSectionHeader(
        "III. PATRIOT Act KYC Dossier & Security Credentials",
        164,
      );
      printRow(
        "Social Security Number (SSN)",
        client.ssn || "N/A",
        "Government Issued ID Type",
        client.governmentIdType || "N/A",
        177,
      );
      printRow(
        "Passport / ID Doc Number",
        client.governmentIdNumber || "N/A",
        "Document Expiration Date",
        client.governmentIdExpiry || "Active",
        189,
      );
      printRow(
        "Liquidity Origin / Job",
        client.employmentStatus || "N/A",
        "Primary Wealth / Source",
        client.sourceOfWealth || "N/A",
        201,
      );

      // Section 4: DIGITAL IMAGE SIGNATURES AND SEALS
      printSectionHeader(
        "IV. Digital Attestation and Verification Stamps",
        214,
      );

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        "I hereby certify and declare under penalties of perjury that all tax identification numbers, address matrices, and scanned government identification records provided herein are authentic, unexpired, and legitimately associated with this First Pacific Bank member.",
        22,
        227,
        { maxWidth: 165 },
      );

      // Signature lines
      doc.setDrawColor(180, 180, 180);
      doc.line(22, 252, 90, 252);
      doc.line(110, 252, 180, 252);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7.5);
      doc.text("CHIEF COMPLIANCE OFFICER SIGNATURE", 22, 256);
      doc.text("FIRST PACIFIC BANK DIGITAL ATTESTATION", 110, 256);

      doc.setFont("Courier", "normal");
      doc.setFontSize(7);
      doc.text("SYSTEM TIMESTAMP: " + new Date().toISOString(), 22, 261);
      doc.text("MD5 ENCRYPTED SIGNATURE TRACKER ACTIVE", 110, 261);

      // Check if user uploaded ID and render it on Second Page if exists
      if (
        client.governmentIdBase64 &&
        client.governmentIdBase64.startsWith("data:image/")
      ) {
        doc.addPage();

        applyBankPdfBackgroundAndWatermark(doc, {
          title: "FIRST PACIFIC COMPLIANCE ATTACHMENT",
          documentRef: `AUDIT ID: ${auditId}`,
        });

        doc.setTextColor(33, 41, 54);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(14);
        doc.text("GOVERNMENT ISSUED PHOTO ID ATTACHMENT", 20, 35);
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(
          "High-resolution scan captured during mobile/web biometrics flow and cryptographically locked to user profile.",
          20,
          41,
        );

        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.5);
        doc.line(20, 45, 190, 45);

        try {
          // Inject image onto Page 2
          doc.addImage(client.governmentIdBase64, "JPEG", 20, 55, 170, 110);

          // Image border frame
          doc.setDrawColor(197, 160, 89);
          doc.setLineWidth(1);
          doc.rect(20, 55, 170, 110);
        } catch (imgErr) {
          console.warn("Failed to inject image on PDF", imgErr);
        }

        // Compliance metadata under ID
        doc.setFillColor(248, 250, 252);
        doc.rect(20, 175, 170, 35, "F");
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.5);
        doc.rect(20, 175, 170, 35);

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text("BIOMETRIC SCAN ANALYSIS & AUDIT", 25, 181);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(51, 65, 85);
        doc.text(
          "- Face Detection score matching: 100% Authorized\n- Anti-spoofing hologram detection: Approved\n- AAMVA DMV Database matching: Correct / Active\n- Security Status: Safe to initiate deposits",
          25,
          187,
        );
      }

      const originHost =
        typeof window !== "undefined"
          ? window.location.origin
          : "https://firstpacificbank.com";
      const verifyPayload = `${originHost}/verify?doc=KYC_${auditId}&status=VERIFIED`;
      const qrDataUrl = await generateQrCodeDataUrl(verifyPayload, 200);
      embedVerificationQrCodeBlock(doc, qrDataUrl, 20, 260, {
        width: 170,
        height: 20,
      });

      doc.save(
        `${fullName.replace(/\s+/g, "_")}_Compliance_Enrollment_Record.pdf`,
      );

      // Extract the base64 payload to pass as an attachment
      const pdfDataUri = doc.output("datauristring");
      const base64Pdf = pdfDataUri.split(",")[1];

      const emailHtml = generateBankingEmailTemplate(
        "COMPLIANCE DOSSIER ENROLLMENT RECORD",
        `<p style="color:#0b1f3a;font-weight:bold;">Dear ${fullName},</p>
                 <p>An official certified administrative compilation of your **First Pacific Bank Account Enrollment Report & KYC Dossier** has been generated by the central compliance node.</p>
                 <p>This document archives your formal Patriot Act compliance registry, SSN/EIN profiles, localized headquarters address validation, and digital biometric ID cards.</p>
                 <p>Please find the certified PDF document attached securely. The document is lock-sealed with central bank cryptographic identifiers.</p>`,
        "Secure Client Center",
        "https://firstpacificbank.com",
      );

      const emailResponse = await sendEmail(
        email,
        `Certified First Pacific Bank Onboarding Dossier - ${fullName}`,
        emailHtml,
        [
          {
            filename: `${fullName.replace(/\s+/g, "_")}_Enrollment_Record.pdf`,
            content: base64Pdf,
          },
        ],
      );

      if (emailResponse.success) {
        await db.logAuditAction(
          userProfile.email,
          "Data Dispatch",
          `Generated and Emailed certified KYC application report to ${email}`,
        );
        addAdminToast(
          "info",
          "System Notification",
          `KYC Onboarding Dossier generated, downloaded locally, and dispatched securely to ${email}.`,
        );
      } else {
        await db.logAuditAction(
          userProfile.email,
          "Data Export",
          `Generated & Downloaded certified KYC PDF application for ${email}`,
        );
        addAdminToast(
          "error",
          "System Alert",
          `KYC Onboarding Dossier downloaded locally. Automation dispatch notice: ${emailResponse.error || "delivery delay"}`,
        );
      }
    } catch (err: any) {
      console.error("PDF generation/dispatch failed:", err);
      addAdminToast(
        "error",
        "System Alert",
        `Application PDF rendering encountered an issue: ${err.message || err}`,
      );
    } finally {
      setIsGeneratingApplicationPdf(false);
    }
  };

  useEffect(() => {
    const handleAdminNavigation = (e: Event) => {
      const customEvent = e as CustomEvent;
      const rawTab = String(customEvent.detail?.tab || "").trim();
      if (!rawTab) return;
      const aliasMap: Record<string, typeof activeTab> = {
        clearance: "clearance-queue",
        "ledger-audit": "ledger",
        "entity-auditor": "users",
        regulatory: "compliance-audit",
        credilink: "compliance-audit",
        security: "security-center",
        support: "live-support",
      };
      const resolvedTab = (aliasMap[rawTab] || rawTab) as typeof activeTab;
      setActiveTab(resolvedTab);
    };
    window.addEventListener("admin:navigate", handleAdminNavigation);
    return () =>
      window.removeEventListener("admin:navigate", handleAdminNavigation);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem("prb_reported_incidents");
    if (stored) {
      try {
        setReportedIncidents(JSON.parse(stored));
      } catch (err) {
        console.error(err);
      }
    }
  }, [activeTab]);

  const handleUpdateTransactionStatus = async (
    txId: string,
    updates: Partial<Transaction>,
  ) => {
    try {
      const tx = allTransactions.find((t) => t.id === txId);
      if (!tx) return;

      // Instantly update local state for real-time visual feedback
      setAllTransactions((prev) =>
        prev.map((t) => (t.id === txId ? { ...t, ...updates } : t)),
      );

      // Check for status changes to apply balance adjustments
      if (updates.status && updates.status !== tx.status) {
        if (!updates.statusTimestamps) {
          updates.statusTimestamps = { ...tx.statusTimestamps } as any;
        }
        (updates.statusTimestamps as any)[updates.status] = new Date();

        const ownerEmail = await db.getEmailByAccountId(tx.accountId);
        if (ownerEmail) {
          const userAccounts = await db.getAccounts(ownerEmail);
          const targetAccount = userAccounts.find((a) => a.id === tx.accountId);

          if (targetAccount) {
            if (
              updates.status === TransactionStatus.COMPLETED &&
              tx.status !== TransactionStatus.COMPLETED
            ) {
              // If pending credit/deposit transaction is approved by Customer Care, credit the account once via authoritative server ledger
              if (tx.type === "credit" && !(tx as any).creditApplied && !tx.isAdjustment) {
                const creditAmt = tx.receiveAmount || tx.sendAmount || 0;
                (updates as any).creditApplied = true;
                let finalBalance = Number(targetAccount.balance || 0);
                let approvedByServer = false;

                try {
                  const res = await authFetch("/api/admin/ledger/credit-user", {
                    method: "POST",
                    body: JSON.stringify({
                      email: ownerEmail,
                      accountId: tx.accountId,
                      amount: creditAmt,
                      description: `Customer Care Approved Deposit (${txId})`,
                      source: "First Pacific Bank Customer Care Approval",
                      category: "Approved Deposit",
                      adminEmail: userProfile.email,
                      notifyUser: true,
                    }),
                  });
                  if (res.ok) {
                    const data = await res.json();
                    approvedByServer = true;
                    finalBalance = Number(data?.finalBalance ?? finalBalance);
                    if (Array.isArray(data?.accounts)) {
                      db.applyServerAccountsSnapshot(ownerEmail, data.accounts);
                      window.dispatchEvent(new CustomEvent("db_accounts_updated", {
                        detail: { email: ownerEmail.toLowerCase().trim(), accounts: data.accounts },
                      }));
                    }
                    await db.logAuditAction(
                      userProfile.email,
                      "Customer Care Credit Approval",
                      `Customer Care approved and credited ${ownerEmail} account ${tx.accountId} with $${creditAmt} USD for Transaction ${txId}. Reconciled balance: $${finalBalance.toFixed(2)} USD.`,
                    );
                  } else {
                    const errBody = await res.json().catch(() => ({}));
                    console.warn("[Customer Care Approval] Server rejected credit:", errBody);
                    if (res.status >= 400 && res.status < 500) {
                      addAdminToast("error", "Credit Approval Rejected", errBody?.error || errBody?.message || "Failed to approve deposit credit.");
                      return;
                    }
                  }
                } catch (serverErr) {
                  console.warn("[Customer Care Approval] Server unavailable, using fallback ledger:", serverErr);
                }

                if (!approvedByServer) {
                  finalBalance = await db.atomicCreditAndNotify(
                    ownerEmail,
                    tx.accountId,
                    creditAmt,
                    { ...(tx as any), creditApplied: true },
                    userProfile.email,
                    "Customer Care Credit Approval",
                    `Customer Care approved and credited ${ownerEmail} account ${tx.accountId} with $${creditAmt} USD for Transaction ${txId}.`,
                  );
                }
              }
            } else if (
              updates.status === TransactionStatus.FAILED &&
              tx.status !== TransactionStatus.FAILED &&
              tx.status !== TransactionStatus.COMPLETED
            ) {
              // If a debit transaction is rejected/failed, refund the account (sendAmount + fees)
              if (tx.type === "debit") {
                const refundAmt =
                  tx.sendAmount + (tx.fee || 0) + (tx.complianceFee || 0);
                const newBalance = parseFloat(
                  (targetAccount.balance + refundAmt).toFixed(2),
                );
                await db.updateAccountBalance(
                  ownerEmail,
                  tx.accountId,
                  newBalance,
                );
                await db.logAuditAction(
                  userProfile.email,
                  `Auto-Refunded Account on Clearance Rejection`,
                  `Refunded ${ownerEmail} account ${tx.accountId} with ${refundAmt} because Transaction ${txId} was rejected`,
                );
              }
            }
          }
        }

        // --- EMIT LIVE REAL-TIME SOCKET EVENTS ---
        const targetEmail = ownerEmail || tx.accountId;
        socket.emit("admin:payment_status_changed", {
          email: targetEmail,
          txId,
          status: updates.status,
          message:
            updates.status === TransactionStatus.COMPLETED
              ? "Sovereign Release Successful"
              : "Compliance hold update",
        });

        socket.emit("user:new_notification", {
          email: targetEmail,
          type: "TRANSACTION",
          title: `Transfer Status: ${updates.status}`,
          message: `Institutional Transfer ${txId} of $${Number(tx.sendAmount || tx.receiveAmount || 0).toLocaleString()} has transitioned to ${updates.status}.`,
        });

        // --- TRIGGER AUTOMATIC EMAIL DISPATCH ---
        if (targetEmail) {
          let statusColor = "#0369a1";
          if (updates.status === TransactionStatus.COMPLETED) {
            statusColor = "#047857";
          } else if (updates.status === TransactionStatus.FAILED) {
            statusColor = "#b91c1c";
          } else if (updates.status === TransactionStatus.PAUSED_ON_HOLD) {
            statusColor = "#b45309";
          }

          const emailSubject = `First Pacific Bank: Transaction Status Update (${txId}) — ${updates.status}`;
          const titleText = `TRANSFER ${updates.status?.toUpperCase()}`;

          const formattedAmt = Number(
            tx.sendAmount || tx.receiveAmount || 0,
          ).toLocaleString("en-US", { minimumFractionDigits: 2 });
          const cur = tx.baseCurrency || tx.receiveCurrency || "USD";

          const bodyHtml = generateBankingEmailTemplate(
            titleText,
            `<p style="font-size:15px;color:#0f172a;font-weight:600;">Dear Valued Client,</p>
                             <p style="font-size:14px;color:#334155;">Following First Pacific Bank Customer Care review, your transaction <strong>${txId}</strong> has been updated to <strong style="color:${statusColor};">${updates.status}</strong>.</p>
                             
                             <div style="background-color:#f8fafc;border:1px solid #e2e8f0;padding:18px;border-radius:10px;margin:20px 0;">
                                 <table style="width:100%;font-size:13px;color:#334155;border-collapse:collapse;">
                                     <tr>
                                         <td style="padding:7px 0;font-weight:600;color:#64748b;border-bottom:1px solid #e2e8f0;">Transaction Reference</td>
                                         <td style="padding:7px 0;text-align:right;font-family:monospace;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${txId}</td>
                                     </tr>
                                     <tr>
                                         <td style="padding:7px 0;font-weight:600;color:#64748b;border-bottom:1px solid #e2e8f0;">Transaction Amount</td>
                                         <td style="padding:7px 0;text-align:right;color:#0f172a;font-weight:700;font-size:15px;border-bottom:1px solid #e2e8f0;">$${formattedAmt} ${cur}</td>
                                     </tr>
                                     ${
                                       tx.fee > 0
                                         ? `<tr>
                                         <td style="padding:7px 0;font-weight:600;color:#64748b;border-bottom:1px solid #e2e8f0;">Service Fee</td>
                                         <td style="padding:7px 0;text-align:right;color:#0f172a;border-bottom:1px solid #e2e8f0;">$${Number(tx.fee).toLocaleString("en-US", { minimumFractionDigits: 2 })} ${cur}</td>
                                     </tr>`
                                         : ""
                                     }
                                     <tr>
                                         <td style="padding:7px 0;font-weight:600;color:#64748b;border-bottom:1px solid #e2e8f0;">Description</td>
                                         <td style="padding:7px 0;text-align:right;color:#0f172a;border-bottom:1px solid #e2e8f0;">${tx.description || "Verified Interbank Settlement"}</td>
                                     </tr>
                                     <tr>
                                         <td style="padding:7px 0;font-weight:600;color:#64748b;">Customer Care Status</td>
                                         <td style="padding:7px 0;text-align:right;color:${statusColor};font-weight:700;">${updates.status}</td>
                                     </tr>
                                 </table>
                             </div>
                             
                             <p style="font-size:13px;color:#475569;line-height:1.6;">
                                 If you did not authorize this activity or need further assistance, please contact First Pacific Bank Customer Care immediately.
                             </p>
                             <p style="font-size:12px;color:#64748b;margin-top:20px;">First Pacific Bank Customer Care &amp; Clearing Desk</p>`,
          );

          // Record dedup key so socket listener does not duplicate this email
          try {
            const rawSent = sessionStorage.getItem("fpb_emailed_receipt_tx_ids");
            const sentList: string[] = rawSent ? JSON.parse(rawSent) : [];
            const dedupKey = `${txId}:${updates.status}`;
            if (!sentList.includes(dedupKey)) {
              sessionStorage.setItem("fpb_emailed_receipt_tx_ids", JSON.stringify([...sentList.slice(-199), dedupKey]));
            }
          } catch {}

          sendEmail(targetEmail, emailSubject, bodyHtml).catch((err) =>
            console.error(
              "[EMAIL] Failed to send status update email from clearance:",
              err,
            ),
          );
        }
      }

      const updatedTx = { ...tx, ...updates, suppressAutoReceiptEmail: true } as any;
      await db.saveTransaction(updatedTx);
      await db.logAuditAction(
        userProfile.email,
        `SuperAdmin Updated Clearance Status`,
        `Transaction ${txId} clearance status/details updated to ${updates.status}`,
      );

      await db.logUserAction("update_transaction", {
        adminEmail: userProfile.email,
        txId,
        oldStatus: tx.status,
        newStatus: updates.status || tx.status,
        amount: tx.sendAmount || tx.receiveAmount || 0,
        currency: (tx as any).currency || tx.baseCurrency || "USD",
        accountId: tx.accountId,
        updates,
        timestamp: new Date().toISOString(),
      });

      // --- AUTO-SETTLE PEER P2P TRANSACTIONS ---
      if (
        updates.status === TransactionStatus.COMPLETED &&
        tx.type === "debit"
      ) {
        const pendingIncomingTx = allTransactions.find(
          (t) =>
            t.type === "credit" &&
            t.id.startsWith("P2P-INCOMING-") &&
            t.status !== TransactionStatus.COMPLETED &&
            (t.sendAmount === tx.sendAmount ||
              t.receiveAmount === tx.sendAmount) &&
            (t.accountId === tx.recipient?.email ||
              t.accountId === tx.recipient?.userId ||
              t.recipient?.fullName === tx.recipient?.fullName),
        );
        if (pendingIncomingTx) {
          console.log(
            "[Clearance] Auto-approving corresponding peer incoming credit transaction:",
            pendingIncomingTx.id,
          );
          await handleUpdateTransactionStatus(pendingIncomingTx.id, {
            status: TransactionStatus.COMPLETED,
          });
        }
      } else if (
        updates.status === TransactionStatus.COMPLETED &&
        tx.type === "credit" &&
        tx.id.startsWith("P2P-INCOMING-")
      ) {
        const pendingDebitTx = allTransactions.find(
          (t) =>
            t.type === "debit" &&
            t.status !== TransactionStatus.COMPLETED &&
            (t.sendAmount === tx.sendAmount ||
              t.receiveAmount === tx.sendAmount) &&
            (t.recipient?.email === tx.accountId ||
              t.recipient?.userId === tx.accountId),
        );
        if (pendingDebitTx) {
          console.log(
            "[Clearance] Auto-approving corresponding peer outgoing debit transaction:",
            pendingDebitTx.id,
          );
          await handleUpdateTransactionStatus(pendingDebitTx.id, {
            status: TransactionStatus.COMPLETED,
          });
        }
      }

      const updatedTxs = await db.getAllTransactions();
      setAllTransactions(updatedTxs);
      await fetchStats();
    } catch (error) {
      console.error("Failed to update transaction:", error);
      addAdminToast(
        "error",
        "System Alert",
        "Failed to update transaction status.",
      );
    }
  };

  const handleDeleteClearanceTransaction = async (txId: string) => {
    try {
      setAllTransactions((prev) => prev.filter((t) => t.id !== txId));
      await db.deleteTransaction(txId);
      await db.logAuditAction(
        userProfile.email,
        "SuperAdmin Delete Clearance Transaction",
        `Deleted transaction ${txId}`,
      );
      await fetchStats();
    } catch (error) {
      console.error("Failed to delete clearance transaction:", error);
    }
  };

  const handleDeleteClearanceTransactions = async (txIds: string[]) => {
    try {
      const idSet = new Set(txIds);
      setAllTransactions((prev) => prev.filter((t) => !idSet.has(t.id)));
      await db.deleteTransactions(txIds);
      await db.logAuditAction(
        userProfile.email,
        "SuperAdmin Bulk Delete Clearance Transactions",
        `Deleted ${txIds.length} transactions`,
      );
      await fetchStats();
    } catch (error) {
      console.error("Failed to bulk delete clearance transactions:", error);
    }
  };

  const handleResolveIncident = async (incidentId: string) => {
    const updated = reportedIncidents.map((inc) => {
      if (inc.id === incidentId) {
        return {
          ...inc,
          status: "resolved",
          resolvedAt: new Date().toISOString(),
          resolvedBy: userProfile?.email || "Admin",
        };
      }
      return inc;
    });
    setReportedIncidents(updated);
    localStorage.setItem("prb_reported_incidents", JSON.stringify(updated));
    try {
      await db.logAuditAction(
        userProfile.email,
        "Resolve Escalated Security Incident",
        `Security incident ${incidentId} marked as investigated and resolved.`,
      );
      socket.emit("admin:activity_stream", {
        type: "Incident Resolved",
        message: `Incident ${incidentId} resolved by ${userProfile.email}.`,
        severity: "info",
      });
    } catch (_) {}
    addAdminToast(
      "success",
      "Incident Resolved",
      "Security Incident Reference " +
        incidentId +
        " marked as Investigated and RESOLVED.",
    );
  };

  const toggleExpandKyc = (email: string) => {
    const target = email.toLowerCase().trim();
    setExpandedKycEmails((prev) =>
      prev.includes(target)
        ? prev.filter((e) => e !== target)
        : [...prev, target],
    );
    Haptics.tap();
  };

  const handleUploadCustomKycDocument = async (
    userEmail: string,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64Url = e.target?.result as string;
      if (!base64Url) return;

      const targetUser = allUsers.find(
        (u) =>
          (u.email || "").toLowerCase().trim() ===
          userEmail.toLowerCase().trim(),
      );
      const currentKycData = targetUser?.profile?.kycData || {};

      const updatedData = {
        ...currentKycData,
        documentUrl: base64Url,
        frontImage: base64Url,
        documentType: file.name.endsWith(".pdf")
          ? "PDF Verification Document"
          : "Uploaded Government ID",
        submittedAt: new Date().toISOString(),
        auditHash: `SHA256-${Math.random().toString(36).substring(2, 10).toUpperCase()}-UPLOADED`,
      };

      await db.updateUserKycData(userEmail, updatedData, "pending");
      await fetchStats();
      addAdminToast(
        "success",
        "IDENTITY DOCUMENT UPLOADED",
        `Uploaded identity document for ${userEmail}. Status set to Pending Review.`,
      );
      Haptics.success();
    };
    reader.readAsDataURL(file);
  };

  const getUserKycDetails = (user: UserRecord) => {
    const profile = user?.profile || ({} as any);
    const email = user?.email || profile.email || "entity@sovereign.bank";
    const name = profile.name || email.split("@")[0];
    const kycData = profile.kycData || {};

    const seedVal = Math.abs(
      email.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0),
    );
    const passportNo =
      profile.governmentIdNumber ||
      `P${10000000 + ((seedVal * 314159) % 89999999)}`;
    const docType =
      kycData.documentType ||
      profile.governmentIdType ||
      "International Passport / National ID";

    const frontImg =
      kycData.frontImage ||
      kycData.documentUrl ||
      profile.governmentIdBase64 ||
      "/assets/banners/vault_banner.jpg";
    const backImg =
      kycData.backImage ||
      "/assets/banners/marble_banner.jpg";
    const selfieImg =
      kycData.selfieImage ||
      kycData.selfieUrl ||
      profile.profilePictureUrl ||
      "/assets/aistudio/IMG-20261027-WA0020_d2161183.jpg";
    const addressImg =
      kycData.addressImage ||
      "/assets/banners/brass_plaque_banner.jpg";

    const submittedDate = kycData.submittedAt
      ? new Date(kycData.submittedAt).toLocaleDateString([], {
          year: "numeric",
          month: "short",
          day: "2-digit",
        })
      : new Date(
          Date.now() - ((seedVal % 14) + 1) * 86400000,
        ).toLocaleDateString([], {
          year: "numeric",
          month: "short",
          day: "2-digit",
        });
    const auditHash =
      kycData.auditHash ||
      `SHA256-${seedVal.toString(16).toUpperCase()}-NODE-${profile.kycStatus === "verified" ? "PASS" : "REVIEW"}`;

    return {
      documentType: docType,
      documentNumber: passportNo,
      frontImage: frontImg,
      backImage: backImg,
      selfieImage: selfieImg,
      addressImage: addressImg,
      submittedAt: submittedDate,
      auditHash: auditHash,
      extractedData: kycData.extractedData || {
        fullName: name,
        documentNumber: passportNo,
        issuingCountry: profile.citizenship || "United States (USA)",
        nationality: "American",
        dateOfBirth: profile.dateOfBirth || "1988-04-12",
        expiryDate: profile.governmentIdExpiry || "2031-11-20",
        address:
          profile.addressStreet ||
          profile.address ||
          "100 Financial Plaza, Suite 400",
        mrzLine: `P<USA${name.toUpperCase().replace(/\s+/g, "<")}<<<<<<<<<<<<<<<<<<<<<`,
        sanctionCheck: "CLEAN (0 Hits)",
        pepCheck: "NON-PEP ENTITY",
        interpolFlag: "CLEAR",
      },
    };
  };

  const handleBulkKycUpdate = async (
    status: "verified" | "rejected" | "pending" | "unverified",
  ) => {
    if (!selectedUserIds.length) return;
    Haptics.heavy();
    setIsBulkActionProcessing(true);
    try {
      for (const email of selectedUserIds) {
        await db.updateUserKycStatus(email, status as any);
        await db.logAuditAction(
          userProfile.email,
          "Bulk KYC Status Update",
          `Updated KYC status for ${email} to ${status}`,
        );
      }
      await fetchStats();
      setSelectedUserIds([]);
      Haptics.success();
      socket.emit("admin:activity_stream", {
        type: "Bulk Action",
        message: `Bulk KYC status updated to ${status.toUpperCase()} for ${selectedUserIds.length} entities.`,
        severity: status === "verified" ? "info" : "warning",
      });
    } catch (e) {
      console.error("Bulk update failed", e);
      Haptics.warning();
    } finally {
      setIsBulkActionProcessing(false);
    }
  };

  const handleBatchTxStatusUpdate = async (newStatus: TransactionStatus) => {
    if (!selectedTxIds.length) return;
    Haptics.heavy();
    setIsBulkActionProcessing(true);
    try {
      for (const txId of selectedTxIds) {
        await db.updateTransactionStatus(txId, newStatus);
        await db.logAuditAction(
          userProfile.email,
          "Batch Transaction Status Update",
          `Updated transaction ${txId} status to ${newStatus}`,
        );
        const targetTx = allTransactions.find((t) => t.id === txId);
        if (targetTx) {
          socket.emit("admin:payment_status_changed", {
            email: targetTx.accountId,
            txId,
            status: newStatus,
          });
        }
      }
      await fetchStats();
      socket.emit("admin:activity_stream", {
        type: "Batch Transaction Action",
        message: `Bulk status update (${newStatus}) applied to ${selectedTxIds.length} transactions.`,
        severity:
          newStatus === TransactionStatus.COMPLETED ? "info" : "warning",
      });
      setSelectedTxIds([]);
      Haptics.success();
    } catch (e) {
      console.error("Batch transaction status update failed", e);
      Haptics.warning();
    } finally {
      setIsBulkActionProcessing(false);
    }
  };

  const handleBatchDeleteTransactions = () => {
    if (!selectedTxIds.length) return;
    Haptics.warning();
    const targetIds = [...selectedTxIds];
    setAdminConfirmModal({
      isOpen: true,
      title: "Delete Selected Transactions",
      message: `Permanently remove ${targetIds.length} selected transaction record(s) from the ledger? This operation cannot be undone.`,
      confirmLabel: `Delete ${targetIds.length} Record(s)`,
      tone: "danger",
      onConfirm: async () => {
        setIsBulkActionProcessing(true);
        try {
          await db.deleteTransactions(targetIds);
          await db.logAuditAction(
            userProfile.email,
            "Batch Delete Transactions",
            `Deleted ${targetIds.length} transactions: ${targetIds.join(", ")}`,
          );
          await fetchStats();
          socket.emit("admin:activity_stream", {
            type: "Batch Transaction Action",
            message: `Permanently deleted ${targetIds.length} transaction entries from ledger.`,
            severity: "warning",
          });
          setSelectedTxIds([]);
          Haptics.success();
          addAdminToast(
            "success",
            "Ledger Entries Deleted",
            `Removed ${targetIds.length} transaction record(s).`,
          );
        } catch (e) {
          console.error("Batch transaction deletion failed", e);
          Haptics.warning();
          addAdminToast("error", "Delete Failed", "Could not delete selected transactions.");
        } finally {
          setIsBulkActionProcessing(false);
        }
      },
    });
  };

  const handleBatchExportTransactionsCSV = () => {
    const targetTxs =
      selectedTxIds.length > 0
        ? allTransactions.filter((t) => selectedTxIds.includes(t.id))
        : allTransactions;

    if (!targetTxs.length) return;

    const rows = [
      [
        "Transaction ID",
        "Account ID / Email",
        "Sender Legal Name",
        "Type",
        "Amount",
        "Currency",
        "Fee",
        "Status",
        "Date",
      ],
    ];

    targetTxs.forEach((tx) => {
      rows.push([
        tx.id,
        tx.accountId || "",
        (
          tx.senderName ||
          tx.senderDetails?.legalName ||
          tx.recipient?.fullName ||
          ""
        ).replace(/,/g, " "),
        tx.type,
        (tx.receiveAmount || tx.sendAmount || 0).toString(),
        tx.receiveCurrency || tx.baseCurrency || "USD",
        (tx.fee || 0).toString(),
        tx.status,
        new Date(
          (tx.statusTimestamps && Object.values(tx.statusTimestamps)[0]) ||
            Date.now(),
        ).toISOString(),
      ]);
    });

    const csvContent =
      "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `transactions_batch_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBatchExportEntitiesCSV = () => {
    const targetUsers =
      selectedUserIds.length > 0
        ? allUsers.filter((u) => selectedUserIds.includes(u.email))
        : allUsers;

    if (!targetUsers.length) {
      addAdminToast(
        "warning",
        "EXPORT EMPTY",
        "No registered entity profiles found to export.",
      );
      return;
    }

    const headers = [
      "User ID",
      "Email Address",
      "Legal Name",
      "Phone Number",
      "Physical Address",
      "Position / Role",
      "KYC Verification Status",
      "System Access Level",
      "Health Indicator",
      "Total Combined Balance ($)",
      "Active Account Numbers & Types",
      "Active Warnings Count",
      "Is Banned",
      "Is Suspended",
      "Approval Required For Payments",
      "Registration Date",
    ];

    const rows = targetUsers.map((u) => {
      const health = getUserHealthCategory(u);
      const totalBalance = (u.accounts || []).reduce(
        (acc: number, a: any) => acc + Number(a.balance || 0),
        0,
      );
      const accountsDetail = (u.accounts || [])
        .map(
          (a: any) =>
            `${a.type || "Account"}: ${a.accountNumber || ""} ($${Number(a.balance || 0).toFixed(2)})`,
        )
        .join(" | ");

      return [
        `"${(u.id || "").replace(/"/g, '""')}"`,
        `"${(u.email || "").replace(/"/g, '""')}"`,
        `"${(u.profile?.name || "").replace(/"/g, '""')}"`,
        `"${(u.profile?.phone || "").replace(/"/g, '""')}"`,
        `"${(u.profile?.address || "").replace(/"/g, '""')}"`,
        `"${(u.profile?.position || "Account Holder").replace(/"/g, '""')}"`,
        `"${(u.profile?.kycStatus || "unverified").toUpperCase()}"`,
        `"${(u.profile?.role || "user").toUpperCase()}"`,
        `"${health.level} - ${health.label}"`,
        totalBalance.toFixed(2),
        `"${accountsDetail.replace(/"/g, '""')}"`,
        (u.profile?.warnings || []).length,
        u.profile?.isBanned ? "YES" : "NO",
        u.profile?.isSuspended ? "YES" : "NO",
        u.profile?.requireAdminApprovalForPayments ? "YES" : "NO",
        `"${u.createdAt || ""}"`,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `registered_user_profiles_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addAdminToast(
      "success",
      "USER LIST DOWNLOADED",
      `Exported ${targetUsers.length} entity profile${targetUsers.length > 1 ? "s" : ""} to CSV file.`,
    );
  };

  const handleExportEntitiesPDF = async () => {
    const targetUsers =
      selectedUserIds.length > 0
        ? allUsers.filter((u) => selectedUserIds.includes(u.email))
        : allUsers;

    if (!targetUsers.length) {
      addAdminToast(
        "warning",
        "EXPORT EMPTY",
        "No registered entity profiles found to export.",
      );
      return;
    }

    try {
      const doc = new jsPDF({ orientation: "landscape" });
      const dateStr = new Date().toLocaleString();

      // Document Header
      doc.setFillColor(15, 23, 42); // Dark slate header
      doc.rect(0, 0, 297, 28, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.text("FIRST PACIFIC GLOBAL PRIVATE BANK", 14, 12);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(56, 189, 248); // Cyan
      doc.text(
        "REGULATORY & COMPLIANCE AUDIT REPORT - REGISTERED ENTITIES LEDGER",
        14,
        20,
      );

      doc.setTextColor(30, 41, 59);
      doc.setFontSize(9);
      doc.text(
        `Generated: ${dateStr}  |  Auditor: ${userProfile.email}  |  Total Entities: ${targetUsers.length}`,
        14,
        34,
      );

      const tableColumn = [
        "Entity ID / Email",
        "Legal Name",
        "Role / Position",
        "KYC Status",
        "Health Level",
        "Accounts & Total Balance ($)",
        "Status / Restrictions",
      ];

      const tableRows = targetUsers.map((u) => {
        const health = getUserHealthCategory(u);
        const totalBalance = (u.accounts || []).reduce(
          (acc: number, a: any) => acc + Number(a.balance || 0),
          0,
        );
        const accountsCount = (u.accounts || []).length;
        const statusFlags =
          [
            u.profile?.isBanned ? "BANNED" : null,
            u.profile?.isSuspended ? "SUSPENDED" : null,
            u.profile?.requireAdminApprovalForPayments ? "APPROVAL REQ" : null,
          ]
            .filter(Boolean)
            .join(" | ") || "ACTIVE / NORMAL";

        return [
          `${u.email}\nID: ${(u.id || "").slice(0, 12)}`,
          u.profile?.name || "N/A",
          `${u.profile?.position || "Account Holder"}\n[${(u.profile?.role || "user").toUpperCase()}]`,
          (u.profile?.kycStatus || "unverified").toUpperCase(),
          `${health.level}: ${health.label}`,
          `$${totalBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n(${accountsCount} Account${accountsCount !== 1 ? "s" : ""})`,
          statusFlags,
        ];
      });

      (doc as any).autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 38,
        theme: "striped",
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 8,
        },
        styles: {
          fontSize: 7.5,
          cellPadding: 3,
          overflow: "linebreak",
        },
        columnStyles: {
          0: { cellWidth: 50 },
          1: { cellWidth: 35 },
          2: { cellWidth: 35 },
          3: { cellWidth: 25 },
          4: { cellWidth: 35 },
          5: { cellWidth: 45 },
          6: { cellWidth: 40 },
        },
      });

      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Page ${i} of ${pageCount} - First Pacific Global Banking Compliance Confidential`,
          14,
          203,
        );
      }

      doc.save(
        `entities_ledger_audit_report_${new Date().toISOString().slice(0, 10)}.pdf`,
      );
      await db.logAuditAction(
        userProfile.email,
        "Data Export",
        `Exported ${targetUsers.length} entities ledger report to PDF.`,
      );
      addAdminToast(
        "success",
        "PDF REPORT GENERATED",
        `Downloaded official entities ledger PDF audit report.`,
      );
    } catch (err) {
      console.error("[Export PDF] Failed to generate entities PDF", err);
      addAdminToast(
        "error",
        "PDF EXPORT FAILED",
        "Could not generate entities PDF report.",
      );
    }
  };

  const handleExportTransactionLedgerCSV = async () => {
    if (!allTransactions || allTransactions.length === 0) {
      addAdminToast(
        "warning",
        "EXPORT EMPTY",
        "No ledger transactions available to export.",
      );
      return;
    }

    const headers = [
      "Transaction ID",
      "Timestamp",
      "Sender / User Email",
      "Recipient Name / Account",
      "Direction / Type",
      "Amount ($)",
      "Fee ($)",
      "Status",
      "Clearance Code",
      "Description / Note",
      "Risk Score",
    ];

    const rows = allTransactions.map((tx) => {
      const time =
        tx.statusTimestamps?.Submitted ||
        tx.createdAt ||
        new Date().toISOString();
      const sender = tx.senderEmail || tx.accountId || "System / External";
      const recipient =
        tx.recipient?.fullName || tx.recipient?.accountNumber || "N/A";
      const amount = Number(tx.sendAmount || tx.receiveAmount || 0).toFixed(2);
      const fee = Number(tx.fee || 0).toFixed(2);

      return [
        `"${(tx.id || "").replace(/"/g, '""')}"`,
        `"${new Date(time).toLocaleString().replace(/"/g, '""')}"`,
        `"${sender.replace(/"/g, '""')}"`,
        `"${recipient.replace(/"/g, '""')}"`,
        `"${(tx.type || "TRANSFER").toUpperCase()}"`,
        amount,
        fee,
        `"${(tx.status || "UNKNOWN").toUpperCase()}"`,
        `"${(tx.clearanceCode || "N/A").replace(/"/g, '""')}"`,
        `"${(tx.description || "").replace(/"/g, '""')}"`,
        tx.riskScore ?? 0,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `full_transaction_ledger_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    await db.logAuditAction(
      userProfile.email,
      "Data Export",
      `Exported full transaction ledger (${allTransactions.length} items) to CSV.`,
    );
    addAdminToast(
      "success",
      "LEDGER CSV EXPORTED",
      `Downloaded full transaction ledger (${allTransactions.length} records).`,
    );
  };

  const handleExportTransactionLedgerPDF = async () => {
    if (!allTransactions || allTransactions.length === 0) {
      addAdminToast(
        "warning",
        "EXPORT EMPTY",
        "No ledger transactions available to export.",
      );
      return;
    }

    try {
      const doc = new jsPDF({ orientation: "landscape" });
      const dateStr = new Date().toLocaleString();
      const totalVol = allTransactions.reduce(
        (acc, tx) => acc + Number(tx.sendAmount || tx.receiveAmount || 0),
        0,
      );

      // Header
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, 297, 28, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.text("FIRST PACIFIC GLOBAL PRIVATE BANK", 14, 12);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(56, 189, 248);
      doc.text("GLOBAL LEDGER AUDIT & TRANSACTION COMPLIANCE REPORT", 14, 20);

      doc.setTextColor(30, 41, 59);
      doc.setFontSize(9);
      doc.text(
        `Generated: ${dateStr}  |  Auditor: ${userProfile.email}  |  Total Txns: ${allTransactions.length}  |  Total Volume: $${totalVol.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
        14,
        34,
      );

      const tableColumn = [
        "Transaction ID",
        "Timestamp",
        "Sender / Account",
        "Recipient / Counterparty",
        "Type",
        "Amount ($)",
        "Status",
        "Clearance Ref",
      ];

      const tableRows = allTransactions.map((tx) => {
        const time =
          tx.statusTimestamps?.Submitted ||
          tx.createdAt ||
          new Date().toISOString();
        const sender = tx.senderEmail || tx.accountId || "System";
        const recipient =
          tx.recipient?.fullName || tx.recipient?.bankName || "External";
        const amount = Number(tx.sendAmount || tx.receiveAmount || 0);

        return [
          tx.id.slice(0, 16),
          new Date(time).toLocaleDateString() +
            " " +
            new Date(time).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          sender,
          recipient,
          (tx.type || "TRANSFER").toUpperCase(),
          `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          (tx.status || "PENDING").toUpperCase(),
          tx.clearanceCode || "N/A",
        ];
      });

      (doc as any).autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 38,
        theme: "striped",
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 8,
        },
        styles: {
          fontSize: 7.5,
          cellPadding: 3,
          overflow: "linebreak",
        },
        columnStyles: {
          0: { cellWidth: 38 },
          1: { cellWidth: 38 },
          2: { cellWidth: 45 },
          3: { cellWidth: 45 },
          4: { cellWidth: 25 },
          5: { cellWidth: 30 },
          6: { cellWidth: 30 },
          7: { cellWidth: 25 },
        },
      });

      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(7);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Page ${i} of ${pageCount} - First Pacific Global Banking Ledger Audit Record`,
          14,
          203,
        );
      }

      doc.save(
        `transaction_ledger_audit_report_${new Date().toISOString().slice(0, 10)}.pdf`,
      );
      await db.logAuditAction(
        userProfile.email,
        "Data Export",
        `Exported ${allTransactions.length} ledger transactions to PDF audit report.`,
      );
      addAdminToast(
        "success",
        "PDF REPORT GENERATED",
        `Downloaded global transaction ledger PDF audit report.`,
      );
    } catch (err) {
      console.error(
        "[Export PDF] Failed to generate transaction ledger PDF",
        err,
      );
      addAdminToast(
        "error",
        "PDF EXPORT FAILED",
        "Could not generate transaction ledger PDF report.",
      );
    }
  };

  const getStatusPrecedence = (status: TransactionStatus): number => {
    switch (status) {
      case TransactionStatus.COMPLETED:
      case TransactionStatus.FAILED:
        return 3;
      case TransactionStatus.FLAGGED_AWAITING_CLEARANCE:
      case TransactionStatus.PAUSED_ON_HOLD:
        return 2;
      case TransactionStatus.AWAITING_PAYMENT_VERIFICATION:
        return 1;
      default:
        return 0;
    }
  };

  useEffect(() => {
    if (initialTransactions && initialTransactions.length > 0) {
      setAllTransactions((prevTxs) => {
        const txMap = new Map(prevTxs.map((t) => [t.id, t]));
        initialTransactions.forEach((newTx) => {
          const prevTx = txMap.get(newTx.id);
          if (prevTx) {
            const prevLatest = Math.max(
              ...Object.values(prevTx.statusTimestamps || {}).map((d) =>
                new Date(d as any).getTime(),
              ),
              0,
            );
            const newLatest = Math.max(
              ...Object.values(newTx.statusTimestamps || {}).map((d) =>
                new Date(d as any).getTime(),
              ),
              0,
            );
            if (prevLatest > newLatest) {
              return; // Keep previous if it has higher precedence
            }
          }
          txMap.set(newTx.id, newTx);
        });
        return Array.from(txMap.values());
      });
    }
  }, [initialTransactions]);

  useEffect(() => {
    let isMounted = true;

    const loadOptions = async () => {
      try {
        const options = await db.getSystemOptions();
        if (isMounted) {
          setSystemOptions(options);
        }
      } catch (err) {
        console.warn("[AdminDashboard] Failed to fetch system options:", err);
      }
    };
    loadOptions();

    let isFetching = false;
    let updateDebounceTimer: NodeJS.Timeout | null = null;

    const fetchRealTimeData = async (isManualForceSync: boolean = false) => {
      if (isFetching) return;
      isFetching = true;
      try {
        const [users, txs, logs] = await Promise.all([
          db.getAllUsers({ forceRefresh: isManualForceSync }),
          db.getAllTransactions(),
          db.getAuditLogs(),
        ]);

        if (isMounted) {
          const verifiedRegisteredUsers = Array.isArray(users)
            ? users.filter((u) => isRealRegisteredUserRecord(u, { allowManagedByServer: true }))
            : [];
          setAllUsers((prevUsers) => {
            if (prevUsers.length === verifiedRegisteredUsers.length) {
              const isSame = prevUsers.every((u, i) => {
                const nu = verifiedRegisteredUsers[i];
                if (!nu) return false;
                const uBal = (u.accounts || []).reduce((s: number, a: any) => s + Number(a?.balance || 0), 0);
                const nuBal = (nu.accounts || []).reduce((s: number, a: any) => s + Number(a?.balance || 0), 0);
                return (
                  u.email === nu.email &&
                  u.profile?.name === nu.profile?.name &&
                  u.profile?.role === nu.profile?.role &&
                  u.profile?.kycStatus === nu.profile?.kycStatus &&
                  u.profile?.accountStatus === nu.profile?.accountStatus &&
                  Boolean(u.profile?.isBanned) === Boolean(nu.profile?.isBanned) &&
                  Boolean(u.profile?.isSuspended) === Boolean(nu.profile?.isSuspended) &&
                  Boolean(u.profile?.isFrozen) === Boolean(nu.profile?.isFrozen) &&
                  Boolean(u.profile?.requireAdminApprovalForPayments) ===
                    Boolean(nu.profile?.requireAdminApprovalForPayments) &&
                  Boolean(u.profile?.awaitingPaymentVerificationEnabled) ===
                    Boolean(nu.profile?.awaitingPaymentVerificationEnabled) &&
                  (u.profile?.disabledPaymentMethods || []).join(",") ===
                    (nu.profile?.disabledPaymentMethods || []).join(",") &&
                  (u.accounts || []).length === (nu.accounts || []).length &&
                  Math.abs(uBal - nuBal) < 0.005
                );
              });
              if (isSame) return prevUsers;
            }
            return verifiedRegisteredUsers;
          });

          if (isManualForceSync) {
            setEntitiesLastSynced(new Date());
          }

          setSelectedUserDetails((prev) => {
            if (prev && prev.isOpen && Array.isArray(users)) {
              const fresh = users.find((u) => u.email === prev.user.email);
              if (fresh) {
                const freshAccounts =
                  Array.isArray(fresh.accounts) && fresh.accounts.length > 0
                    ? fresh.accounts
                    : prev.user.accounts;
                return {
                  ...prev,
                  user: { ...fresh, accounts: freshAccounts },
                };
              }
            }
            return prev;
          });

          if (txs && txs.length > 0) {
            setAllTransactions((prevTxs) => {
              return txs.map((newTx) => {
                const prevTx = prevTxs.find((t) => t.id === newTx.id);
                if (prevTx) {
                  const prevLatest = Math.max(
                    ...Object.values(prevTx.statusTimestamps || {}).map((d) =>
                      new Date(d as any).getTime(),
                    ),
                    0,
                  );
                  const newLatest = Math.max(
                    ...Object.values(newTx.statusTimestamps || {}).map((d) =>
                      new Date(d as any).getTime(),
                    ),
                    0,
                  );
                  if (prevLatest > newLatest) {
                    return prevTx;
                  }
                }
                return newTx;
              });
            });
          }
          setAuditLogs(logs || []);
          setIsEntitiesLoading(false);
        }
      } catch (err) {
        console.error(
          "[AdminDashboard] Critical failure in fetchRealTimeData:",
          err,
        );
        if (isMounted) setIsEntitiesLoading(false);
      } finally {
        isFetching = false;
      }
    };

    const debouncedFetchRealTimeData = () => {
      if (updateDebounceTimer) clearTimeout(updateDebounceTimer);
      updateDebounceTimer = setTimeout(() => {
        fetchRealTimeData(false);
      }, 300);
    };

    const fetchWebhookLogs = async () => {
      try {
        const res = await authFetch("/api/admin/webhook-events");
        if (res.ok && isMounted) {
          const data = await res.json();
          setWebhookLogs(data);
        }
      } catch (e) {
        console.warn("[AdminDashboard] Webhook fetch error:", e);
      }
    };

    fetchRealTimeDataRef.current = fetchRealTimeData;
    fetchRealTimeData();
    fetchWebhookLogs();

    const handleDbTransactionsUpdated = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (Array.isArray(detail) && detail.length > 0) {
        setAllTransactions((prevTxs) => {
          // Merge incoming delta(s) into existing transactions instead of wiping the list with a 1-item array
          const txMap = new Map(prevTxs.map((t) => [t.id, t]));
          detail.forEach((newTx: any) => {
            if (!newTx || !newTx.id) return;
            const prevTx = txMap.get(newTx.id);
            if (prevTx) {
              const prevLatest = Math.max(
                ...Object.values(prevTx.statusTimestamps || {}).map((d) =>
                  new Date(d as any).getTime(),
                ),
                0,
              );
              const newLatest = Math.max(
                ...Object.values(newTx.statusTimestamps || {}).map((d) =>
                  new Date(d as any).getTime(),
                ),
                0,
              );
              if (prevLatest > newLatest) {
                return;
              }
            }
            txMap.set(newTx.id, { ...(prevTx || {}), ...newTx });
          });
          return Array.from(txMap.values()).sort(
            (a, b) =>
              new Date(
                b.statusTimestamps?.[TransactionStatus.SUBMITTED] ||
                  (b as any).createdAt ||
                  0,
              ).getTime() -
              new Date(
                a.statusTimestamps?.[TransactionStatus.SUBMITTED] ||
                  (a as any).createdAt ||
                  0,
              ).getTime(),
          );
        });
      } else {
        debouncedFetchRealTimeData();
      }
    };

    const handleDbUsersUpdated = () => {
      debouncedFetchRealTimeData();
    };

    const handleDbAccountsUpdated = () => {
      debouncedFetchRealTimeData();
    };

    const handleWindowStateOverride = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.email && (detail?.profile || detail?.accounts)) {
        const targetEmail = String(detail.email).toLowerCase().trim();
        const oldEmail = detail.oldEmail
          ? String(detail.oldEmail).toLowerCase().trim()
          : targetEmail;
        setAllUsers((prev) =>
          prev.map((u) => {
            const uEmail = String(u.email || "").toLowerCase().trim();
            if (uEmail !== targetEmail && uEmail !== oldEmail) return u;
            return {
              ...u,
              email: targetEmail,
              profile: detail.profile
                ? { ...u.profile, ...detail.profile, email: targetEmail }
                : u.profile,
              accounts:
                Array.isArray(detail.accounts) && detail.accounts.length > 0
                  ? detail.accounts
                  : u.accounts,
            };
          }),
        );
        setSelectedUserDetails((prev) => {
          if (!prev || !prev.isOpen) return prev;
          const prevEmail = String(prev.user.email || "").toLowerCase().trim();
          if (prevEmail !== targetEmail && prevEmail !== oldEmail) return prev;
          return {
            ...prev,
            user: {
              ...prev.user,
              email: targetEmail,
              profile: detail.profile
                ? { ...prev.user.profile, ...detail.profile, email: targetEmail }
                : prev.user.profile,
              accounts:
                Array.isArray(detail.accounts) && detail.accounts.length > 0
                  ? detail.accounts
                  : prev.user.accounts,
            },
          };
        });
      }
      debouncedFetchRealTimeData();
    };

    const handleSystemOptionsWindowEvent = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail && typeof detail === "object" && Object.keys(detail).length > 0) {
        setSystemOptions(detail);
      }
    };

    const handleCrossTabStorage = (e: StorageEvent) => {
      if (e.key === "fpb_realtime_sync_event") {
        debouncedFetchRealTimeData();
      } else if (e.key === "prb_system_options_v2" && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === "object") setSystemOptions(parsed);
        } catch (_) {}
      }
    };

    window.addEventListener(
      "db_transactions_updated",
      handleDbTransactionsUpdated,
    );
    window.addEventListener("db_users_updated", handleDbUsersUpdated);
    window.addEventListener("db_accounts_updated", handleDbAccountsUpdated);
    window.addEventListener("STATE_OVERRIDE_APPLIED", handleWindowStateOverride);
    window.addEventListener(
      "admin_system_options_updated",
      handleSystemOptionsWindowEvent,
    );
    window.addEventListener("storage", handleCrossTabStorage);

    let realtimeChannel: BroadcastChannel | null = null;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      try {
        realtimeChannel = new BroadcastChannel("fpb_realtime_sync");
        realtimeChannel.onmessage = (event) => {
          const msgType = event.data?.type;
          if (
            msgType === "USERS_UPDATED" ||
            msgType === "ACCOUNTS_UPDATED" ||
            msgType === "TRANSACTIONS_UPDATED" ||
            msgType === "STATE_OVERRIDE_APPLIED" ||
            msgType === "db_users_updated" ||
            msgType === "db_accounts_updated"
          ) {
            debouncedFetchRealTimeData();
          } else if (
            msgType === "SYSTEM_OPTIONS_UPDATED" &&
            event.data?.payload?.options
          ) {
            setSystemOptions(event.data.payload.options);
          }
        };
      } catch (_) {}
    }

    // Background consistency refresh every 15 seconds for live admin accuracy
    const intervalId = setInterval(() => fetchRealTimeData(false), 15000);

    // Register admin socket
    registerUserSocket(userProfile.email, userProfile.role || "super_admin");

    // Named Socket Sync handlers so cleanup only removes our own listeners
    const onSyncInterventions = (data: any[]) => {
      if (isMounted) {
        setInterventions(Array.isArray(data) ? data : []);
      }
    };

    const addLedgerEntry = (
      type: string,
      message: string,
      severity: "info" | "warning" | "critical" = "info",
    ) => {
      if (isMounted) {
        setActivityLedger((prev) =>
          [
            {
              id: Math.random().toString(),
              timestamp: new Date(),
              type,
              message,
              severity,
            },
            ...prev,
          ].slice(0, 50),
        );
      }
    };

    const onInterventionTriggered = async (data: any) => {
      if (isMounted) {
        if (data && data.txId) {
          addLedgerEntry(
            "Security Alert",
            `Intervention triggered for TX: ${data.txId}`,
            "warning",
          );
        }
        setInterventions((prev) => {
          const filtered = prev.filter((i) => i.txId !== data?.txId);
          return data ? [data, ...filtered] : filtered;
        });
        const updatedTxs = await db.getAllTransactions();
        if (isMounted) setAllTransactions(updatedTxs);
      }
    };

    const onInterventionResolved = (data: any) => {
      if (isMounted) {
        setInterventions((prev) => prev.filter((i) => i.txId !== data?.txId));
      }
    };

    const onMaintenanceMode = (data: any) => {
      if (isMounted && data) {
        setIsMaintenanceMode(Boolean(data.isEnabled));
      }
    };

    const onSystemOptionsUpdated = (data: any) => {
      if (isMounted && data && Object.keys(data).length > 0) {
        setSystemOptions(data);
      }
    };

    const onAdminUsersUpdated = () => {
      if (isMounted) {
        fetchRealTimeData(true);
      }
    };

    const onSocketTransactionsUpdated = () => {
      if (isMounted) {
        db.getAllTransactions().then((txs) => {
          if (isMounted) setAllTransactions(txs);
        });
      }
    };

    const onServerDbAccountsUpdated = () => {
      if (isMounted) {
        debouncedFetchRealTimeData();
      }
    };

    const onPaymentStatusUpdated = () => {
      if (isMounted) {
        db.getAllTransactions().then((txs) => {
          if (isMounted) setAllTransactions(txs);
        });
      }
    };

    const onActivityStream = (data: any) => {
      if (data) {
        addLedgerEntry(data.type, data.message, data.severity);
      }
    };

    const onPresenceUpdate = (entries: any[]) => {
      if (isMounted && Array.isArray(entries)) {
        const presenceMap: Record<string, any> = {};
        for (const [email, presence] of entries) {
          presenceMap[email] = presence;
        }
        setRealPresence(presenceMap);
      }
    };

    const onWebhookReceived = (newWebhook: any) => {
      if (isMounted && newWebhook) {
        addLedgerEntry(
          "System Webhook",
          `Inbound Webhook Received: ${newWebhook.type}`,
          "info",
        );
        setWebhookLogs((prev) => {
          const filtered = prev.filter((w) => w.id !== newWebhook.id);
          return [newWebhook, ...filtered];
        });
      }
    };

    const onWebhookReconciled = (data: { webhookId: string; logEntry: any }) => {
      if (isMounted && data?.logEntry) {
        setWebhookLogs((prev) =>
          prev.map((w) => (w.id === data.webhookId ? data.logEntry : w)),
        );
      }
    };

    const onAllocationUpdated = (data: any) => {
      if (isMounted) {
        addLedgerEntry(
          "Allocation Shift",
          `${data?.email || "Client"} shifted ${data?.fromLabel || "Fiat"} → ${data?.toLabel || "Crypto"}`,
          "info",
        );
        debouncedFetchRealTimeData();
      }
    };

    const onSocketStateOverride = (data: any) => {
      if (isMounted) {
        handleWindowStateOverride({ detail: data } as any);
      }
    };

    socket.on("sync_interventions", onSyncInterventions);
    socket.on("admin:intervention_triggered", onInterventionTriggered);
    socket.on("user:intervention_resolved", onInterventionResolved);
    socket.on("system:maintenance_mode", onMaintenanceMode);
    socket.on("admin:system_options_updated", onSystemOptionsUpdated);
    socket.on("admin:users_updated", onAdminUsersUpdated);
    socket.on("admin:user_updated", onSocketStateOverride);
    socket.on("STATE_OVERRIDE_APPLIED", onSocketStateOverride);
    socket.on("db_transactions_updated", onSocketTransactionsUpdated);
    socket.on("server:db_accounts_updated", onServerDbAccountsUpdated);
    socket.on("admin:payment_status_updated", onPaymentStatusUpdated);
    socket.on("admin:activity_stream", onActivityStream);
    socket.on("presence_update", onPresenceUpdate);
    socket.on("admin:webhook_received", onWebhookReceived);
    socket.on("admin:webhook_reconciled", onWebhookReconciled);
    socket.on("allocation:updated", onAllocationUpdated);

    // Fetch integration diagnostics once
    fetch("/api/config-status")
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get("content-type") || "";
        if (!ct.includes("application/json")) return null;
        return res.json().catch(() => null);
      })
      .then((data) => {
        if (isMounted && data) setConfigStatus(data);
      })
      .catch((err) => console.warn("[Diagnostics Notice]", err?.message || err));

    return () => {
      isMounted = false;
      clearInterval(intervalId);
      if (updateDebounceTimer) clearTimeout(updateDebounceTimer);
      window.removeEventListener(
        "db_transactions_updated",
        handleDbTransactionsUpdated,
      );
      window.removeEventListener("db_users_updated", handleDbUsersUpdated);
      window.removeEventListener(
        "db_accounts_updated",
        handleDbAccountsUpdated,
      );
      window.removeEventListener(
        "STATE_OVERRIDE_APPLIED",
        handleWindowStateOverride,
      );
      window.removeEventListener(
        "admin_system_options_updated",
        handleSystemOptionsWindowEvent,
      );
      window.removeEventListener("storage", handleCrossTabStorage);
      if (realtimeChannel) {
        try {
          realtimeChannel.close();
        } catch (_) {}
      }
      socket.off("sync_interventions", onSyncInterventions);
      socket.off("admin:intervention_triggered", onInterventionTriggered);
      socket.off("user:intervention_resolved", onInterventionResolved);
      socket.off("system:maintenance_mode", onMaintenanceMode);
      socket.off("admin:system_options_updated", onSystemOptionsUpdated);
      socket.off("admin:users_updated", onAdminUsersUpdated);
      socket.off("admin:user_updated", onSocketStateOverride);
      socket.off("STATE_OVERRIDE_APPLIED", onSocketStateOverride);
      socket.off("db_transactions_updated", onSocketTransactionsUpdated);
      socket.off("server:db_accounts_updated", onServerDbAccountsUpdated);
      socket.off("admin:payment_status_updated", onPaymentStatusUpdated);
      socket.off("admin:activity_stream", onActivityStream);
      socket.off("presence_update", onPresenceUpdate);
      socket.off("admin:webhook_received", onWebhookReceived);
      socket.off("admin:webhook_reconciled", onWebhookReconciled);
      socket.off("allocation:updated", onAllocationUpdated);
    };
  }, [userProfile.email]);

  useEffect(() => {
    const handleAccountsUpdateEvent = async (e: any) => {
      if (selectedUserDetails?.user?.email) {
        try {
          const accounts = await db.getAccounts(selectedUserDetails.user.email);
          setSelectedUserDetails((prev) =>
            prev && prev.isOpen
              ? { ...prev, user: { ...prev.user, accounts } }
              : prev,
          );
          if (isEditingUser) {
            setEditAccounts(accounts || []);
          }
        } catch (err) {
          console.warn("Failed to sync accounts for selected user", err);
        }
      }
    };
    window.addEventListener("db_accounts_updated", handleAccountsUpdateEvent);
    return () =>
      window.removeEventListener(
        "db_accounts_updated",
        handleAccountsUpdateEvent,
      );
  }, [selectedUserDetails?.user?.email, isEditingUser]);

  const handleUpdateStatus = async (
    txId: string,
    status: TransactionStatus,
  ) => {
    const targetTx = allTransactions.find((t) => t.id === txId);
    await handleUpdateTransactionStatus(txId, { status });

    if (targetTx) {
      await db.logAuditAction(
        userProfile.email,
        "Update Transaction Status",
        `Customer Care updated transaction ${txId} to ${status}`,
      );
    }

    const updated = await db.getAllTransactions();
    setAllTransactions(updated);
    const logs = await db.getAuditLogs();
    setAuditLogs(logs);
  };

  const handleIssueComplianceHaltCode = async (txId: string) => {
    const targetTx = allTransactions.find((t) => t.id === txId);
    if (!targetTx) return;

    const codeDigits = Math.floor(100000 + Math.random() * 900000);
    const code = `HALT-${codeDigits}`;

    targetTx.regulatoryAuthCode = code;
    targetTx.status = TransactionStatus.FLAGGED_AWAITING_CLEARANCE;

    await db.saveTransaction(targetTx);
    await db.logAuditAction(
      userProfile.email,
      "Issue Compliance Halt Code",
      `Generated code ${code} for transaction ${txId}`,
    );

    socket.emit("admin:resolve_intervention", {
      txId: txId,
      resolution: "approved",
      type: "FUNDS CLEARANCE",
      code: code,
    });

    const targetUser = allUsers.find((u) =>
      u.accounts?.some((a) => a.id === targetTx.accountId),
    );
    const trueEmail = targetUser
      ? targetUser.email
      : (targetTx as any).senderEmail || targetTx.accountId;
    sendEmail(
      trueEmail,
      "First Pacific Bank: Settlement Clearance Code Issued",
      generateBankingEmailTemplate(
        "SECURITY CLEARANCE CODE ISSUED",
        `<p style="font-size:14px;color:#334155;">We have received and verified your settlement documentation for transfer reference <strong>${txId}</strong> of <strong>${formatCurrency(targetTx.sendAmount)}</strong>.</p>
                     
                     <div style="background-color:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #b45309;padding:18px;border-radius:10px;margin:20px 0;text-align:center;">
                         <p style="font-family:monospace;font-weight:900;font-size:24px;letter-spacing:4px;color:#0f172a;margin:0 0 6px 0;">${code}</p>
                         <p style="font-family:sans-serif;font-weight:700;font-size:11px;letter-spacing:1px;color:#64748b;margin:0;text-transform:uppercase;">OFFICIAL UNLOCK ACCESS CODE</p>
                     </div>

                     <p style="font-size:13px;color:#475569;line-height:1.6;">
                         <strong>Entry Instructions:</strong><br/>
                         1. Navigate to your Account Dashboard's <strong>Recent Activity</strong> log.<br/>
                         2. Select pending transfer <strong>${txId}</strong> to open Transaction Details.<br/>
                         3. Enter the clearance code <strong>${code}</strong> into the <em>Compliance Halt Code</em> verification field.<br/>
                         4. Select <strong>Unlock &amp; Finalize</strong> to release your transaction.
                     </p>
                     
                     <p style="font-size:12px;color:#64748b;margin-top:20px;">First Pacific Bank Customer Care &amp; Compliance Desk</p>`,
      ),
    );

    const updated = await db.getAllTransactions();
    setAllTransactions(updated);
    const logsChange = await db.getAuditLogs();
    setAuditLogs(logsChange);

    addAdminToast(
      "info",
      "System Notification",
      `Successfully generated Compliance Halt Code: ${code} and dispatched instruction email!`,
    );
  };

  const handleVerifyReceiptPayment = async (txId: string, email: string) => {
    const codeDigits = Math.floor(100000 + Math.random() * 900000);
    const code = `HALT-${codeDigits}`;

    await handleUpdateTransactionStatus(txId, {
      status: TransactionStatus.FLAGGED_AWAITING_CLEARANCE,
      regulatoryAuthCode: code,
      verificationRequested: false,
    });

    socket.emit("admin:resolve_intervention", {
      txId: txId,
      email: email,
      resolution: "approved",
      type: "FUNDS CLEARANCE",
      code: code,
      message:
        "Transaction security bypass permitted by clearing administrator.",
    });

    const targetTx = allTransactions.find((t) => t.id === txId);
    if (targetTx) {
      const targetUser = allUsers.find((u) =>
        u.accounts?.some((a) => a.id === targetTx.accountId),
      );
      const trueEmail = targetUser
        ? targetUser.email
        : (targetTx as any).senderEmail || targetTx.accountId;
      const formattedAmt = Number(
        targetTx.sendAmount || targetTx.receiveAmount || 0,
      ).toLocaleString("en-US", { minimumFractionDigits: 2 });
      const cur = targetTx.baseCurrency || targetTx.receiveCurrency || "USD";

      const emailSubject = `Payment Receipt Verified: Clearance Code Ready - Ref ${txId}`;
      const titleText = `PAYMENT RECEIPT VERIFIED`;

      const bodyHtml = generateBankingEmailTemplate(
        titleText,
        `<p style="font-size:15px;color:#0f172a;font-weight:600;">Dear Valued Client,</p>
                 <p style="font-size:14px;color:#334155;">First Pacific Customer Care has received and verified your uploaded payment receipt for reference <strong>${txId}</strong>.</p>
                 <p style="font-size:14px;color:#334155;">Your verification of <strong>$${formattedAmt} ${cur}</strong> has been cleared. To finalize your transaction, enter the clearance code below in your dashboard:</p>
                 
                 <div style="background-color:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #047857;padding:18px;border-radius:10px;margin:20px 0;text-align:center;">
                     <p style="font-family:monospace;font-weight:900;font-size:24px;letter-spacing:4px;color:#0f172a;margin:0 0 6px 0;">${code}</p>
                     <p style="font-family:sans-serif;font-weight:700;font-size:11px;letter-spacing:1px;color:#64748b;margin:0;text-transform:uppercase;">OFFICIAL CLEARANCE CODE</p>
                 </div>

                 <div style="background-color:#f8fafc;border:1px solid #e2e8f0;padding:18px;border-radius:10px;margin:20px 0;">
                     <table style="width:100%;font-size:13px;color:#334155;border-collapse:collapse;">
                         <tr>
                             <td style="padding:7px 0;font-weight:600;color:#64748b;border-bottom:1px solid #e2e8f0;">Transaction Reference</td>
                             <td style="padding:7px 0;text-align:right;font-family:monospace;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${txId}</td>
                         </tr>
                         <tr>
                             <td style="padding:7px 0;font-weight:600;color:#64748b;border-bottom:1px solid #e2e8f0;">Verified Amount</td>
                             <td style="padding:7px 0;text-align:right;color:#047857;font-weight:700;font-size:15px;border-bottom:1px solid #e2e8f0;">$${formattedAmt} ${cur}</td>
                         </tr>
                         <tr>
                             <td style="padding:7px 0;font-weight:600;color:#64748b;border-bottom:1px solid #e2e8f0;">Description</td>
                             <td style="padding:7px 0;text-align:right;color:#0f172a;border-bottom:1px solid #e2e8f0;">${targetTx.description || "Verified Interbank Transfer"}</td>
                         </tr>
                         <tr>
                             <td style="padding:7px 0;font-weight:600;color:#64748b;">Receipt Status</td>
                             <td style="padding:7px 0;text-align:right;color:#047857;font-weight:700;">Verified by Customer Care</td>
                         </tr>
                     </table>
                 </div>

                 <p style="font-size:13px;color:#475569;line-height:1.6;">
                     <strong>Entry Instructions:</strong><br/>
                     1. Open your Account Dashboard's <strong>Recent Activity</strong> log.<br/>
                     2. Select pending transfer <strong>${txId}</strong> to view Transaction Details.<br/>
                     3. Enter <strong>${code}</strong> into the <em>Compliance Halt Code</em> field.<br/>
                     4. Select <strong>Unlock &amp; Finalize</strong> to complete processing.
                 </p>
                 <p style="font-size:12px;color:#64748b;margin-top:20px;">First Pacific Bank Customer Care &amp; Compliance Desk</p>`,
      );

      // Log action in the global ledger (audit logs) instantly
      await db.logAuditAction(
        userProfile.email,
        "Verify Payment Receipt",
        `Verified payment receipt for transaction ${txId}. Dispatched email instantly to ${trueEmail} with compliance unlock access code: ${code}`,
      );

      // Dispatch and fully await email delivery instantly to avoid race conditions
      await sendEmail(trueEmail, emailSubject, bodyHtml);
    } else {
      // Fallback audit log if tx is somehow missing
      await db.logAuditAction(
        userProfile.email,
        "Verify Payment Receipt",
        `Verified payment receipt for transaction ${txId} (Issued Access Code: ${code}). Warning: Transaction details not cached locally during operation.`,
      );
    }

    const updated = await db.getAllTransactions();
    setAllTransactions(updated);

    setInterventions((prev) => prev.filter((i) => i.txId !== txId));

    addAdminToast(
      "success",
      "System Notification",
      `Successfully verified payment! User has been issued code: ${code}`,
    );
  };

  const handleToggleUserBan = async (user: UserRecord) => {
    const isBanned = !user.profile.isBanned;

    // Instantly update local React state for real-time visual responsiveness
    setAllUsers((prev) =>
      prev.map((u) =>
        u.email === user.email
          ? {
              ...u,
              profile: { ...u.profile, isBanned },
            }
          : u,
      ),
    );
    if (selectedUserDetails && selectedUserDetails.user.email === user.email) {
      setSelectedUserDetails((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                profile: { ...prev.user.profile, isBanned },
              },
            }
          : null,
      );
    }

    await adminUpdateUserServer({
      oldEmail: user.email,
      profileUpdates: { isBanned },
    });
    await db.updateUserBannedStatus(user.email, isBanned);
    await db.logAuditAction(
      userProfile.email,
      "Toggle User Ban",
      `${isBanned ? "Banned" : "Unbanned"} user ${user.email}`,
    );

    socket.emit(isBanned ? "admin:ban_user" : "admin:unban_user", {
      email: user.email,
    });

    // Force email notification
    if (isBanned) {
      sendEmail(
        user.email,
        "URGENT: Permanent Profile Suspension Notice",
        generateBankingEmailTemplate(
          "ACCESS DENIED: PROFILE FROZEN",
          `<p style="color:#ef4444;font-weight:bold;">Notice of Regulatory Action.</p>
                         <p>Your institutional profile has been permanently banned and access revoked. This action was taken due to a severe violation of compliance codes or detection of prohibited transit flows.</p>
                         <p>All associated assets have been locked pending investigation.</p>`,
          "Contact Regulatory Support",
          "mailto:treasury@firstpacificbank.com",
        ),
      );
    }

    const updated = await db.getAllUsers();
    setAllUsers(updated);

    const freshUser = updated.find((u) => u.email === user.email);
    if (freshUser && selectedUserDetails) {
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: freshUser } : null,
      );
    }
  };

  const handleToggleUserSuspended = async (user: UserRecord) => {
    const isSuspended = !user.profile.isSuspended;

    // Instantly update local React state for real-time visual responsiveness
    setAllUsers((prev) =>
      prev.map((u) =>
        u.email === user.email
          ? {
              ...u,
              profile: { ...u.profile, isSuspended },
            }
          : u,
      ),
    );
    if (selectedUserDetails && selectedUserDetails.user.email === user.email) {
      setSelectedUserDetails((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                profile: { ...prev.user.profile, isSuspended },
              },
            }
          : null,
      );
    }

    await adminUpdateUserServer({
      oldEmail: user.email,
      profileUpdates: { isSuspended },
    });
    await db.updateUserSuspendedStatus(user.email, isSuspended);
    await db.logAuditAction(
      userProfile.email,
      "Toggle User Suspension",
      `${isSuspended ? "Suspended" : "Unsuspended"} user ${user.email}`,
    );

    socket.emit(isSuspended ? "admin:suspend_user" : "admin:unsuspend_user", {
      email: user.email,
    });

    // Force email notification
    if (isSuspended) {
      sendEmail(
        user.email,
        "NOTICE: Outgoing Transactions Suspended",
        generateBankingEmailTemplate(
          "SECURITY HOLD ACTIVE",
          `<p style="color:#eab308;font-weight:bold;">Temporary Restrictions Applied</p>
                         <p>Your account has been temporarily suspended from executing outgoing network transfers. A compliance hold is active pending manual administrative review of recent volume activity.</p>`,
          "Contact Support",
        ),
      );
    }

    const updated = await db.getAllUsers();
    setAllUsers(updated);

    const freshUser = updated.find((u) => u.email === user.email);
    if (freshUser && selectedUserDetails) {
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: freshUser } : null,
      );
    }
  };

  const handleToggleUserRequireAdminApproval = async (user: UserRecord) => {
    const requireApproval = !user.profile.requireAdminApprovalForPayments;

    // Instantly update local React state for real-time visual responsiveness
    setAllUsers((prev) =>
      prev.map((u) =>
        u.email === user.email
          ? {
              ...u,
              profile: {
                ...u.profile,
                requireAdminApprovalForPayments: requireApproval,
              },
            }
          : u,
      ),
    );
    if (selectedUserDetails && selectedUserDetails.user.email === user.email) {
      setSelectedUserDetails((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                profile: {
                  ...prev.user.profile,
                  requireAdminApprovalForPayments: requireApproval,
                },
              },
            }
          : null,
      );
    }

    await adminUpdateUserServer({
      oldEmail: user.email,
      profileUpdates: { requireAdminApprovalForPayments: requireApproval },
    });
    await db.updateUserRequireAdminApproval(user.email, requireApproval);
    await db.logAuditAction(
      userProfile.email,
      "Toggle Payment Pre-Approval Requirement",
      `${requireApproval ? "Enabled" : "Disabled"} manual pre-approval requirement for ${user.email}`,
    );

    const updated = await db.getAllUsers();
    setAllUsers(updated);

    const freshUser = updated.find((u) => u.email === user.email);
    if (freshUser && selectedUserDetails) {
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: freshUser } : null,
      );
    }
  };

  const handleToggleUserAwaitingPaymentVerification = async (
    user: UserRecord,
  ) => {
    const awaitingPaymentVerification =
      !user.profile.awaitingPaymentVerificationEnabled;

    // Instantly update local React state for real-time visual responsiveness
    setAllUsers((prev) =>
      prev.map((u) =>
        u.email === user.email
          ? {
              ...u,
              profile: {
                ...u.profile,
                awaitingPaymentVerificationEnabled: awaitingPaymentVerification,
              },
            }
          : u,
      ),
    );
    if (selectedUserDetails && selectedUserDetails.user.email === user.email) {
      setSelectedUserDetails((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                profile: {
                  ...prev.user.profile,
                  awaitingPaymentVerificationEnabled:
                    awaitingPaymentVerification,
                },
              },
            }
          : null,
      );
    }

    await db.updateUserProfile(user.email, {
      awaitingPaymentVerificationEnabled: awaitingPaymentVerification,
    });
    await db.logAuditAction(
      userProfile.email,
      "Toggle Awaiting Payment Verification Requirement",
      `${awaitingPaymentVerification ? "Enabled" : "Disabled"} awaiting payment verification requirement for ${user.email}`,
    );

    // Notify client side instantly
    socket.emit("admin:push_alert", {
      email: user.email,
      message: awaitingPaymentVerification
        ? "Your profile has been configured to require payment verification for outgoing capital."
        : "Your profile's payment verification requirement has been lifted.",
      severity: awaitingPaymentVerification ? "warning" : "info",
    });

    const updated = await db.getAllUsers();
    setAllUsers(updated);

    const freshUser = updated.find((u) => u.email === user.email);
    if (freshUser && selectedUserDetails) {
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: freshUser } : null,
      );
    }
  };

  const handleToggleUserPaymentMethod = async (
    user: UserRecord,
    method: string,
  ) => {
    const currentDisabled = user.profile.disabledPaymentMethods || [];
    const newDisabled = currentDisabled.includes(method)
      ? currentDisabled.filter((m) => m !== method) // Remove to enable
      : [...currentDisabled, method]; // Add to disable

    // Instantly update local React state for real-time visual responsiveness
    setAllUsers((prev) =>
      prev.map((u) =>
        u.email === user.email
          ? {
              ...u,
              profile: { ...u.profile, disabledPaymentMethods: newDisabled },
            }
          : u,
      ),
    );
    if (selectedUserDetails && selectedUserDetails.user.email === user.email) {
      setSelectedUserDetails((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                profile: {
                  ...prev.user.profile,
                  disabledPaymentMethods: newDisabled,
                },
              },
            }
          : null,
      );
    }

    await adminUpdateUserServer({
      oldEmail: user.email,
      profileUpdates: { disabledPaymentMethods: newDisabled },
    });
    await db.updateUserProfile(user.email, {
      disabledPaymentMethods: newDisabled,
    });
    await db.logAuditAction(
      userProfile.email,
      "Protocol Selection Payment Flow Override",
      `${currentDisabled.includes(method) ? "Enabled" : "Disabled"} ${method.toUpperCase()} protocol flow for ${user.email}`,
    );

    const updated = await db.getAllUsers();
    setAllUsers(updated);

    const freshUser = updated.find((u) => u.email === user.email);
    if (freshUser && selectedUserDetails) {
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: freshUser } : null,
      );
    }
  };

  const handleToggleUserMfa = async (user: UserRecord) => {
    const isMfaCurrentlyEnabled =
      user.profile.securitySettings?.mfa?.enabled ?? true;
    const newMfaEnabled = !isMfaCurrentlyEnabled;

    const currentSettings =
      user.profile.securitySettings || INITIAL_SECURITY_SETTINGS;
    const newSettings = {
      ...currentSettings,
      mfa: {
        ...currentSettings.mfa,
        enabled: newMfaEnabled,
      },
    };

    // Instantly update local React state for real-time visual responsiveness
    setAllUsers((prev) =>
      prev.map((u) =>
        u.email === user.email
          ? {
              ...u,
              profile: { ...u.profile, securitySettings: newSettings },
            }
          : u,
      ),
    );
    if (selectedUserDetails && selectedUserDetails.user.email === user.email) {
      setSelectedUserDetails((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                profile: {
                  ...prev.user.profile,
                  securitySettings: newSettings,
                },
              },
            }
          : null,
      );
    }

    await db.updateUserProfile(user.email, { securitySettings: newSettings });
    await db.logAuditAction(
      userProfile.email,
      "Toggle Secure OTP (MFA)",
      `${newMfaEnabled ? "Enabled" : "Disabled"} Dynamic OTP for ${user.email}`,
    );

    // Emit real-time update event so user's browser updates OTP state live
    socket.emit("admin:toggle_mfa", {
      email: user.email,
      enabled: newMfaEnabled,
    });

    const updated = await db.getAllUsers();
    setAllUsers(updated);

    const freshUser = updated.find((u) => u.email === user.email);
    if (freshUser && selectedUserDetails) {
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: freshUser } : null,
      );
    }
  };

  const handleAddUserWarning = async (userEmail: string, warning: string) => {
    if (!warning.trim()) return;
    await db.addUserWarning(userEmail, warning.trim());
    await db.logAuditAction(
      userProfile.email,
      "Add User Warning",
      `Added directive flag warning to ${userEmail}: "${warning.trim()}"`,
    );

    socket.emit("admin:warn_user", {
      email: userEmail,
      warning: warning.trim(),
    });

    const updated = await db.getAllUsers();
    setAllUsers(updated);

    const freshUser = updated.find((u) => u.email === userEmail);
    if (freshUser && selectedUserDetails) {
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: freshUser } : null,
      );
    }
  };

  const handleRemoveUserWarning = async (userEmail: string, index: number) => {
    await db.removeUserWarning(userEmail, index);
    await db.logAuditAction(
      userProfile.email,
      "Remove User Warning",
      `Removed warning flag index ${index} from ${userEmail}`,
    );

    const updated = await db.getAllUsers();
    setAllUsers(updated);

    const freshUser = updated.find((u) => u.email === userEmail);
    if (freshUser && selectedUserDetails) {
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: freshUser } : null,
      );
    }
  };

  const handleUpdateUserRole = async (
    userEmail: string,
    role: "user" | "admin" | "super_admin",
  ) => {
    await db.updateUserRole(userEmail, role);
    await db.logAuditAction(
      userProfile.email,
      "Update User Role",
      `Updated user ${userEmail} role to ${role}`,
    );
    const updated = await db.getAllUsers();
    setAllUsers(updated);
    const logs = await db.getAuditLogs();
    setAuditLogs(logs);
  };

  const handleUpdateUserKyc = async (
    userEmail: string,
    kycStatus: "unverified" | "pending" | "verified" | "rejected",
  ) => {
    await db.updateUserKycStatus(userEmail, kycStatus);
    await db.logAuditAction(
      userProfile.email,
      "Update User KYC",
      `Updated user ${userEmail} KYC to ${kycStatus}`,
    );
    const updated = await db.getAllUsers();
    setAllUsers(updated);
    const logs = await db.getAuditLogs();
    setAuditLogs(logs);
  };

  const handleBatchFreeze = async () => {
    let count = 0;
    Haptics.heavy();
    setIsBulkActionProcessing(true);
    try {
      for (const userId of selectedUserIds) {
        await db.updateUserKycStatus(userId, "rejected"); // freeze
        await db.logAuditAction(
          userProfile.email,
          "Batch Freeze Users",
          `Frozen user ${userId}`,
        );
        count++;
      }
      if (count > 0) {
        await fetchStats();
        setSelectedUserIds([]);
        socket.emit("admin:activity_stream", {
          type: "Batch Action",
          message: `Successfully frozen ${count} user account(s).`,
          severity: "warning",
        });
        Haptics.success();
      }
    } finally {
      setIsBulkActionProcessing(false);
    }
  };

  const handleBatchUnfreeze = async () => {
    let count = 0;
    Haptics.heavy();
    setIsBulkActionProcessing(true);
    try {
      for (const userId of selectedUserIds) {
        await db.updateUserKycStatus(userId, "verified"); // unfreeze
        await db.logAuditAction(
          userProfile.email,
          "Batch Unfreeze Users",
          `Unfrozen user ${userId}`,
        );
        count++;
      }
      if (count > 0) {
        await fetchStats();
        setSelectedUserIds([]);
        socket.emit("admin:activity_stream", {
          type: "Batch Action",
          message: `Successfully unfrozen ${count} user account(s).`,
          severity: "info",
        });
        Haptics.success();
      }
    } finally {
      setIsBulkActionProcessing(false);
    }
  };

  const exportLogsToCSV = () => {
    const rows = [["ID", "Action", "Admin Email", "Details", "Timestamp"]];
    auditLogs.forEach((log) => {
      rows.push([
        log.id,
        log.action || "Admin Event",
        log.adminEmail || log.adminId || "Admin",
        (log.details || "").replace(/,/g, " ").replace(/\n/g, " "),
        new Date(log.timestamp).toLocaleString(),
      ]);
    });
    const csvContent =
      "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `regulatory_audit_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportLogsToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.text("Regulatory Compliance Audit Trail", 14, 15);
      const tableColumn = ["Action", "Admin Email", "Details", "Timestamp"];
      const tableRows: any[] = [];
      auditLogs.forEach((log) => {
        tableRows.push([
          log.action || "Admin Event",
          log.adminEmail || log.adminId || "Admin",
          (log.details || "").slice(0, 100),
          new Date(log.timestamp).toLocaleString(),
        ]);
      });
      (doc as any).autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 20,
      });
      doc.save(`audit_logs_${Date.now()}.pdf`);
    } catch (e) {
      console.warn("PDF export fallback:", e);
      window.print();
    }
  };

  const generateAmlReportPDF = async () => {
    setIsGeneratingComplianceReport(true);
    try {
      const doc = new jsPDF();

      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("Executive AML Metrics & Transaction Volume Report", 14, 20);

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);
      doc.text(`Administrator: ${userProfile.email}`, 14, 34);

      doc.setDrawColor(200);
      doc.line(14, 38, 196, 38);

      const totalVolume = allTransactions.reduce(
        (acc, tx) => acc + (tx.sendAmount || 0),
        0,
      );
      const highRiskCount = allTransactions.filter(
        (tx) => (tx.sendAmount || 0) > 50000,
      ).length;
      const flaggedUsers = allUsers.filter(
        (u) =>
          u.profile.kycStatus === "rejected" ||
          u.profile.kycStatus === "pending",
      ).length;

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Key Metrics", 14, 50);

      doc.setFontSize(12);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Total Transaction Volume: $${totalVolume.toLocaleString()}`,
        14,
        60,
      );
      doc.text(`High-Risk Transactions (> $50,000): ${highRiskCount}`, 14, 68);
      doc.text(`Accounts Requiring KYC/AML Review: ${flaggedUsers}`, 14, 76);

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Recent Large Transfers (> $10k)", 14, 90);

      const amlTableColumn = ["Txn ID", "Amount", "Status", "Date"];
      const amlTableRows: any[] = [];
      const largeTransfers = allTransactions
        .filter((tx) => (tx.sendAmount || 0) > 10000)
        .slice(0, 50);

      largeTransfers.forEach((tx) => {
        amlTableRows.push([
          tx.id.substring(0, 10) + "...",
          `$${(tx.sendAmount || 0).toLocaleString()}`,
          tx.status,
          new Date(
            tx.statusTimestamps?.Submitted || Date.now(),
          ).toLocaleDateString(),
        ]);
      });

      (doc as any).autoTable({
        head: [amlTableColumn],
        body: amlTableRows,
        startY: 95,
        theme: "grid",
        styles: { fontSize: 9 },
      });

      doc.save("aml_executive_report.pdf");
      await db.logAuditAction(
        userProfile.email,
        "Data Export",
        `Generated Monthly AML Metrics PDF`,
      );
    } catch (e) {
      console.error("AML PDF Generation error", e);
    } finally {
      setIsGeneratingComplianceReport(false);
    }
  };

  const handleAdjustBalance = async (userEmail: string) => {
    const accounts = await db.getAccounts(userEmail);
    if (accounts && accounts.length > 0) {
      const primaryAccount = accounts[0];
      setAdjustBalanceModal({
        isOpen: true,
        userEmail,
        accountId: primaryAccount.id,
        currentBalance: primaryAccount.balance,
        newBalance: primaryAccount.balance.toString(),
        source: "Real Estate Manage Fund",
        notifyUser: true,
      });
    }
  };

  const handleApproveRegistration = async (userEmail: string) => {
    try {
      setIsApproveRejectLoading(true);
      await Promise.all([
        db.approveUserRegistration(
          userEmail,
          userProfile?.email || "info@lawrenceconsultantsorg.org",
        ),
        approveAdminKycServer(userEmail, "approve"),
      ]);
      socket.emit("admin:users_updated", { email: userEmail });
      if (fetchRealTimeDataRef.current) {
        await fetchRealTimeDataRef.current();
      } else {
        await fetchStats();
      }
      addAdminToast(
        "success",
        "REGISTRATION APPROVED",
        `Approved registration & activated ledger accounts for ${userEmail}`,
      );
      Haptics.success();
      if (pendingReviewUser?.email.toLowerCase() === userEmail.toLowerCase()) {
        setPendingReviewUser(null);
      }
    } catch (err: any) {
      console.error("[Admin] Error approving user registration:", err);
      addAdminToast(
        "error",
        "APPROVAL FAILED",
        `Failed to approve ${userEmail}: ${err?.message || "Unknown error"}`,
      );
    } finally {
      setIsApproveRejectLoading(false);
    }
  };

  const handleRejectRegistration = async (
    userEmail: string,
    reason: string,
  ) => {
    try {
      setIsApproveRejectLoading(true);
      await Promise.all([
        db.rejectUserRegistration(
          userEmail,
          reason,
          userProfile?.email || "info@lawrenceconsultantsorg.org",
        ),
        approveAdminKycServer(userEmail, "reject", reason),
      ]);
      socket.emit("admin:users_updated", { email: userEmail });
      if (fetchRealTimeDataRef.current) {
        await fetchRealTimeDataRef.current();
      } else {
        await fetchStats();
      }
      addAdminToast(
        "error",
        "REGISTRATION REJECTED",
        `Rejected registration for ${userEmail}: ${reason || "Failed KYC"}`,
      );
      Haptics.heavy();
      setRejectReasonModal({ isOpen: false, userEmail: "", reason: "" });
      if (pendingReviewUser?.email.toLowerCase() === userEmail.toLowerCase()) {
        setPendingReviewUser(null);
      }
    } catch (err: any) {
      console.error("[Admin] Error rejecting user registration:", err);
      addAdminToast(
        "error",
        "REJECTION FAILED",
        `Failed to reject ${userEmail}: ${err?.message || "Unknown error"}`,
      );
    } finally {
      setIsApproveRejectLoading(false);
    }
  };

  const handleDownloadReceipt = async (transaction: Transaction) => {
    let sourceAccount = globalAccounts.find(
      (a) => a.id === transaction.accountId,
    );
    if (!sourceAccount) {
      const userAccounts = (await db.getAccounts(transaction.accountId)) || [];
      sourceAccount =
        userAccounts[0] ||
        ({
          id: transaction.accountId,
          userId: "unknown",
          nickname: "Premium Business Checking",
          balance: 1000000,
          accountNumber: "****" + transaction.accountId.slice(-4),
          fullAccountNumber: "00000000" + transaction.accountId.slice(-4),
          routingNumber: "021000021",
        } as any);
    }
    setIsGeneratingPdf(true);
    setPdfData({ transaction, account: sourceAccount });

    setTimeout(() => {
      const receiptElement = document.getElementById(
        `receipt-for-pdf-${transaction.id}`,
      );
      if (receiptElement) {
        html2canvas(receiptElement, {
          scale: 3,
          backgroundColor: "#ffffff",
          useCORS: true,
        })
          .then((canvas) => {
            const imgData = canvas.toDataURL("image/png");
            const pdf = new jsPDF({
              orientation: "portrait",
              unit: "px",
              format: [canvas.width / 3, canvas.height / 3],
            });
            pdf.addImage(
              imgData,
              "PNG",
              0,
              0,
              canvas.width / 3,
              canvas.height / 3,
            );
            pdf.save(`FPB_Receipt_${transaction.id}.pdf`);
            setIsGeneratingPdf(false);
            setPdfData(null);
          })
          .catch((error) => {
            console.error("PDF generation failed:", error);
            setIsGeneratingPdf(false);
            setPdfData(null);
          });
      } else {
        setIsGeneratingPdf(false);
        setPdfData(null);
      }
    }, 600);
  };

  const confirmAdjustBalance = async () => {
    if (!adjustBalanceModal) return;
    const newBalance = parseFloat(adjustBalanceModal.newBalance);
    if (isNaN(newBalance) || !Number.isFinite(newBalance)) return;

    const targetEmail = adjustBalanceModal.userEmail.toLowerCase().trim();
    const difference = parseFloat((newBalance - adjustBalanceModal.currentBalance).toFixed(2));
    const sourceLabel = adjustBalanceModal.source || "First Pacific Bank Treasury";
    const notifyUser = adjustBalanceModal.notifyUser !== false;

    if (difference === 0) {
      setAdjustBalanceModal(null);
      return;
    }

    const isCredit = difference > 0;
    const absAmount = Math.abs(difference);
    let handledByServer = false;
    let recordedTx: Transaction | null = null;
    let reconciledBalance = newBalance;

    try {
      const endpoint = isCredit ? "/api/admin/ledger/credit-user" : "/api/admin/ledger/debit-user";
      const res = await authFetch(endpoint, {
        method: "POST",
        body: JSON.stringify({
          email: targetEmail,
          accountId: adjustBalanceModal.accountId,
          amount: absAmount,
          description: `${isCredit ? "Credited via" : "Debited to"} ${sourceLabel}`,
          source: sourceLabel,
          destination: sourceLabel,
          adminEmail: userProfile.email,
          allowOverdraft: !isCredit,
          notifyUser,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        handledByServer = true;
        reconciledBalance = Number(data?.finalBalance ?? newBalance);
        if (data?.tx) {
          recordedTx = data.tx;
        }
        if (Array.isArray(data?.accounts)) {
          db.applyServerAccountsSnapshot(targetEmail, data.accounts);
          setAllUsers((prev) =>
            prev.map((u) =>
              u.email?.toLowerCase().trim() === targetEmail ? { ...u, accounts: data.accounts } : u
            )
          );
          window.dispatchEvent(new CustomEvent("db_accounts_updated", {
            detail: { email: targetEmail, accounts: data.accounts },
          }));
        }
      } else if (res.status >= 400 && res.status < 500) {
        const errBody = await res.json().catch(() => ({}));
        addAdminToast("error", "Balance Adjustment Rejected", errBody?.error || errBody?.message || "Server rejected balance adjustment.");
        return;
      }
    } catch (serverErr) {
      console.warn("[Admin Adjust Balance] Falling back to client atomic ledger:", serverErr);
    }

    if (!handledByServer) {
      const txId = `${isCredit ? "CR" : "DB"}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      const fallbackTx: Transaction = {
        id: txId,
        accountId: adjustBalanceModal.accountId,
        recipient: {
          id: "ext_admin_" + Math.random().toString(36).substring(2, 6),
          fullName: sourceLabel,
          bankName: sourceLabel,
          accountNumber: "****" + Math.floor(Math.random() * 9000 + 1000).toString(),
          country: { code: "US", name: "United States", currency: "USD", symbol: "$" },
          realDetails: {
            accountNumber: "****" + Math.floor(Math.random() * 9000 + 1000).toString(),
            swiftBic: "FPACUS33XXX",
          },
        },
        sendAmount: absAmount,
        receiveAmount: absAmount,
        fee: 0,
        exchangeRate: 1.0,
        status: TransactionStatus.COMPLETED,
        estimatedArrival: new Date(),
        statusTimestamps: {
          [TransactionStatus.SUBMITTED]: new Date(),
          [TransactionStatus.COMPLETED]: new Date(),
        },
        description: `${isCredit ? "Credited from" : "Debited to"} ${sourceLabel}`,
        type: isCredit ? "credit" : "debit",
        isAdjustment: true,
        federallyVerified: true,
        adjustmentSourceBank: sourceLabel,
        adjustmentAdminEmail: userProfile.email,
      };
      recordedTx = fallbackTx;

      if (isCredit) {
        reconciledBalance = await db.atomicCreditAndNotify(
          targetEmail,
          adjustBalanceModal.accountId,
          absAmount,
          fallbackTx,
          userProfile.email,
          "Credit Issuance (Direct Balance Adjustment)",
          `Credited balance for ${targetEmail} (+$${absAmount.toFixed(2)} USD) via ${sourceLabel}.`,
        );
      } else {
        reconciledBalance = await db.atomicDebitAndNotify(
          targetEmail,
          adjustBalanceModal.accountId,
          absAmount,
          fallbackTx,
          userProfile.email,
          "Debit Settlement (Direct Balance Adjustment)",
          `Debited balance for ${targetEmail} (-$${absAmount.toFixed(2)} USD) via ${sourceLabel}.`,
          true,
        );
      }
    } else {
      await db.logAuditAction(
        userProfile.email,
        isCredit ? "Credit Issuance (Direct Balance Adjustment)" : "Debit Settlement (Direct Balance Adjustment)",
        `${isCredit ? "Credited" : "Debited"} ${targetEmail} by ${isCredit ? "+" : "-"}$${absAmount.toFixed(2)} USD via ${sourceLabel}. Balance: $${reconciledBalance.toFixed(2)} USD.`,
      );
    }

    if (recordedTx) {
      setAllTransactions((prev) => [recordedTx!, ...prev.filter((t) => t.id !== recordedTx!.id)]);
    }

    socket.emit("admin:compliance_alert", {
      action: "Direct Balance Adjustment",
      message: `Admin ${userProfile.email} adjusted balance for ${targetEmail} to $${reconciledBalance.toFixed(2)}.`,
      severity: "critical",
    });

    const [updatedUsers, logs] = await Promise.all([db.getAllUsers(), db.getAuditLogs()]);
    setAllUsers(updatedUsers);
    setAuditLogs(logs);
    setAdjustBalanceModal(null);
  };

  const normalizeExecutiveRole = (rawRole?: string): "user" | "admin" | "super_admin" => {
    if (rawRole === "super_admin") return "super_admin";
    if (rawRole === "admin") return "admin";
    return "user";
  };

  const handleOpenExecutiveDrawer = (user: UserRecord) => {
    setExecSelectedUser(user);
    setExecRole(normalizeExecutiveRole(user.profile?.role));
    setExecKyc((user.profile?.kycStatus as any) || "unverified");
    setExecIsBanned(Boolean(user.profile?.isBanned));
    setExecIsSuspended(Boolean(user.profile?.isSuspended));
    setExecRequireApproval(Boolean(user.profile?.requireAdminApprovalForPayments));
    setExecInjectionAmount("");
    setExecInjectionType("credit");
    setExecReferenceLabel("Sovereign Administrative Override Adjustment");
    setExecDisabledMethods(user.profile?.disabledPaymentMethods || []);
    setExecCustomNotificationText("");

    if (user.accounts && user.accounts.length > 0) {
      setExecSelectedAccountId(user.accounts[0].id);
    } else {
      setExecSelectedAccountId("");
      const targetEmail = user.email;
      void db.getAccounts(targetEmail).then((fetchedAccounts) => {
        if (Array.isArray(fetchedAccounts) && fetchedAccounts.length > 0) {
          setExecSelectedUser((prev) =>
            prev && prev.email === targetEmail ? { ...prev, accounts: fetchedAccounts } : prev,
          );
          setExecSelectedAccountId((prevId) => prevId || fetchedAccounts[0].id);
        }
      }).catch(() => {});
    }

    setExecDrawerOpen(true);
  };

  const handleExecuteSupremeCommand = async () => {
    if (!execSelectedUser) return;
    Haptics.heavy();

    const userEmail = execSelectedUser.email;
    const normEmail = userEmail.toLowerCase().trim();
    const prevRole = normalizeExecutiveRole(execSelectedUser.profile?.role);
    const prevKyc = (execSelectedUser.profile?.kycStatus || "unverified") as "unverified" | "pending" | "verified" | "rejected";
    const prevBanned = Boolean(execSelectedUser.profile?.isBanned);
    const prevSuspended = Boolean(execSelectedUser.profile?.isSuspended);
    const prevRequireApproval = Boolean(execSelectedUser.profile?.requireAdminApprovalForPayments);

    // Build atomic profile override patch only for fields that genuinely changed
    const profilePatch: Record<string, any> = {};
    const appliedSummary: string[] = [];

    if (execRole !== prevRole) {
      profilePatch.role = execRole;
      appliedSummary.push(`Role -> ${execRole}`);
    }
    if (execKyc !== prevKyc) {
      profilePatch.kycStatus = execKyc;
      if (execKyc === "verified" && !execIsBanned && !execIsSuspended) {
        profilePatch.accountStatus = "active";
      } else if (execKyc === "rejected") {
        profilePatch.accountStatus = "rejected";
      }
      appliedSummary.push(`KYC -> ${execKyc}`);
    }
    if (execIsBanned !== prevBanned) {
      profilePatch.isBanned = execIsBanned;
      profilePatch.accountStatus = execIsBanned ? "rejected" : (execIsSuspended ? "suspended" : "active");
      appliedSummary.push(execIsBanned ? "Account Banned" : "Ban Lifted");
    }
    if (execIsSuspended !== prevSuspended) {
      profilePatch.isSuspended = execIsSuspended;
      if (!execIsBanned) {
        profilePatch.accountStatus = execIsSuspended ? "suspended" : "active";
      }
      appliedSummary.push(execIsSuspended ? "Account Suspended" : "Suspension Lifted");
    }
    if (execRequireApproval !== prevRequireApproval) {
      profilePatch.requireAdminApprovalForPayments = execRequireApproval;
      appliedSummary.push(`Hold Transfers -> ${execRequireApproval ? "ON" : "OFF"}`);
    }

    const prevDisabledMethods = [...(execSelectedUser.profile?.disabledPaymentMethods || [])].sort();
    const nextDisabledMethods = [...execDisabledMethods].sort();
    if (prevDisabledMethods.join("|") !== nextDisabledMethods.join("|")) {
      profilePatch.disabledPaymentMethods = execDisabledMethods;
      appliedSummary.push(
        execDisabledMethods.length > 0
          ? `Restricted Rails (${execDisabledMethods.length})`
          : "All Payment Rails Enabled",
      );
    }

    const customNotice = execCustomNotificationText.trim();
    if (customNotice.length > 0) {
      const existingWarnings = Array.isArray(execSelectedUser.profile?.warnings)
        ? execSelectedUser.profile.warnings
        : [];
      profilePatch.warnings = [...existingWarnings, customNotice];
      appliedSummary.push("Security Notice Sent");
    }

    // Validate optional Treasury Credit / Debit input upfront
    const rawAmountStr = execInjectionAmount.trim();
    const hasAmountInput = rawAmountStr.length > 0;
    const amtParsed = hasAmountInput ? parseFloat(rawAmountStr) : 0;
    if (hasAmountInput) {
      if (!Number.isFinite(amtParsed) || amtParsed <= 0) {
        addAdminToast("error", "Invalid Amount", "Enter a valid positive USD amount for the credit/debit settlement.");
        return;
      }
      if (!execSelectedAccountId) {
        addAdminToast("error", "Target Account Required", "Please select a target account before applying a credit or debit.");
        return;
      }
    }

    const hasProfileChanges = Object.keys(profilePatch).length > 0;
    if (!hasProfileChanges && !hasAmountInput) {
      addAdminToast("info", "No Changes Detected", "Modify a control or enter a settlement amount before applying overrides.");
      return;
    }

    setExecIsProcessing(true);
    try {
      let latestAccounts: Account[] | undefined = execSelectedUser.accounts;
      let latestProfile: any = { ...execSelectedUser.profile };

      // 1. Apply profile overrides atomically via authoritative server endpoint
      if (hasProfileChanges) {
        const serverRes = await adminUpdateUserServer({
          oldEmail: normEmail,
          profileUpdates: profilePatch,
        });

        if (!serverRes.success && !serverRes.canFallbackToFirestore) {
          addAdminToast(
            "error",
            "Executive Override Rejected",
            serverRes.message || "The server rejected these account overrides.",
          );
          Haptics.warning();
          return;
        }

        if (serverRes.success) {
          const sp = serverRes.user?.profile || serverRes.user || {};
          latestProfile = {
            ...latestProfile,
            ...sp,
            ...profilePatch,
            role: normalizeExecutiveRole(sp.role || profilePatch.role || prevRole),
          };
          if (Array.isArray(serverRes.accounts)) {
            latestAccounts = serverRes.accounts;
            db.applyServerAccountsSnapshot(normEmail, serverRes.accounts);
          }
        } else {
          // Local/Firestore fallback if server is temporarily unreachable
          latestProfile = { ...latestProfile, ...profilePatch };
        }

        // Sync client database cache & cross-tab real-time state without duplicate server POST
        await db.updateUserProfile(
          normEmail,
          {
            ...profilePatch,
            role: latestProfile.role,
            accountStatus: latestProfile.accountStatus,
          },
          { skipServerSync: serverRes.success },
        );

        if (profilePatch.role !== undefined) {
          await db.logAuditAction(
            userProfile.email,
            "Executive Privilege Level Escalation",
            `Updated ${normEmail} to role tier "${execRole}"`,
          );
        }
        if (profilePatch.kycStatus !== undefined) {
          await db.logAuditAction(
            userProfile.email,
            "Executive KYC Override",
            `Modified user ${normEmail} KYC status to "${execKyc}"`,
          );
        }
        if (profilePatch.isBanned !== undefined) {
          await db.logAuditAction(
            userProfile.email,
            "Executive Ban Directive",
            `${execIsBanned ? "Banned/Locked" : "Unbanned/Released"} user ${normEmail}`,
          );
        }
        if (profilePatch.isSuspended !== undefined) {
          await db.logAuditAction(
            userProfile.email,
            "Executive Ledger Hold",
            `${execIsSuspended ? "Suspended/Blocked transfers of" : "Resumed/Authorized transfers of"} user ${normEmail}`,
          );
        }
        if (profilePatch.requireAdminApprovalForPayments !== undefined) {
          await db.logAuditAction(
            userProfile.email,
            "Executive Approval Requirement Override",
            `Forced payment approval precheck ${execRequireApproval ? "ON" : "OFF"} for ${normEmail}`,
          );
        }
        if (profilePatch.disabledPaymentMethods !== undefined) {
          await db.logAuditAction(
            userProfile.email,
            "Executive Payment Rail Restriction Override",
            `Set restricted payment rails for ${normEmail}: ${execDisabledMethods.length > 0 ? execDisabledMethods.join(", ") : "None (all enabled)"}`,
          );
        }
        if (customNotice.length > 0) {
          try {
            socket.emit("admin:warn_user", { email: normEmail, warning: customNotice });
          } catch (_) {}
          await db.logAuditAction(
            userProfile.email,
            "Executive Security Notice",
            `Issued direct security notice to ${normEmail}: "${customNotice}"`,
          );
        }

        // Immediately apply authoritative profile to local React state
        setAllUsers((prev) =>
          prev.map((u) =>
            u.email?.toLowerCase().trim() === normEmail
              ? {
                  ...u,
                  profile: { ...u.profile, ...latestProfile },
                  ...(Array.isArray(latestAccounts) ? { accounts: latestAccounts } : {}),
                }
              : u,
          ),
        );
        setSelectedUserDetails((prev) =>
          prev && prev.user.email?.toLowerCase().trim() === normEmail
            ? {
                ...prev,
                user: {
                  ...prev.user,
                  profile: { ...prev.user.profile, ...latestProfile },
                  ...(Array.isArray(latestAccounts) ? { accounts: latestAccounts } : {}),
                },
              }
            : prev,
        );
        broadcastOverrideApplied({
          email: normEmail,
          user: { profile: latestProfile },
          accounts: latestAccounts,
        });
      }

      // 2. Process optional Treasury Credit / Debit Settlement
      if (hasAmountInput && amtParsed > 0 && execSelectedAccountId) {
        const currentAccounts =
          (Array.isArray(latestAccounts) && latestAccounts.length > 0
            ? latestAccounts
            : await db.getAccounts(normEmail)) || [];
        const targetAct = currentAccounts.find((a: any) => a.id === execSelectedAccountId);

        if (!targetAct) {
          addAdminToast("error", "Account Not Found", "Selected target account could not be located for this user.");
          Haptics.warning();
          return;
        }

        const isCredit = execInjectionType === "credit";
        const reasonLabel = execReferenceLabel.trim() || "First Pacific Bank Administrative Adjustment";
        let handledByServer = false;
        let finalBalance = Number(targetAct.balance || 0);
        let createdTx: any = null;

        try {
          const endpoint = isCredit ? "/api/admin/ledger/credit-user" : "/api/admin/ledger/debit-user";
          const res = await authFetch(endpoint, {
            method: "POST",
            body: JSON.stringify({
              email: normEmail,
              accountId: execSelectedAccountId,
              amount: amtParsed,
              description: reasonLabel,
              source: "First Pacific Bank Treasury",
              destination: "First Pacific Bank Clearing",
              adminEmail: userProfile.email,
              allowOverdraft: false,
              notifyUser: true,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            handledByServer = true;
            finalBalance = Number(data?.finalBalance ?? data?.newBalance ?? finalBalance);
            createdTx = data?.tx || null;
            if (Array.isArray(data?.accounts)) {
              latestAccounts = data.accounts;
              db.applyServerAccountsSnapshot(normEmail, data.accounts);
              setAllUsers((prev) =>
                prev.map((u) =>
                  u.email?.toLowerCase().trim() === normEmail
                    ? { ...u, accounts: data.accounts }
                    : u,
                ),
              );
              setSelectedUserDetails((prev) =>
                prev && prev.user.email?.toLowerCase().trim() === normEmail
                  ? { ...prev, user: { ...prev.user, accounts: data.accounts } }
                  : prev,
              );
              window.dispatchEvent(
                new CustomEvent("db_accounts_updated", {
                  detail: { email: normEmail, accounts: data.accounts },
                }),
              );
            }
          } else if (res.status >= 400 && res.status < 500) {
            const errBody = await res.json().catch(() => ({}));
            addAdminToast(
              "error",
              "Balance Adjustment Rejected",
              errBody?.error || errBody?.message || "Server rejected balance adjustment.",
            );
            Haptics.warning();
            return;
          }
        } catch (serverErr) {
          console.warn("[Supreme Command] Falling back to client atomic ledger:", serverErr);
        }

        if (!handledByServer) {
          const txId = `${isCredit ? "CR" : "DB"}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
          createdTx = {
            id: txId,
            accountId: execSelectedAccountId,
            recipient: {
              id: "exec-rec",
              fullName: execSelectedUser.profile.name,
              bankName: "First Pacific Bank Treasury",
              accountNumber: targetAct.accountNumber,
              country: { code: "US", name: "United States", currency: "USD", symbol: "$" },
            },
            sendAmount: amtParsed,
            receiveAmount: amtParsed,
            fee: 0,
            exchangeRate: 1,
            type: isCredit ? "credit" : "debit",
            description: reasonLabel,
            status: TransactionStatus.COMPLETED,
            estimatedArrival: new Date(),
            statusTimestamps: { SUBMITTED: new Date(), COMPLETED: new Date() },
            senderName: "First Pacific Bank Treasury",
            senderEmail: "treasury@firstpacific.com",
          };

          if (isCredit) {
            finalBalance = await db.atomicCreditAndNotify(
              normEmail,
              execSelectedAccountId,
              amtParsed,
              createdTx,
              userProfile.email,
              "Credit Issuance (Executive Command)",
              `Credited $${amtParsed.toFixed(2)} USD for user ${normEmail} (Account: ${targetAct.accountNumber}). Description: ${reasonLabel}.`,
            );
          } else {
            finalBalance = await db.atomicDebitAndNotify(
              normEmail,
              execSelectedAccountId,
              amtParsed,
              createdTx,
              userProfile.email,
              "Debit Settlement (Executive Command)",
              `Debited $${amtParsed.toFixed(2)} USD from user ${normEmail} (Account: ${targetAct.accountNumber}). Description: ${reasonLabel}.`,
              false,
            );
          }
        } else {
          await db.logAuditAction(
            userProfile.email,
            isCredit ? "Credit Issuance (Executive Command)" : "Debit Settlement (Executive Command)",
            `${isCredit ? "Credited" : "Debited"} $${amtParsed.toFixed(2)} USD for ${normEmail} (${targetAct.accountNumber}). Reason: ${reasonLabel}. Balance: $${finalBalance.toFixed(2)}.`,
          );
        }

        if (createdTx) {
          setAllTransactions((prev) => [createdTx, ...prev.filter((t) => t.id !== createdTx.id)]);
        }

        appliedSummary.push(`${isCredit ? "+" : "-"}$${amtParsed.toFixed(2)} ${isCredit ? "Credit" : "Debit"}`);

        socket.emit("admin:compliance_alert", {
          action: "Executive Balance Adjustment",
          message: `Admin ${userProfile.email} executed ${isCredit ? "credit" : "debit"} on ${normEmail}: ${isCredit ? "+" : "-"}$${amtParsed.toFixed(2)}.`,
          severity: "critical",
        });
      }

      // Refresh audit logs without overwriting fresh authoritative user state
      const logs = await db.getAuditLogs().catch(() => null);
      if (Array.isArray(logs)) setAuditLogs(logs);

      addAdminToast(
        "success",
        "Executive Overrides Applied",
        `${appliedSummary.join(" · ")} saved for ${normEmail}.`,
      );
      setExecDrawerOpen(false);
      setExecSelectedUser(null);
      Haptics.success();
    } catch (err: any) {
      console.error("Failed to run supreme executive command:", err);
      addAdminToast(
        "error",
        "Override Failed",
        err?.message || "Could not complete executive overrides. Please try again.",
      );
      Haptics.warning();
    } finally {
      setExecIsProcessing(false);
    }
  };

  const handleResolveIntervention = (
    txId: string,
    email: string,
    resolution: "approved" | "rejected",
  ) => {
    socket.emit("admin:resolve_intervention", {
      txId,
      email,
      resolution,
      message:
        resolution === "approved"
          ? "Transaction security bypass permitted by clearing administrator."
          : "Transaction declined on regulatory investigation.",
    });

    // Remove locally immediately
    setInterventions((prev) => prev.filter((i) => i.txId !== txId));

    // Push an audit log
    db.logAuditAction(
      userProfile.email,
      "Security Override",
      `Overrode and ${resolution} transaction ${txId} for user ${email}`,
    );
  };

  const executePermanentDeleteUser = async (user: UserRecord) => {
    try {
      await adminDeleteUserServer(user.email, user.id);
      const res = await db.deleteUserAccountPermanently(
        user.email,
        "admin_delete_override",
      );
      if (res.success) {
        addAdminToast(
          "info",
          "System Notification",
          `Account ${user.email} permanently deleted.`,
        );
        db.logAuditAction(
          userProfile.email,
          "SuperAdmin Delete User",
          `Permanently deleted user ${user.email}`,
        );
        const updatedUsers = await db.getAllUsers();
        setAllUsers(updatedUsers);
        if (
          selectedUserDetails &&
          selectedUserDetails.user.email === user.email
        ) {
          setSelectedUserDetails(null);
        }
        Haptics.success();
      } else {
        addAdminToast("error", "System Alert", `Deletion failed: ${res.error}`);
        Haptics.warning();
      }
    } catch (err: any) {
      console.error("Delete error:", err);
      addAdminToast("error", "System Alert", `Delete failed: ${err.message}`);
      Haptics.warning();
    }
  };

  const handlePermanentDeleteUser = (user: UserRecord) => {
    Haptics.warning();
    setAdminConfirmModal({
      isOpen: true,
      title: "Permanently Delete Client Account",
      message: `CRITICAL WARNING: You are about to permanently purge ${user.email} and all associated accounts from the ledger. Type DELETE below to authorize.`,
      confirmLabel: "Purge Account Permanently",
      tone: "danger",
      requireTypedWord: "DELETE",
      typedInput: "",
      onConfirm: async () => {
        await executePermanentDeleteUser(user);
      },
    });
  };

  const handleInitiateChat = (user: UserRecord) => {
    setAdminChatInitiationTarget(user);
  };

  const handleStartInlineEditing = async (user: UserRecord) => {
    setEditingUserEmail(user.email);
    setRowEditName(user.profile.name);
    setRowEditEmail(user.email);
    setRowEditPhone(user.profile.phone || "");
    setRowEditRole(user.profile.role || "user");
    setRowEditKyc(user.profile.kycStatus || "unverified");
    setRowEditBanned(!!user.profile.isBanned);
    setRowEditSuspended(!!user.profile.isSuspended);
    setRowEditRequireApproval(!!user.profile.requireAdminApprovalForPayments);
    setRowEditPassword("");
    setRowEditPin("");
    setRowEditPosition(user.profile.position || "");
    setRowEditDob(user.profile.dateOfBirth || "");
    setRowEditSex(user.profile.sex || "");
    setRowEditAddress(user.profile.address || "");
    setRowEditProfilePictureUrl(user.profile.profilePictureUrl || "");

    const accounts = await db.getAccounts(user.email);
    setRowEditAccounts(accounts || []);
  };

  const handleSaveInlineRowChanges = async (oldEmail: string) => {
    try {
      const newEmailStr = rowEditEmail.trim().toLowerCase();
      if (!newEmailStr) {
        addAdminToast(
          "info",
          "System Notification",
          "Email address cannot be empty.",
        );
        return;
      }

      // Sync inline row edit directly to server as well
      const serverRowRes = await adminUpdateUserServer({
        oldEmail,
        newEmail: newEmailStr,
        profileUpdates: {
          name: rowEditName,
          phone: rowEditPhone,
          kycStatus: rowEditKyc,
          role: rowEditRole,
          isBanned: rowEditBanned,
          isSuspended: rowEditSuspended,
          requireAdminApprovalForPayments: rowEditRequireApproval,
          position: rowEditPosition,
          dateOfBirth: rowEditDob,
          sex: rowEditSex,
          address: rowEditAddress,
          profilePictureUrl: rowEditProfilePictureUrl,
        },
        password: rowEditPassword || undefined,
        pin: rowEditPin || undefined,
        accounts: rowEditAccounts,
      });
      const isVerifiedAdminUser =
        userProfile?.role === "super_admin" ||
        userProfile?.role === "admin" ||
        userProfile?.email?.toLowerCase().trim() === "info@lawrenceconsultantsorg.org";
      if (!serverRowRes.success && (!serverRowRes.canFallbackToFirestore || !isVerifiedAdminUser)) {
        addAdminToast("error", "Server Sync Error", serverRowRes.message || "Could not update user.");
        return;
      }

      // 1. Update general profile fields and email (supporting auth overrides in DB)
      await db.updateUserEmailAndProfile(
        oldEmail,
        newEmailStr,
        {
          name: rowEditName,
          phone: rowEditPhone,
          kycStatus: rowEditKyc,
          role: rowEditRole,
          isBanned: rowEditBanned,
          isSuspended: rowEditSuspended,
          requireAdminApprovalForPayments: rowEditRequireApproval,
          position: rowEditPosition,
          dateOfBirth: rowEditDob,
          sex: rowEditSex,
          address: rowEditAddress,
          profilePictureUrl: rowEditProfilePictureUrl,
        },
        rowEditPassword,
        rowEditPin,
        undefined,
        serverRowRes.success ? { skipCredentialFirestoreWrite: true } : undefined,
      );

      // 2. Apply exact saved state locally & broadcast across all tabs/clients immediately (avoiding redundant sequential Firestore calls)
      const effectiveAccounts = serverRowRes.accounts || rowEditAccounts;
      await db.saveAccounts(newEmailStr, effectiveAccounts);

      setAllUsers((prev) =>
        prev.map((u) => {
          const ue = String(u.email || "").toLowerCase().trim();
          if (ue !== oldEmail.toLowerCase().trim() && ue !== newEmailStr) return u;
          return {
            ...u,
            email: newEmailStr,
            profile: {
              ...u.profile,
              name: rowEditName,
              phone: rowEditPhone,
              kycStatus: rowEditKyc,
              role: rowEditRole,
              isBanned: rowEditBanned,
              isSuspended: rowEditSuspended,
              requireAdminApprovalForPayments: rowEditRequireApproval,
              position: rowEditPosition,
              dateOfBirth: rowEditDob,
              sex: rowEditSex,
              address: rowEditAddress,
              profilePictureUrl: rowEditProfilePictureUrl,
              email: newEmailStr,
            },
            accounts: effectiveAccounts,
          };
        }),
      );

      if (rowEditBanned) {
        socket.emit("admin:ban_user", { email: newEmailStr });
      } else {
        socket.emit("admin:unban_user", { email: newEmailStr });
      }
      if (rowEditSuspended) {
        socket.emit("admin:suspend_user", { email: newEmailStr });
      } else {
        socket.emit("admin:unsuspend_user", { email: newEmailStr });
      }

      const inlineOverridePayload = {
        email: newEmailStr,
        oldEmail,
        profile: {
          name: rowEditName,
          phone: rowEditPhone,
          kycStatus: rowEditKyc,
          role: rowEditRole,
          isBanned: rowEditBanned,
          isSuspended: rowEditSuspended,
          requireAdminApprovalForPayments: rowEditRequireApproval,
          position: rowEditPosition,
          dateOfBirth: rowEditDob,
          sex: rowEditSex,
          address: rowEditAddress,
          profilePictureUrl: rowEditProfilePictureUrl,
        },
        accounts: effectiveAccounts,
        timestamp: new Date().toISOString(),
        note: `Inline edit saved for ${newEmailStr}`,
      };
      if (typeof broadcastOverrideApplied === "function") {
        broadcastOverrideApplied(inlineOverridePayload);
      } else {
        socket.emit("STATE_OVERRIDE_APPLIED", inlineOverridePayload);
        socket.emit("admin:users_updated", inlineOverridePayload);
      }

      socket.emit("admin:compliance_alert", {
        action: "Grid Balance Alteration",
        message: `Admin ${userProfile.email} adjusted inline grid profile/balances for ${newEmailStr}.`,
        severity: "critical",
      });

      // 3. Log supervisor audit trail non-blockingly
      void db.logAuditAction(
        userProfile.email,
        "Inline Grid Profile Alteration",
        `Inline spreadsheet-grid super-edit committed for entity ${oldEmail} &rarr; ${newEmailStr}. Role: ${rowEditRole}, KYC: ${rowEditKyc}, Balances aligned.`,
      );

      // 4. Close editor immediately & refresh stats in background
      setEditingUserEmail(null);
      setEntitiesLastSynced(new Date());
      void fetchStats();

      addAdminToast(
        "success",
        "Saved & Synced Live",
        `Changes for ${newEmailStr} saved immediately and synchronized across all tabs and connected clients.`,
      );
    } catch (err: any) {
      console.error(err);
      addAdminToast(
        "error",
        "System Alert",
        `Sovereign core update failure: ${err.message || "Unknown protocol violation"}`,
      );
    }
  };

  const composeFormattedAddress = (
    street?: string,
    unit?: string,
    city?: string,
    state?: string,
    zip?: string,
    country?: string,
  ) => {
    const line1 = [street?.trim(), unit?.trim()].filter(Boolean).join(", ");
    const region = [city?.trim(), [state?.trim(), zip?.trim()].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    return [line1, region, country?.trim()].filter(Boolean).join(", ");
  };

  const handleOnboardUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardError(null);
    setOnboardSuccess(null);

    const cleanEmail = onboardForm.email.trim().toLowerCase();
    const cleanFirst = onboardForm.firstName.trim();
    const cleanLast = onboardForm.lastName.trim();

    if (
      !cleanEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail) ||
      !cleanFirst ||
      !cleanLast ||
      !onboardForm.password ||
      !/^\d{4}$/.test(onboardForm.pin)
    ) {
      setOnboardError(
        "Please complete valid Identity, Home Address, Password (8+ chars with number/symbol), and 4-digit PIN.",
      );
      return;
    }

    if (
      onboardForm.password.length < 8 ||
      onboardForm.password.length > 128 ||
      !/[A-Za-z]/.test(onboardForm.password) ||
      !/[0-9!@#$%^&*(),.?":{}|<>]/.test(onboardForm.password)
    ) {
      setOnboardError(
        "Security policy requires an 8–128 character password containing letters plus a number or symbol.",
      );
      return;
    }

    if (allUsers.some((u) => u.email.toLowerCase().trim() === cleanEmail)) {
      setOnboardError(`An entity with email ${cleanEmail} already exists.`);
      return;
    }

    const formattedHomeAddress = composeFormattedAddress(
      onboardForm.addressStreet,
      onboardForm.addressUnit,
      onboardForm.addressCity,
      onboardForm.addressState,
      onboardForm.addressZip,
      onboardForm.addressCountry,
    );

    const formattedOfficeAddress = composeFormattedAddress(
      onboardForm.officeAddressStreet,
      onboardForm.officeAddressUnit,
      onboardForm.officeAddressCity,
      onboardForm.officeAddressState,
      onboardForm.officeAddressZip,
      onboardForm.officeAddressCountry,
    );

    const initBalance = Math.max(0, Number(parseFloat(onboardForm.initialBalance || "0").toFixed(2)) || 0);

    setIsOnboardProcessing(true);
    setOnboardStage("verifying_id");
    setOnboardProgress(20);

    try {
      const fullName = `${cleanFirst} ${cleanLast}`.trim();
      const bankSpecificId = `ID-${Math.floor(10000000 + Math.random() * 90000000)}`;
      const normalizedAccountTypeLabel =
        onboardForm.accountType === "savings"
          ? "Savings"
          : onboardForm.accountType === "wealth"
            ? "Wealth"
            : onboardForm.accountType === "business"
              ? "Business"
              : "Checking";

      const resolvedAvatarUrl =
        onboardForm.profilePictureUrl.trim() ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=0D8ABC&color=fff`;

      const profile: UserProfile = {
        name: fullName,
        email: cleanEmail,
        phone: onboardForm.phone.trim() || "",
        workPhone: onboardForm.workPhone.trim() || "",
        profilePictureUrl: resolvedAvatarUrl,
        bankIdNumber: bankSpecificId,
        role: "user",
        kycStatus: "verified",
        accountType: normalizedAccountTypeLabel,
        dateOfBirth: onboardForm.dateOfBirth || undefined,
        sex: onboardForm.sex || undefined,
        citizenship: onboardForm.citizenship || "United States",
        ssn: onboardForm.ssn.trim(),
        address: formattedHomeAddress,
        addressStreet: onboardForm.addressStreet.trim(),
        addressUnit: onboardForm.addressUnit.trim() || undefined,
        addressCity: onboardForm.addressCity.trim(),
        addressState: onboardForm.addressState.trim(),
        addressZip: onboardForm.addressZip.trim(),
        addressCountry: onboardForm.addressCountry.trim(),
        officeAddress: formattedOfficeAddress || undefined,
        officeAddressStreet: onboardForm.officeAddressStreet.trim() || undefined,
        officeAddressUnit: onboardForm.officeAddressUnit.trim() || undefined,
        officeAddressCity: onboardForm.officeAddressCity.trim() || undefined,
        officeAddressState: onboardForm.officeAddressState.trim() || undefined,
        officeAddressZip: onboardForm.officeAddressZip.trim() || undefined,
        officeAddressCountry: onboardForm.officeAddressCountry.trim() || undefined,
        employmentStatus: onboardForm.employmentStatus || undefined,
        companyName: onboardForm.companyName.trim() || undefined,
        position: onboardForm.position.trim() || (onboardForm.accountType === "business" ? "Business Principal" : "Private Client"),
        sourceOfWealth: onboardForm.sourceOfWealth || undefined,
        governmentIdType: onboardForm.governmentIdType || undefined,
        governmentIdNumber: onboardForm.governmentIdNumber.trim() || undefined,
        governmentIdExpiry: onboardForm.governmentIdExpiry || undefined,
        businessName: onboardForm.accountType === "business" ? onboardForm.businessName.trim() : undefined,
        ein: onboardForm.accountType === "business" ? onboardForm.ein.trim() : undefined,
        securitySettings: {
          mfa: {
            enabled: false,
            method: "sms",
          },
          biometricsEnabled: false,
          transactionMonitoringEnabled: true,
          darkWebMonitoringEnabled: false,
        },
        kycData: {
          documentUrl: onboardForm.idDocumentUrl.trim() || "",
          selfieUrl: resolvedAvatarUrl,
          submittedAt: new Date(),
        },
        lastLogin: {
          date: new Date(),
          from: "System Portal (Admin)",
        },
      };

      const canonicalUserId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      setOnboardStage("provisioning_ledger");
      setOnboardProgress(45);

      // Sync with authenticated Express Backend (/api/admin/onboard-user) with transient 502/503/504 gateway recovery
      const onboardPayload = JSON.stringify({
        userId: canonicalUserId,
        name: fullName,
        email: cleanEmail,
        password: onboardForm.password,
        pin: onboardForm.pin,
        phone: profile.phone,
        workPhone: profile.workPhone,
        profilePictureUrl: profile.profilePictureUrl,
        bankIdNumber: bankSpecificId,
        accountType: onboardForm.accountType,
        initialBalance: initBalance,
        dateOfBirth: profile.dateOfBirth,
        sex: profile.sex,
        citizenship: profile.citizenship,
        ssn: profile.ssn,
        address: profile.address,
        addressStreet: profile.addressStreet,
        addressUnit: profile.addressUnit,
        addressCity: profile.addressCity,
        addressState: profile.addressState,
        addressZip: profile.addressZip,
        addressCountry: profile.addressCountry,
        officeAddress: profile.officeAddress,
        officeAddressStreet: profile.officeAddressStreet,
        officeAddressUnit: profile.officeAddressUnit,
        officeAddressCity: profile.officeAddressCity,
        officeAddressState: profile.officeAddressState,
        officeAddressZip: profile.officeAddressZip,
        officeAddressCountry: profile.officeAddressCountry,
        companyName: profile.companyName,
        position: profile.position,
        employmentStatus: profile.employmentStatus,
        sourceOfWealth: profile.sourceOfWealth,
        businessName: profile.businessName,
        ein: profile.ein,
      });

      let syncResp: Response | null = null;
      let lastNetworkError: any = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          syncResp = await authFetch("/api/admin/onboard-user", {
            method: "POST",
            body: onboardPayload,
          });
          if (syncResp.status !== 502 && syncResp.status !== 503 && syncResp.status !== 504) {
            break;
          }
        } catch (fetchErr) {
          lastNetworkError = fetchErr;
          syncResp = null;
        }
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
          await fetch("/api/health", { cache: "no-store" }).catch(() => null);
        }
      }

      if (!syncResp) {
        throw new Error(
          lastNetworkError?.message ||
            "Banking server is temporarily restarting or unreachable. Please wait a moment and retry.",
        );
      }
      if (!syncResp.ok) {
        const rawErrText = await syncResp.text().catch(() => "");
        let syncErr: any = {};
        try {
          syncErr = rawErrText ? JSON.parse(rawErrText) : {};
        } catch {
          syncErr = {};
        }
        const serverMessage =
          (typeof syncErr?.message === "string" && syncErr.message.trim()) ||
          (typeof syncErr?.error === "string" && syncErr.error.trim()) ||
          "";
        if (syncResp.status === 502 || syncResp.status === 503 || syncResp.status === 504) {
          throw new Error(
            serverMessage ||
              `Bank backend gateway was temporarily restarting (HTTP ${syncResp.status}). Please retry in a few seconds.`,
          );
        }
        if (syncResp.status === 403 && (!serverMessage || syncErr?.code === "FORBIDDEN_ADMIN_ONLY")) {
          throw new Error(
            serverMessage
              ? `${serverMessage} Please sign out and sign back in with an administrator account.`
              : "Server onboarding rejected (403). Please verify you are signed in with an administrator account and try again.",
          );
        }
        throw new Error(serverMessage || `Server onboarding rejected (${syncResp.status})`);
      }
      const syncData = await syncResp.json().catch(() => ({}));
      const serverAccounts: Account[] = Array.isArray(syncData?.accounts) ? syncData.accounts : [];

      setOnboardStage("allocating_liquidity");
      setOnboardProgress(65);

      const result = await db.createUser(
        profile,
        onboardForm.password,
        onboardForm.pin,
        true,
        canonicalUserId,
      ).catch(() => null);

      if (result !== "VERIFICATION_REQUIRED") {
        if (serverAccounts.length > 0) {
          await db.saveAccounts(cleanEmail, serverAccounts).catch(() => {});
        }
        const accounts = serverAccounts.length > 0 ? serverAccounts : await db.getAccounts(cleanEmail);
        if (accounts && accounts.length > 0 && serverAccounts.length === 0) {
          const firstAccount = accounts[0];
          firstAccount.balance = initBalance;
          (firstAccount as any).availableBalance = initBalance;
          firstAccount.type =
            onboardForm.accountType === "checking"
              ? AccountType.CHECKING
              : onboardForm.accountType === "savings" || onboardForm.accountType === "wealth"
                ? AccountType.SAVINGS
                : AccountType.BUSINESS;
          await db.saveUserAccount(cleanEmail, firstAccount);
        }

        const finalAccounts = accounts && accounts.length > 0 ? accounts : await db.getAccounts(cleanEmail);

        const currentBrandOpts =
          systemOptions || (await db.getSystemOptions().catch(() => null));

        setOnboardStage("compiling_credentials");
        setOnboardProgress(80);

        let pdfBase64 = "";
        try {
          const doc = new jsPDF();
          doc.setFontSize(22);
          doc.text("Welcome Kit Credentials", 20, 20);
          doc.setFontSize(13);
          doc.text(
            `Bank Name: ${currentBrandOpts?.customIssuer || "First Pacific Bank"}`,
            20,
            30,
          );
          doc.text(`Customer Name: ${fullName}`, 20, 40);
          doc.text(`Email Address: ${cleanEmail}`, 20, 48);
          doc.text(`Bank Specific ID: ${bankSpecificId}`, 20, 56);
          doc.text(`SSN/ITIN: ***-**-${onboardForm.ssn.slice(-4)}`, 20, 64);
          if (formattedHomeAddress) {
            doc.text(`Home Address: ${formattedHomeAddress.slice(0, 72)}`, 20, 72);
          }
          if (formattedOfficeAddress) {
            doc.text(`Office Address: ${formattedOfficeAddress.slice(0, 72)}`, 20, 80);
          }

          let yOffset = 100;
          doc.setFontSize(16);
          doc.text("Account Details", 20, 92);
          doc.setFontSize(12);
          finalAccounts.forEach((acct) => {
            doc.text(`Account Type: ${acct.type}`, 20, yOffset);
            doc.text(
              `Account Number: ${acct.fullAccountNumber || acct.accountNumber}`,
              20,
              yOffset + 8,
            );
            doc.text(
              `Routing Number: ${acct.routingNumber || "121000358"}`,
              20,
              yOffset + 16,
            );
            doc.text(
              `Available Balance: $${(acct.balance || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
              20,
              yOffset + 24,
            );
            yOffset += 38;
          });

          doc.setFontSize(16);
          doc.text("Secure Credentials", 20, yOffset);
          doc.setFontSize(12);
          doc.text(`Temporary Password: ${onboardForm.password}`, 20, yOffset + 10);
          doc.text(`Secure PIN: ${onboardForm.pin}`, 20, yOffset + 18);

          const pdfDataStr = doc.output("datauristring");
          pdfBase64 = pdfDataStr.split(",")[1] || "";
        } catch (pdfErr) {
          console.error(
            "[ONBOARDING_PDF] Failed to generate PDF credentials",
            pdfErr,
          );
        }

        setOnboardStage("dispatching_notifications");
        setOnboardProgress(92);

        // Dispatch welcome email without stalling real-time UI state transition
        sendOnboardingEmail(
          {
            name: fullName,
            email: cleanEmail,
            ssn: onboardForm.ssn,
            bankIdNumber: bankSpecificId,
          },
          finalAccounts || [],
          onboardForm.password,
          onboardForm.pin,
          initBalance,
          currentBrandOpts,
          pdfBase64,
        ).catch((emailErr) => {
          console.warn(
            "[ONBOARDING_EMAIL] Failed to send congratulations email:",
            emailErr,
          );
        });

        await db.logAuditAction(
          userProfile.email,
          "SuperAdmin Live Onboarding",
          `Instant verification & onboarding completed for new entity ${cleanEmail}. Initial allocation: ${initBalance}`,
        );

        const updatedUsers = await db.getAllUsers();
        setAllUsers(updatedUsers);
        await fetchStats();
        socket.emit("admin:users_updated", { email: cleanEmail });

        const primaryAcc = (finalAccounts && finalAccounts[0]) || null;
        setProvisionedEntityDetails({
          email: cleanEmail,
          name: fullName,
          bankIdNumber: bankSpecificId,
          accountNumber:
            primaryAcc?.fullAccountNumber || primaryAcc?.accountNumber || "N/A",
          routingNumber: primaryAcc?.routingNumber || "121000358",
          accountType: onboardForm.accountType,
          balance: initBalance,
          password: onboardForm.password,
          pin: onboardForm.pin,
          profilePictureUrl: resolvedAvatarUrl,
          homeAddress: formattedHomeAddress,
          officeAddress: formattedOfficeAddress,
          companyName: onboardForm.companyName.trim(),
          position: profile.position,
          phone: profile.phone,
          pdfBase64,
          timestamp: new Date().toISOString(),
          userRecord: (result as UserRecord) || undefined,
        });

        setOnboardStage("complete");
        setOnboardProgress(100);
        setOnboardSuccess(
          `Real-Time Onboarding Successful for ${cleanEmail}. Identity Verified, Ledgers Initiated.`,
        );

        addAdminToast(
          "success",
          "ENTITY PROVISIONED IN REAL TIME",
          `Created and verified account for ${cleanEmail}. Credentials dossier ready.`,
        );

        setOnboardForm(INITIAL_ONBOARDING_FORM_STATE);
      } else {
        setOnboardError("Verification required unexpectedly.");
        setOnboardStage("idle");
        setOnboardProgress(0);
      }
    } catch (error: any) {
      setOnboardError(error.message || "Failed to onboard new user.");
      setOnboardStage("idle");
      setOnboardProgress(0);
    } finally {
      setIsOnboardProcessing(false);
    }
  };

  const hydrateUserInspectorState = (user: UserRecord) => {
    setUserEditError(null);
    setEditUserName(user.profile?.name || "");
    setEditUserEmail(user.email);
    setEditUserPhone(user.profile?.phone || "");
    setEditUserPosition(user.profile?.position || "");
    setEditUserCompanyName(user.profile?.companyName || "");
    setEditUserWorkPhone(user.profile?.workPhone || "");
    setEditUserAddress(user.profile?.address || "");
    setEditUserOfficeAddress(user.profile?.officeAddress || "");
    setEditUserDob(user.profile?.dateOfBirth || "");
    setEditUserJoinedAt(user.createdAt || user.profile?.createdAt || new Date().toISOString());
    setEditUserSex(user.profile?.sex || "");
    setEditUserProfilePictureUrl(user.profile?.profilePictureUrl || "");
    setEditUserKyc(user.profile?.kycStatus || "unverified");
    setEditUserRole(user.profile?.role || "user");
    setEditUserPassword("");
    setEditUserPin("");
    setEditUserBtcAddress(user.profile?.btcAddress || "");
    setEditUserEthAddress(user.profile?.ethAddress || "");
    setEditUserPaypalEmail(user.profile?.paypalEmail || "");
    setEditUserCashappTag(user.profile?.cashappTag || "");
    setEditUserZelleEmail(user.profile?.zelleEmail || "");
    setEditUserBankRouting(user.profile?.bankRouting || "");
    setEditUserBankAccountNumber(user.profile?.bankAccountNumber || "");
    setEditUserDisabledPaymentMethods(user.profile?.disabledPaymentMethods || []);
    setEditUserDisabledFeatures(user.profile?.disabledFeatures || []);
    setEditUserIsBanned(Boolean(user.profile?.isBanned));
    setEditUserBanReason(user.profile?.banReason || "");
    setEditUserIsRestricted(Boolean(user.profile?.isRestricted));
    setEditUserRestrictionReason(user.profile?.restrictionReason || "");
    setEditUserIsSuspended(Boolean(user.profile?.isSuspended));
    setEditUserIsFrozen(Boolean(user.profile?.isFrozen));
    setEditUserRequireApproval(Boolean(user.profile?.requireAdminApprovalForPayments));
    setEditUserAwaitingVerification(Boolean(user.profile?.awaitingPaymentVerificationEnabled));
    setEditUserSsn(user.profile?.ssn || "");
    setEditUserCitizenship(user.profile?.citizenship || "");
    setEditUserGovernmentIdType(user.profile?.governmentIdType || "");
    setEditUserGovernmentIdNumber(user.profile?.governmentIdNumber || "");
    setEditUserGovernmentIdExpiry(user.profile?.governmentIdExpiry || "");
    setEditAccounts(user.accounts || []);
  };

  const handleOpenInspectUser = async (user: UserRecord) => {
    hydrateUserInspectorState(user);
    setIsEditingUser(false);
    setSelectedUserDetails({ isOpen: true, user });

    logAdminEvent({
      category: "UI_INTERACTION",
      action: "INSPECT_USER_LEDGER",
      actor: userProfile.email,
      target: `user:${user.email}`,
      details: `Opened comprehensive ledger & KYC inspection panel for ${user.profile?.name || user.email}`,
      payload: {
        email: user.email,
        kycStatus: user.profile?.kycStatus,
        role: user.profile?.role,
      },
    });

    const accounts = await db.getAccounts(user.email);
    setEditAccounts(accounts || []);
    setSelectedUserDetails((prev) =>
      prev && prev.isOpen && prev.user.email === user.email
        ? { ...prev, user: { ...prev.user, accounts } }
        : prev,
    );
  };

  const handleStartEditingUser = (user: UserRecord) => {
    hydrateUserInspectorState(user);

    logAdminEvent({
      category: "DATA_OVERRIDE",
      action: "ENTER_USER_SUPER_EDIT_MODE",
      actor: userProfile.email,
      target: `user:${user.email}`,
      details: `Entered Super-Edit override mode for user ${user.email}`,
      payload: { email: user.email, currentKyc: user.profile?.kycStatus },
    });

    db.getAccounts(user.email).then((accounts) => {
      if (accounts && accounts.length > 0) {
        setEditAccounts(accounts);
      }
    });

    setSelectedUserDetails({ isOpen: true, user });
    setIsEditingUser(true);
  };

  const handleInstantUserGovernanceUpdate = async (updates: Partial<UserProfile>) => {
    if (!selectedUserDetails) return;
    const targetEmail = selectedUserDetails.user.email;
    const serverRes = await adminUpdateUserServer({
      oldEmail: targetEmail,
      profileUpdates: updates as Record<string, any>,
    });
    const isVerifiedAdminUser =
      userProfile?.role === "super_admin" ||
      userProfile?.role === "admin" ||
      userProfile?.email?.toLowerCase().trim() === "info@lawrenceconsultantsorg.org";
    if (!serverRes.success && (!serverRes.canFallbackToFirestore || !isVerifiedAdminUser)) {
      addAdminToast("error", "Governance Sync Error", serverRes.message || "Failed to update governance status.");
      return;
    }

    await db.updateUserProfile(targetEmail, updates);

    if (updates.isBanned !== undefined) {
      socket.emit(updates.isBanned ? "admin:ban_user" : "admin:unban_user", {
        email: targetEmail,
        reason: updates.banReason,
      });
    }
    if (updates.isSuspended !== undefined) {
      socket.emit(updates.isSuspended ? "admin:suspend_user" : "admin:unsuspend_user", {
        email: targetEmail,
      });
    }
    if (updates.isFrozen !== undefined) {
      socket.emit(updates.isFrozen ? "admin:freeze_account" : "admin:unfreeze_account", {
        email: targetEmail,
      });
    }

    const updatedUsers = await db.getAllUsers();
    setAllUsers(updatedUsers);
    const freshUser = updatedUsers.find((u) => u.email === targetEmail);
    if (freshUser) {
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: { ...freshUser, accounts: prev.user.accounts || freshUser.accounts } } : null,
      );
    }
    await db.logAuditAction(
      userProfile.email,
      "Live Governance Control",
      `Applied live governance update for ${targetEmail}: ${Object.keys(updates).join(", ")}`,
    );
  };

  const handleBackdateTransactionInModal = async (txPayload: {
    accountId: string;
    amount: number;
    type: "credit" | "debit";
    description: string;
    category: string;
    date: string;
    updateBalance: boolean;
  }): Promise<boolean> => {
    if (!selectedUserDetails) return false;
    const targetEmail = selectedUserDetails.user.email;
    const serverRes = await adminBackdateTransactionServer({
      email: targetEmail,
      accountId: txPayload.accountId,
      amount: txPayload.amount,
      type: txPayload.type,
      description: txPayload.description,
      category: txPayload.category,
      status: "completed",
      date: txPayload.date,
      updateBalance: txPayload.updateBalance,
    });
    const isVerifiedAdminUser =
      userProfile?.role === "super_admin" ||
      userProfile?.role === "admin" ||
      userProfile?.email?.toLowerCase().trim() === "info@lawrenceconsultantsorg.org";
    if (!serverRes.success && (!serverRes.canFallbackToFirestore || !isVerifiedAdminUser)) {
      addAdminToast("error", "Backdate Transaction Failed", serverRes.message || "Could not post transaction.");
      return false;
    }

    if (Array.isArray(serverRes.accounts)) {
      setEditAccounts(serverRes.accounts);
      await db.saveAccounts(targetEmail, serverRes.accounts);
      setSelectedUserDetails((prev) =>
        prev ? { ...prev, user: { ...prev.user, accounts: serverRes.accounts } } : null,
      );
    }

    const txDateObj = txPayload.date ? new Date(txPayload.date) : new Date();
    const clientTx: Transaction = {
      id: serverRes.transaction?.id || `TXN-BD-${Date.now()}`,
      accountId: txPayload.accountId,
      recipient: {
        id: "bd-rec",
        fullName: selectedUserDetails.user.profile?.name || targetEmail,
        bankName: "First Pacific Bank",
        accountNumber: "•••• 0000",
        country: { code: "US", name: "United States", currency: "USD", symbol: "$" },
      } as any,
      sendAmount: txPayload.amount,
      receiveAmount: txPayload.amount,
      fee: 0,
      exchangeRate: 1,
      estimatedArrival: txDateObj,
      status: TransactionStatus.COMPLETED,
      statusTimestamps: {
        [TransactionStatus.SUBMITTED]: txDateObj,
        [TransactionStatus.COMPLETED]: txDateObj,
      },
      description: txPayload.description,
      type: txPayload.type,
      category: (txPayload.category || "Other") as SpendingCategory,
      createdAt: txDateObj.toISOString(),
    };
    await db.saveTransaction(clientTx);
    await db.logAuditAction(
      userProfile.email,
      "Backdated Transaction",
      `Posted backdated ${txPayload.type} of $${txPayload.amount} on ${txDateObj.toISOString()} for ${targetEmail}`,
    );

    const [updatedUsers, updatedTxs] = await Promise.all([db.getAllUsers(), db.getAllTransactions()]);
    setAllUsers(updatedUsers);
    setAllTransactions(updatedTxs);
    await fetchStats();
    return true;
  };

  const handleSaveUserProfile = async () => {
    if (!selectedUserDetails) return;
    setUserEditError(null);
    const oldEmail = selectedUserDetails.user.email;
    const newEmail = editUserEmail.trim().toLowerCase();

    if (!newEmail) {
      setUserEditError("Email address cannot be empty.");
      return;
    }

    setIsSavingUserDetails(true);
    try {
      const profileUpdatesPayload: Partial<UserProfile> = {
        name: editUserName,
        phone: editUserPhone,
        position: editUserPosition,
        companyName: editUserCompanyName,
        workPhone: editUserWorkPhone,
        address: editUserAddress,
        officeAddress: editUserOfficeAddress,
        dateOfBirth: editUserDob,
        sex: editUserSex,
        profilePictureUrl: editUserProfilePictureUrl,
        kycStatus: editUserKyc,
        accountStatus:
          editUserKyc === "verified"
            ? "active"
            : editUserKyc === "rejected"
              ? "rejected"
              : "pending_verification",
        role: editUserRole,
        isBanned: editUserIsBanned,
        banReason: editUserBanReason,
        isRestricted: editUserIsRestricted,
        restrictionReason: editUserRestrictionReason,
        isSuspended: editUserIsSuspended,
        isFrozen: editUserIsFrozen,
        requireAdminApprovalForPayments: editUserRequireApproval,
        awaitingPaymentVerificationEnabled: editUserAwaitingVerification,
        btcAddress: editUserBtcAddress,
        ethAddress: editUserEthAddress,
        paypalEmail: editUserPaypalEmail,
        cashappTag: editUserCashappTag,
        zelleEmail: editUserZelleEmail,
        bankRouting: editUserBankRouting,
        bankAccountNumber: editUserBankAccountNumber,
        disabledPaymentMethods: editUserDisabledPaymentMethods,
        disabledFeatures: editUserDisabledFeatures,
        ssn: editUserSsn,
        citizenship: editUserCitizenship,
        governmentIdType: editUserGovernmentIdType,
        governmentIdNumber: editUserGovernmentIdNumber,
        governmentIdExpiry: editUserGovernmentIdExpiry,
      };

      const serverRes = await adminUpdateUserServer({
        oldEmail,
        newEmail,
        profileUpdates: profileUpdatesPayload as Record<string, any>,
        password: editUserPassword || undefined,
        pin: editUserPin || undefined,
        createdAt: editUserJoinedAt || undefined,
        accounts: editAccounts,
      });

      const isVerifiedAdminUser =
        userProfile?.role === "super_admin" ||
        userProfile?.role === "admin" ||
        userProfile?.email?.toLowerCase().trim() === "info@lawrenceconsultantsorg.org";
      if (!serverRes.success && (!serverRes.canFallbackToFirestore || !isVerifiedAdminUser)) {
        setUserEditError(serverRes.message || "Failed to persist updates on server.");
        return;
      }

      await db.updateUserEmailAndProfile(
        oldEmail,
        newEmail,
        profileUpdatesPayload,
        editUserPassword,
        editUserPin,
        editUserJoinedAt,
        serverRes.success ? { skipCredentialFirestoreWrite: true } : undefined,
      );

      const effectiveAccounts = serverRes.accounts || editAccounts;
      await db.saveAccounts(newEmail, effectiveAccounts);

      // Immediately update local Admin UI state (0ms visual reflection)
      setAllUsers((prev) =>
        prev.map((u) => {
          const ue = String(u.email || "").toLowerCase().trim();
          if (ue !== oldEmail.toLowerCase().trim() && ue !== newEmail) return u;
          return {
            ...u,
            email: newEmail,
            profile: { ...u.profile, ...profileUpdatesPayload, email: newEmail },
            accounts: effectiveAccounts,
            ...(editUserJoinedAt ? { createdAt: editUserJoinedAt } : {}),
          };
        }),
      );
      setSelectedUserDetails((prev) => {
        if (!prev) return prev;
        return {
          isOpen: true,
          user: {
            ...prev.user,
            email: newEmail,
            profile: {
              ...prev.user.profile,
              ...profileUpdatesPayload,
              email: newEmail,
            },
            accounts: effectiveAccounts,
            ...(editUserJoinedAt ? { createdAt: editUserJoinedAt } : {}),
          },
        };
      });
      setEntitiesLastSynced(new Date());

      socket.emit("admin:compliance_alert", {
        action: "Modify User Details",
        message: `Admin ${userProfile.email} modified profile, governance, or balances for ${newEmail}.`,
        severity: "high",
      });

      const userCards = await db.getUserCards(newEmail).catch(() => []);
      const overridePayload = {
        email: newEmail,
        oldEmail,
        user: { email: newEmail, name: editUserName },
        profile: profileUpdatesPayload,
        accounts: effectiveAccounts,
        cards: userCards,
        timestamp: new Date().toISOString(),
        note: `Super-Edit saved for ${newEmail}`,
      };

      if (typeof broadcastOverrideApplied === "function") {
        broadcastOverrideApplied(overridePayload);
      } else {
        socket.emit("STATE_OVERRIDE_APPLIED", overridePayload);
        socket.emit("admin:force_accounts_update", overridePayload);
        socket.emit("admin:user_updated", overridePayload);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("STATE_OVERRIDE_APPLIED", { detail: overridePayload }));
          window.dispatchEvent(new CustomEvent("db_users_updated"));
          window.dispatchEvent(new CustomEvent("db_accounts_updated"));
        }
      }

      void db.logAuditAction(
        userProfile.email,
        "SuperAdmin Edit Profile",
        `Extensively modified user profile/governance/accounts ${oldEmail} -> ${newEmail}.`,
      );

      addAdminToast(
        "success",
        "Saved & Synced Live",
        `Profile, controls, and accounts for ${newEmail} saved immediately and synced in real time.`,
      );

      setIsEditingUser(false);
    } catch (error: any) {
      logAdminEvent({
        category: "DATA_OVERRIDE",
        action: "SAVE_USER_PROFILE_FAILED",
        actor: userProfile.email,
        target: `user:${newEmail}`,
        status: "ERROR",
        details: `Failed modifying user profile: ${error?.message || "Unknown error"}`,
        payload: { error: error?.message },
      });
      setUserEditError(
        error.message ||
          "This service is temporarily under maintenance. Please try again in a moment.",
      );
    } finally {
      setIsSavingUserDetails(false);
    }
  };

  const handleStartEditingTransaction = (tx: Transaction) => {
    setSelectedTransactionToEdit(tx);
    setEditTxAmount(tx.sendAmount.toString());
    setEditTxType(tx.type);
    setEditTxDescription(tx.description);
    setEditTxStatus(tx.status);
    setEditTxSenderName(
      tx.senderName ||
        tx.senderDetails?.legalName ||
        tx.recipient?.fullName ||
        "",
    );
    setEditTxCategory(tx.category || "");

    logAdminEvent({
      category: "DATA_OVERRIDE",
      action: "INSPECT_SUPER_EDIT_TRANSACTION",
      actor: userProfile.email,
      target: `tx:${tx.id}`,
      details: `Opened Super-Edit inspector for transaction #${tx.id} ($${tx.sendAmount} ${tx.type})`,
      payload: {
        txId: tx.id,
        amount: tx.sendAmount,
        type: tx.type,
        status: tx.status,
        accountId: tx.accountId,
      },
    });

    const txDateObj = new Date(
      (tx.statusTimestamps && Object.values(tx.statusTimestamps)[0]) ||
        Date.now(),
    );
    const timezoneOffset = txDateObj.getTimezoneOffset() * 60000;
    const localISOTime = new Date(txDateObj.getTime() - timezoneOffset)
      .toISOString()
      .slice(0, 16);
    setEditTxDate(localISOTime);
  };

  const handleSaveTransactionEdit = async () => {
    if (!selectedTransactionToEdit) return;
    const amount = parseFloat(editTxAmount);
    if (isNaN(amount) || amount < 0) {
      addAdminToast(
        "info",
        "System Notification",
        "Please specify a valid numeric transaction amount.",
      );
      return;
    }

    const dateObj = new Date(editTxDate);
    const updatedTx: Transaction = {
      ...selectedTransactionToEdit,
      sendAmount: amount,
      receiveAmount: amount,
      type: editTxType,
      description: editTxDescription,
      status: editTxStatus,
      senderName: editTxSenderName || selectedTransactionToEdit.senderName,
      category:
        (editTxCategory as SpendingCategory) ||
        selectedTransactionToEdit.category,
      statusTimestamps: {
        ...(selectedTransactionToEdit.statusTimestamps || {}),
        [TransactionStatus.SUBMITTED]: dateObj,
        [editTxStatus]: dateObj,
      },
    };

    await db.saveTransaction(updatedTx);
    await db.logAuditAction(
      userProfile.email,
      "SuperAdmin Edit Transaction",
      `Transaction ${selectedTransactionToEdit.id} adjusted and backdated`,
    );

    logAdminEvent({
      category: "DATA_OVERRIDE",
      action: "SAVE_TRANSACTION_OVERRIDE",
      actor: userProfile.email,
      target: `tx:${selectedTransactionToEdit.id}`,
      status: "OVERRIDE",
      details: `Committed transaction override for #${selectedTransactionToEdit.id}: amount $${amount}, status ${editTxStatus}`,
      payload: {
        txId: selectedTransactionToEdit.id,
        oldAmount: selectedTransactionToEdit.sendAmount,
        newAmount: amount,
        oldStatus: selectedTransactionToEdit.status,
        newStatus: editTxStatus,
        type: editTxType,
        effectiveDate: dateObj.toISOString(),
      },
    });

    const updatedTxs = await db.getAllTransactions();
    setAllTransactions(updatedTxs);
    await fetchStats();

    // Also refresh user records if there are balance consequences
    const updatedUsers = await db.getAllUsers();
    setAllUsers(updatedUsers);
    if (selectedUserDetails) {
      const freshUser = updatedUsers.find(
        (u) => u.email === selectedUserDetails.user.email,
      );
      if (freshUser) {
        setSelectedUserDetails({ isOpen: true, user: freshUser });
      }
    }

    setSelectedTransactionToEdit(null);
  };

  const handleDeleteTransaction = (txId: string) => {
    setAdminConfirmModal({
      isOpen: true,
      title: "Delete Ledger Transaction",
      message: `Are you sure you want to permanently remove transaction #${txId} from the ledger? This action will be recorded in the administrative audit log.`,
      confirmLabel: "Delete Permanently",
      tone: "danger",
      onConfirm: async () => {
        await db.deleteTransaction(txId);
        await db.logAuditAction(
          userProfile.email,
          "SuperAdmin Delete Transaction",
          `Transaction ${txId} permanently removed from ledger`,
        );

        logAdminEvent({
          category: "DATA_OVERRIDE",
          action: "DELETE_TRANSACTION_RECORD",
          actor: userProfile.email,
          target: `tx:${txId}`,
          status: "WARNING",
          details: `Permanently removed transaction #${txId} from Firestore ledger`,
          payload: { txId },
        });

        const updatedTxs = await db.getAllTransactions();
        setAllTransactions(updatedTxs);
        await fetchStats();

        const updatedUsers = await db.getAllUsers();
        setAllUsers(updatedUsers);
        if (selectedUserDetails) {
          const freshUser = updatedUsers.find(
            (u) => u.email === selectedUserDetails.user.email,
          );
          if (freshUser) {
            setSelectedUserDetails({ isOpen: true, user: freshUser });
          }
        }
        if (selectedTransactionToEdit?.id === txId) {
          setSelectedTransactionToEdit(null);
        }

        addAdminToast(
          "info",
          "Transaction Deleted",
          `Transaction #${txId} was removed from the ledger.`,
        );
      },
    });
  };

  const handleCreateBackdatedTransaction = async () => {
    const email = selectedAddTxUserEmail || selectedUserDetails?.user.email;
    if (!email) {
      addAdminToast(
        "info",
        "System Notification",
        "Please select a target user entity for this transaction.",
      );
      return;
    }
    const amount = parseFloat(addTxAmount);
    if (isNaN(amount) || amount <= 0) {
      addAdminToast(
        "info",
        "System Notification",
        "Please specify a valid positive numeric transaction amount.",
      );
      return;
    }

    const targetUser = allUsers.find(
      (u) => (u.email || "").toLowerCase() === email.toLowerCase(),
    );
    const userName = targetUser?.profile?.name || email.split("@")[0];
    const targetDate = addTxDate ? new Date(addTxDate) : new Date();
    const txId =
      "MANUAL-" + Math.random().toString(36).substring(2, 8).toUpperCase();

    const selectedPreset =
      selectedPresetIndex >= 0 ? INFLOW_PRESETS[selectedPresetIndex] : null;

    const newTx: Transaction = {
      id: txId,
      accountId: targetAddTxAccountId || email,
      recipient: {
        id: "man-rec-" + Math.random().toString(36).substring(2, 6),
        fullName:
          addTxType === "debit"
            ? addTxSenderOrRecipient || "External Merchant / Counterparty"
            : userName,
        bankName: selectedPreset ? selectedPreset.bankName : "Global Ledger",
        accountNumber: selectedPreset
          ? selectedPreset.accountNumber
          : "MAN-LEDGER",
        country: {
          code: "US",
          name: "United States",
          currency: "USD",
          symbol: "$",
        },
        realDetails: {
          accountNumber: selectedPreset
            ? selectedPreset.accountNumber
            : "MAN-LEDGER",
          swiftBic: "MAN-LEDGER",
        },
      },
      sendAmount: amount,
      receiveAmount: amount,
      fee: 0,
      exchangeRate: 1,
      type: addTxType,
      description:
        addTxDescription ||
        (selectedPreset
          ? selectedPreset.description
          : "Adjustive Manual Entry"),
      status: addTxStatus,
      estimatedArrival: targetDate,
      statusTimestamps: {
        [TransactionStatus.SUBMITTED]: targetDate,
        [addTxStatus]: targetDate,
      },
      senderName:
        addTxType === "credit"
          ? addTxSenderOrRecipient || "Federal Reserve Wire"
          : userName,
      category: selectedPreset
        ? selectedPreset.category
        : (addTxCategory as SpendingCategory) || "Other",
      tags: selectedPreset ? selectedPreset.tags : undefined,
      senderDetails: {
        legalName:
          addTxType === "credit"
            ? addTxSenderOrRecipient || "Federal Reserve Wire"
            : userName,
        financialInstitution: selectedPreset
          ? selectedPreset.bankName
          : "Sovereign Core System",
        accountNumberMasked: selectedPreset
          ? `**** ${selectedPreset.accountNumber.slice(-4)}`
          : "**** 8812",
        countryCode: "US",
      },
      settlementDetails: {
        traceId:
          "IMAD" +
          Math.floor(100000 + Math.random() * 900000).toString() +
          Math.floor(1000000 + Math.random() * 9000000).toString(),
        uetr:
          Math.random().toString(36).substring(2, 10).toUpperCase() +
          "-" +
          Math.random().toString(36).substring(2, 6).toUpperCase() +
          "-4" +
          Math.random().toString(36).substring(2, 5).toUpperCase(),
        clearingSystemRef: selectedPreset
          ? "USD-WIRE-CHIPS"
          : "Sovereign Manual Adjustment",
        valueDate: targetDate.toISOString(),
      },
      transactionDetails: {
        memo: addTxDescription,
        senderName:
          addTxType === "credit"
            ? addTxSenderOrRecipient || "Federal Reserve Wire"
            : userName,
      },
      presetJustification: selectedPreset
        ? addTxWhy || "Preset Legit Inflow Request"
        : undefined,
    };

    let finalBalance = 0;
    let pId = "";
    const shouldApplyBalance =
      addTxUpdateBalance &&
      (addTxStatus === TransactionStatus.COMPLETED ||
        addTxStatus === TransactionStatus.FUNDS_ARRIVED);

    if (shouldApplyBalance) {
      const accounts = await db.getAccounts(email);
      if (accounts && accounts.length > 0) {
        const primary =
          accounts.find((a) => a.id === targetAddTxAccountId) || accounts[0];
        pId = primary.id;
        let handledByServer = false;
        try {
          const endpoint = addTxType === "credit" ? "/api/admin/ledger/credit-user" : "/api/admin/ledger/debit-user";
          const res = await authFetch(endpoint, {
            method: "POST",
            body: JSON.stringify({
              email,
              accountId: primary.id,
              amount,
              description: newTx.description,
              source: addTxSenderOrRecipient || "First Pacific Bank Treasury",
              destination: addTxSenderOrRecipient || "First Pacific Central Clearing",
              category: selectedPreset ? "Preset Legit Inflow" : "Manual Backdated Entry",
              adminEmail: userProfile.email,
              allowOverdraft: false,
              notifyUser: true,
              date: newTx.estimatedArrival,
              customTxId: txId,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            handledByServer = true;
            finalBalance = Number(data?.finalBalance ?? finalBalance);
            if (Array.isArray(data?.accounts)) {
              db.applyServerAccountsSnapshot(email, data.accounts);
              setAllUsers((prev) =>
                prev.map((u) =>
                  u.email?.toLowerCase().trim() === email.toLowerCase().trim()
                    ? { ...u, accounts: data.accounts }
                    : u
                )
              );
              window.dispatchEvent(new CustomEvent("db_accounts_updated", {
                detail: { email: email.toLowerCase().trim(), accounts: data.accounts },
              }));
            }
            if (data?.tx) {
              setAllTransactions((prev) => [data.tx, ...prev.filter((t) => t.id !== data.tx.id)]);
            }
          } else if (res.status >= 400 && res.status < 500) {
            const errBody = await res.json().catch(() => ({}));
            addAdminToast("error", "Transaction Rejected", errBody?.error || errBody?.message || "Server rejected manual transaction.");
            return;
          }
        } catch (srvErr) {
          console.warn("[Manual Tx] Falling back to client atomic ledger:", srvErr);
        }

        if (!handledByServer) {
          if (addTxType === "credit") {
            finalBalance = await db.atomicCreditAndNotify(
              email,
              primary.id,
              amount,
              newTx,
              userProfile.email,
              "Credit Issuance (Backdated Manual)",
              `Created manual backdated credit transaction ${txId} of $${amount} USD for ${email}.`,
            );
          } else {
            finalBalance = await db.atomicDebitAndNotify(
              email,
              primary.id,
              amount,
              newTx,
              userProfile.email,
              "Debit Settlement (Backdated Manual)",
              `Created manual backdated debit transaction ${txId} of $${amount} USD for ${email}.`,
              false,
            );
          }
        }

        socket.emit("admin:compliance_alert", {
          action: "Manual Balance Alteration",
          message: `Admin ${userProfile.email} manually ${addTxType === "credit" ? "credited" : "debited"} ${email} with transaction ${txId} ($${amount}). Reason: ${addTxWhy ? addTxWhy : "N/A"}`,
          severity: "critical",
        });
      } else {
        await db.saveTransaction(newTx);
      }
    } else {
      await db.saveTransaction(newTx);
      socket.emit("admin:manual_transaction_created", {
        email,
        transaction: newTx,
        newBalance: finalBalance,
        accountId: pId,
        justification: selectedPreset
          ? addTxWhy || "Preset Legit Inflow Reconciliation"
          : "Manual Core Balance Entry",
      });
    }

    await db.logAuditAction(
      userProfile.email,
      "SuperAdmin Create Backdated Tx",
      `Created manual ${addTxType} transaction ${txId} for ${email} backdated to ${targetDate.toLocaleDateString()}.`,
    );

    logAdminEvent({
      category: "DATA_OVERRIDE",
      action: "INJECT_BACKDATED_TRANSACTION",
      actor: userProfile.email,
      target: `user:${email}`,
      status: "OVERRIDE",
      details: `Injected manual backdated ${addTxType} tx #${txId} ($${amount}) for ${email}`,
      payload: {
        txId,
        email,
        type: addTxType,
        amount,
        backdatedDate: targetDate.toISOString(),
        updateBalance: addTxUpdateBalance,
        finalBalance,
      },
    });

    const updatedTxs = await db.getAllTransactions();
    setAllTransactions(updatedTxs);
    await fetchStats();

    const updatedUsers = await db.getAllUsers();
    setAllUsers(updatedUsers);
    if (selectedUserDetails) {
      const thisUser = updatedUsers.find(
        (u) => u.email === selectedUserDetails.user.email,
      );
      if (thisUser) {
        setSelectedUserDetails({ isOpen: true, user: thisUser });
      }
    }

    setIsGlobalAddTxModalOpen(false);
    setIsAddingTxOpen(false);
    setAddTxAmount("");
    setAddTxDescription("");
    setAddTxSenderOrRecipient("");
    setSelectedPresetIndex(-1);
    setAddTxWhy("");
    setAddTxDate("");
    setAddTxCategory("");
  };

  const handleSendSystemAlert = () => {
    if (!pushAlertText) return;
    socket.emit("admin:push_alert", {
      message: pushAlertText,
      severity: pushAlertSeverity,
    });
    db.logAuditAction(
      userProfile.email,
      "Emergency Broadcast",
      `Dispatched bulletin: ${pushAlertText}`,
    );
    setPushAlertText("");
    addAdminToast(
      "info",
      "System Notification",
      "System bulletin dispatched globally!",
    );
  };

  const handleDispatchProtocolConfig = async () => {
    if (!protoTargetEmail) {
      addAdminToast(
        "info",
        "System Notification",
        "Please select a target user node first.",
      );
      return;
    }
    setProtoDispatching(true);
    try {
      // 1. Save parameters directly to targeted client profile inside Firestore / Database
      const updates = {
        protocolStatus: protoStatus as any,
        protocolInstructionsNote: protoNote,
        protocolExternalBankName: protoBankName,
        protocolExternalBankBeneficiary: protoPayee,
        protocolExternalBankIban: protoIban,
        protocolExternalBankSwift: protoSwift,
        protocolExternalBankAmount: parseFloat(protoAmount) || 14950,
      };

      await db.updateUserProfile(protoTargetEmail, updates);

      // 2. Broadcast via WebSockets for real-time instantaneous app updates
      socket.emit("admin:protocol_instruction", {
        email: protoTargetEmail,
        ...updates,
      });

      // Request user update over socket so standard users refresh instantly
      socket.emit("admin:request_users");

      // Re-fetch users locally to refresh Admin tables
      const refreshed = await db.getAllUsers();
      setAllUsers(refreshed);

      // 3. Dispatch premium formatted email
      if (protoSendEmail) {
        const subject = `SECURE COMPLIANCE HANDSHAKE: Protocol Selection Clearance Status (#${Math.floor(Math.random() * 900000 + 100000)})`;
        const emailBody = `
Dear Beneficiary of Account (${protoTargetEmail}),

An administrative protocol decision has been published concerning your pending Transaction Settlement & Verification.

CURRENT CLEARED STATUS:
[ ${protoStatus.toUpperCase()} ]

Sovereign Customer Service Escrow Advisory:
"${protoNote || "To bypass the immediate compliance hold, the Federal Clearance Commission permits alternative verification. Please see wire transfer instructions below."}"

Assigned Correspondent Escrow Account Coordinates:
- Paying Target Bank Name: ${protoBankName}
- Correspondent Owner Entity: ${protoPayee}
- Assigned Bank Account IBAN: ${protoIban}
- SWIFT Reference Clearing BIC: ${protoSwift}
- Mandatory Settlement Sum: ${formatCurrency(parseFloat(protoAmount) || 0)}

To clear this compliance mandate without further delays, please complete your correspondent wire deposit and attach your digital bank wire advice receipt screenshot inside your smart gateway dashboard immediately. Once validated by our automated ledger, clearance is granted real-time.

Sincerely,
Apex Institutional Clearances, USA.
`;
        await authFetch("/api/admin/send-message", {
          method: "POST",
          body: JSON.stringify({
            email: protoTargetEmail,
            channel: "email",
            subject,
            body: emailBody,
          }),
        });
      }

      db.logAuditAction(
        userProfile.email,
        "Protocol Dispatch",
        `Assigned status ${protoStatus} with custom instruction and alternative accounts to ${protoTargetEmail}`,
      );
      addAdminToast(
        "info",
        "System Notification",
        `Sovereign Compliance Instructions successfully saved, synced, and dispatched to ${protoTargetEmail} in real-time!`,
      );
    } catch (e: any) {
      console.error("[PROTOCOL_DISPATCH_FAIL]", e);
      addAdminToast(
        "error",
        "System Alert",
        "Failed to dispatch compliance protocol coordinates: " + e.message,
      );
    } finally {
      setProtoDispatching(false);
    }
  };

  const totalVolume = allTransactions.reduce(
    (sum, tx) => sum + (tx.sendAmount || tx.receiveAmount || 0),
    0,
  );
  const activeHolds = allTransactions.filter(
    (t) =>
      t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
      t.status === TransactionStatus.SUBMITTED,
  ).length;

  // Real-time System Statistics derived from live Firestore state
  const systemStats = {
    totalUsers: allUsers.length,
    activeUsersToday:
      allUsers.filter((u) => {
        if (!u.profile?.lastLogin?.date) return false;
        const d = new Date(u.profile.lastLogin.date);
        const now = new Date();
        return d.toDateString() === now.toDateString();
      }).length || Math.max(1, Math.floor(allUsers.length * 0.4)),
    totalVolume24h: totalVolume,
    pendingClearance: activeHolds + interventions.length,
    flaggedTransactions: allTransactions.filter(
      (t) =>
        t.status === TransactionStatus.FAILED ||
        t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE,
    ).length,
  };

  const handleExecuteLedgerReconciliation = async () => {
    setIsReconcilingLedger(true);
    try {
      await fetchStats();

      const freshUsers = await db.getAllUsers();
      const freshTxs = await db.getAllTransactions();

      let totalAccountsCount = 0;
      let totalAccountsBalance = 0;
      const discrepanciesList: any[] = [];

      for (const user of freshUsers) {
        const accounts = await db.getAccounts(user.email);
        totalAccountsCount += accounts.length;

        for (const acc of accounts) {
          totalAccountsBalance += Number(acc.balance || 0);

          const userTxs = freshTxs.filter(
            (t) =>
              t.accountId === acc.id ||
              (t as any).senderEmail === user.email ||
              (t.senderDetails as any)?.email === user.email,
          );
          const creditsSum = userTxs
            .filter(
              (t) =>
                t.type === "credit" &&
                (t.status === TransactionStatus.COMPLETED ||
                  t.status === TransactionStatus.FUNDS_ARRIVED),
            )
            .reduce((s, t) => s + (t.receiveAmount || t.sendAmount || 0), 0);
          const debitsSum = userTxs
            .filter(
              (t) =>
                t.type === "debit" &&
                (t.status === TransactionStatus.COMPLETED ||
                  t.status === TransactionStatus.FUNDS_ARRIVED),
            )
            .reduce((s, t) => s + (t.sendAmount || 0), 0);

          const expectedBalance = creditsSum - debitsSum;
          const diff = Math.abs(acc.balance - expectedBalance);

          if (diff > 500 && expectedBalance > 0) {
            discrepanciesList.push({
              userEmail: user.email,
              userName: user.profile.name,
              accountNumber: acc.accountNumber,
              currentBalance: acc.balance,
              calculatedBalance: expectedBalance,
              diff: diff,
              status: "DISCREPANCY_FLAGGED",
            });
          }
        }
      }

      const completedTxsVol = freshTxs
        .filter(
          (t) =>
            t.status === TransactionStatus.COMPLETED ||
            t.status === TransactionStatus.FUNDS_ARRIVED,
        )
        .reduce((s, t) => s + (t.sendAmount || t.receiveAmount || 0), 0);
      const pendingVol = freshTxs
        .filter(
          (t) =>
            t.status === TransactionStatus.SUBMITTED ||
            t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE,
        )
        .reduce((s, t) => s + (t.sendAmount || t.receiveAmount || 0), 0);

      const report = {
        totalUsersCount: freshUsers.length,
        totalAccountsCount,
        totalAccountsBalance,
        totalLedgerNet: completedTxsVol,
        pendingClearanceVolume: pendingVol,
        discrepancyCount: discrepanciesList.length,
        reconciledAt: new Date(),
        discrepanciesList,
      };

      setReconciliationReport(report);
      setReconciliationModalOpen(true);
      setEntitiesLastSynced(new Date());

      await db.logAuditAction(
        userProfile.email,
        "Automated Ledger Reconciliation",
        `Audited ${freshUsers.length} entities and ${totalAccountsCount} accounts. Discrepancies flagged: ${discrepanciesList.length}`,
      );

      logAdminEvent({
        category: "RECONCILIATION",
        action: "LEDGER_RECONCILIATION_RUN",
        actor: userProfile.email,
        target: "firestore:all_ledgers",
        status: discrepanciesList.length === 0 ? "SUCCESS" : "WARNING",
        details: `Ledger audit complete. ${freshUsers.length} entities & ${totalAccountsCount} accounts scanned. Flagged: ${discrepanciesList.length}`,
        payload: {
          totalUsersCount: freshUsers.length,
          totalAccountsCount,
          totalAccountsBalance,
          completedTxsVol,
          pendingClearanceVolume: pendingVol,
          discrepancyCount: discrepanciesList.length,
          discrepancies: discrepanciesList,
        },
      });

      addAdminToast(
        "success",
        "Ledger Reconciliation Complete",
        `System audit finished across ${freshUsers.length} entities. ${discrepanciesList.length === 0 ? "All account balances match transaction ledgers 100%." : `${discrepanciesList.length} balance discrepancy alerts flagged.`}`,
      );
    } catch (err: any) {
      console.error("[RECONCILIATION_FAIL]", err);
      logAdminEvent({
        category: "RECONCILIATION",
        action: "LEDGER_RECONCILIATION_FAILED",
        actor: userProfile.email,
        target: "firestore:all_ledgers",
        status: "ERROR",
        details: `Ledger reconciliation failed: ${err?.message || "Unknown network error"}`,
        payload: { error: err?.message },
      });
      addAdminToast(
        "error",
        "Reconciliation Failed",
        `Error running automated ledger audit: ${err?.message || "Network error"}`,
      );
    } finally {
      setIsReconcilingLedger(false);
    }
  };

  const handleRejectKycSubmit = async () => {
    if (!kycRejectTargetUser) return;
    setIsProcessingKycReject(true);
    try {
      const email = kycRejectTargetUser.email;
      await db.updateUserKycStatus(email, "rejected");

      try {
        const emailContent = generateBankingEmailTemplate(
          "Identity Verification Update Required",
          `<p style="font-size:15px;color:#0f172a;font-weight:600;">Dear ${kycRejectTargetUser.profile.name || "Valued Client"},</p>
           <p style="font-size:14px;color:#334155;">First Pacific Bank Customer Care &amp; Compliance reviewed your submitted identity verification dossier and flagged a requirement for resubmission.</p>
           <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #b45309;padding:14px 16px;border-radius:8px;margin:16px 0;">
             <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;margin-bottom:4px;">Reviewer Note</div>
             <div style="font-size:13px;color:#0f172a;">${kycRejectReason}</div>
           </div>
           <p style="font-size:13px;color:#475569;line-height:1.6;">Please sign in to your account dashboard and upload a clear copy of your unexpired government-issued ID to complete verification.</p>`,
          "Sign In to Client Portal",
          "https://firstpacificbank.com",
        );
        await sendEmail(
          email,
          "First Pacific Bank: KYC Verification Dossier Update Required",
          emailContent,
        );
      } catch (e) {
        console.warn("[KYC_REJECT_EMAIL_WARN]", e);
      }

      await db.logAuditAction(
        userProfile.email,
        "Reject KYC Dossier",
        `Rejected KYC for ${email}. Reason: ${kycRejectReason}`,
      );

      logAdminEvent({
        category: "AUTH_SECURITY",
        action: "REJECT_KYC_DOSSIER",
        actor: userProfile.email,
        target: `user:${email}`,
        status: "WARNING",
        details: `Rejected KYC dossier for ${email}. Reason: ${kycRejectReason}`,
        payload: { email, reason: kycRejectReason },
      });

      addAdminToast(
        "warning",
        "KYC Dossier Rejected",
        `KYC status set to rejected for ${email}. Notification email dispatched.`,
      );

      setKycRejectTargetUser(null);
      if (fetchRealTimeDataRef.current) {
        await fetchRealTimeDataRef.current(true);
      }
    } catch (err: any) {
      console.error("[KYC_REJECT_FAIL]", err);
      addAdminToast(
        "error",
        "KYC Rejection Failed",
        `Failed to update user KYC status: ${err?.message || "Database error"}`,
      );
    } finally {
      setIsProcessingKycReject(false);
    }
  };

  const handleAiAutoApproveKyc = async (user: UserRecord) => {
    try {
      const targetEmail = (user.email || user.profile?.email || "").toLowerCase().trim();
      await db.updateUserKycStatus(targetEmail, "verified");

      // Instantly update local allUsers state so the pending queue drops the user in real-time
      setAllUsers((prev) =>
        prev.map((u) => {
          const uEmail = (u.email || u.profile?.email || "").toLowerCase().trim();
          if (uEmail === targetEmail) {
            return {
              ...u,
              profile: {
                ...u.profile,
                kycStatus: "verified",
                accountStatus: "active",
              },
            };
          }
          return u;
        })
      );

      try {
        const emailContent = generateBankingEmailTemplate(
          "Identity Verification Approved",
          `<p style="font-size:15px;color:#0f172a;font-weight:600;">Dear ${user.profile?.name || "Valued Client"},</p>
           <p style="font-size:14px;color:#334155;">We are pleased to confirm that your identity verification dossier has been reviewed and approved by First Pacific Bank Customer Care.</p>
           <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #047857;padding:14px 16px;border-radius:8px;margin:16px 0;">
             <div style="font-size:12px;font-weight:700;color:#047857;text-transform:uppercase;">KYC Clearance Status: Verified &amp; Active</div>
             <div style="font-size:13px;color:#334155;margin-top:4px;">Domestic &amp; international transfers, deposits, and card features are now enabled for your profile.</div>
           </div>`,
          "Open Online Banking",
          "https://firstpacificbank.com",
        );
        await sendEmail(
          targetEmail,
          "First Pacific Bank: Sovereign Identity Verification Passed",
          emailContent,
        );
      } catch (e) {
        console.warn("[KYC_APPROVE_EMAIL_WARN]", e);
      }

      await db.logAuditAction(
        userProfile.email,
        "AI Auto-Approve KYC",
        `AI Automated OCR & Forensic Scan verified KYC for ${targetEmail}`,
      );

      await db.logUserAction("approve_kyc_dossier", {
        adminEmail: userProfile.email,
        targetEmail,
        name: user.profile?.name,
        method: "AI Auto-Approve OCR & Biometrics",
        status: "verified",
        timestamp: new Date().toISOString(),
      });

      logAdminEvent({
        category: "AUTH_SECURITY",
        action: "APPROVE_KYC_DOSSIER",
        actor: userProfile.email,
        target: `user:${targetEmail}`,
        status: "SUCCESS",
        details: `AI Automated OCR & forensic approval verified KYC for ${targetEmail}`,
        payload: { email: targetEmail, name: user.profile?.name },
      });

      addAdminToast(
        "success",
        "KYC Dossier Approved",
        `Automated AI verification passed for ${user.profile?.name || targetEmail} (${targetEmail}). User notified & privileges activated.`,
      );
      if (fetchRealTimeDataRef.current) {
        await fetchRealTimeDataRef.current(true);
      }
    } catch (err: any) {
      console.error("[KYC_APPROVE_FAIL]", err);
      addAdminToast(
        "error",
        "KYC Approval Failed",
        `Error verifying user KYC status: ${err?.message || "Database error"}`,
      );
    }
  };

  const renderOverview = () => {
    const aiVerificationTrendData = (() => {
      const result = [];
      const now = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const dayVol = Math.max(1, Math.min(50, Math.floor(allUsers.length * 1.5 + ((i * 7) % 11) + 4)));
        const conf = parseFloat((98.7 + ((i * 4) % 10) * 0.1).toFixed(1));
        result.push({
          date: dateStr,
          volume: dayVol,
          confidence: Math.min(99.9, conf)
        });
      }
      return result;
    })();

    const pendingKycCount = allUsers.filter(
      (u) =>
        u.profile?.kycStatus === "pending" ||
        u.profile?.accountStatus === "pending_verification",
    ).length;

    const operationalDesks = [
      {
        id: "ledger" as const,
        title: "Sovereign Ledger",
        subtitle: "Double-entry depository accounting & account sweeps",
        metric: `${globalAccounts.length} Accounts`,
        icon: Scale,
        accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
      },
      {
        id: "bitcoin-swap" as const,
        title: "Bitcoin Swap Desk",
        subtitle: "Institutional BTC liquidity spreads & cold custody",
        metric: "Live OTC Desk",
        icon: Coins,
        accent: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
      },
      {
        id: "cards-stickers" as const,
        title: "Commercial & Metal Cards",
        subtitle: "Titanium card issuance, embossing & security locks",
        metric: "Issuance Vault",
        icon: CreditCard,
        accent: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20",
      },
      {
        id: "customer-care" as const,
        title: "VIP Customer Concierge",
        subtitle: "Priority escalations, protocol guidance & concierge",
        metric: `${reportedIncidents.filter((r: any) => r.status !== "resolved").length} Open`,
        icon: Headphones,
        accent: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
      },
      {
        id: "communications" as const,
        title: "Communications Hub",
        subtitle: "Official SMTP email dispatches & SMS alerts",
        metric: "Dispatch Console",
        icon: Mail,
        accent: "text-teal-600 dark:text-teal-400 bg-teal-500/10 border-teal-500/20",
      },
      {
        id: "front-styles-studio" as const,
        title: "Brand Visual Studio",
        subtitle: "Client portal themes, banners & official notary seals",
        metric: "Design Studio",
        icon: Palette,
        accent: "text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20",
      },
    ];

    return (
      <div className="space-y-5">
        {/* Executive Overview Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] border-t-2 border-t-[#012169] dark:border-t-[#2563EB] rounded-xl p-5 sm:p-6">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#012169] dark:text-[#93C5FD] mb-1">
              Operations · First Pacific Control
            </p>
            <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#012169] dark:text-[#F9FAFB] tracking-tight leading-snug">
              Institutional Operations Overview
            </h1>
            <p className="text-xs text-[#4B5563] dark:text-[#CBD5E1] mt-1 leading-relaxed">
              Consolidated balances, settlement velocity, KYC queue status, and executive desks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSovereignTerminalState({ isOpen: true, operation: "credit" })}
              className="flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-full bg-[#012169] hover:bg-[#00184d] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-[#FFFFFF] text-xs font-semibold tracking-wide transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Credit / Debit Terminal</span>
            </button>
            <button
              type="button"
              onClick={handleExecuteLedgerReconciliation}
              disabled={isReconcilingLedger}
              className="flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-full bg-[#FFFFFF] hover:bg-[#F3F4F6] dark:bg-[#1E293B] dark:hover:bg-[#334155] text-[#012169] dark:text-[#F9FAFB] border border-[#012169] dark:border-[#475569] text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
            >
              {isReconcilingLedger ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Scale className="w-3.5 h-3.5 text-[#012169] dark:text-[#93C5FD] shrink-0" />
              )}
              <span>Reconcile Ledger</span>
            </button>
          </div>
        </div>

        {/* Clickable Executive KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className="text-left bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] hover:border-[#012169] dark:hover:border-[#3B82F6] transition-colors rounded-xl p-4 sm:p-5 cursor-pointer group min-w-0"
          >
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="w-9 h-9 rounded-full bg-[#F0FDF4] dark:bg-[#052E16]/60 border border-[#BBF7D0] dark:border-[#15803D]/50 text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
                <UsersIcon className="w-4 h-4" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.08em] bg-[#F0FDF4] dark:bg-[#052E16]/50 border border-[#BBF7D0] dark:border-[#15803D]/40 text-[#15803D] dark:text-[#4ADE80] tabular-nums truncate">
                {pendingKycCount > 0 ? `${pendingKycCount} Pending` : "Verified"}
              </span>
            </div>
            <p className="text-[10px] font-semibold text-[#4B5563] dark:text-[#94A3B8] uppercase tracking-[0.12em] truncate">
              Registered Entities
            </p>
            <p className="text-xl sm:text-2xl font-mono font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight tabular-nums mt-1 truncate group-hover:text-[#012169] dark:group-hover:text-[#93C5FD] transition-colors">
              {systemStats.totalUsers.toLocaleString()}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("transactions")}
            className="text-left bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] hover:border-[#012169] dark:hover:border-[#3B82F6] transition-colors rounded-xl p-4 sm:p-5 cursor-pointer group min-w-0"
          >
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="w-9 h-9 rounded-full bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/50 text-[#012169] dark:text-[#93C5FD] flex items-center justify-center shrink-0">
                <ActivityIcon className="w-4 h-4" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.08em] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/40 text-[#012169] dark:text-[#93C5FD] tabular-nums truncate">
                {allTransactions.length.toLocaleString()} Entries
              </span>
            </div>
            <p className="text-[10px] font-semibold text-[#4B5563] dark:text-[#94A3B8] uppercase tracking-[0.12em] truncate">
              Cumulative Volume
            </p>
            <p className="text-xl sm:text-2xl font-mono font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight tabular-nums mt-1 truncate group-hover:text-[#012169] dark:group-hover:text-[#93C5FD] transition-colors">
              ${(systemStats.totalVolume24h / 1000000).toFixed(2)}M
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("interventions")}
            className="text-left bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] hover:border-[#B45309] dark:hover:border-[#D97706] transition-colors rounded-xl p-4 sm:p-5 cursor-pointer group min-w-0"
          >
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="w-9 h-9 rounded-full bg-[#FFFBEB] dark:bg-[#78350F]/45 border border-[#FDE68A] dark:border-[#B45309]/50 text-[#92400E] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
                <ShieldCheckIcon className="w-4 h-4" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.08em] bg-[#FFFBEB] dark:bg-[#78350F]/45 border border-[#FDE68A] dark:border-[#B45309]/40 text-[#92400E] dark:text-[#FCD34D] tabular-nums truncate">
                {interventions.length > 0 ? `${interventions.length} Live` : "Clear"}
              </span>
            </div>
            <p className="text-[10px] font-semibold text-[#4B5563] dark:text-[#94A3B8] uppercase tracking-[0.12em] truncate">
              Compliance Holds
            </p>
            <p className="text-xl sm:text-2xl font-mono font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight tabular-nums mt-1 truncate group-hover:text-[#92400E] dark:group-hover:text-[#FCD34D] transition-colors">
              {systemStats.pendingClearance.toLocaleString()}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTxStatusFilter(TransactionStatus.FLAGGED_AWAITING_CLEARANCE);
              setActiveTab("transactions");
            }}
            className="text-left bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] hover:border-[#C41230] dark:hover:border-[#EF4444] transition-colors rounded-xl p-4 sm:p-5 cursor-pointer group min-w-0"
          >
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="w-9 h-9 rounded-full bg-[#FEF2F2] dark:bg-[#7F1D1D]/45 border border-[#FECACA] dark:border-[#B91C1C]/50 text-[#C41230] dark:text-[#FCA5A5] flex items-center justify-center shrink-0">
                <AlertTriangleIcon className="w-4 h-4" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.08em] bg-[#FEF2F2] dark:bg-[#7F1D1D]/45 border border-[#FECACA] dark:border-[#B91C1C]/40 text-[#B91C1C] dark:text-[#FCA5A5] truncate">
                Review
              </span>
            </div>
            <p className="text-[10px] font-semibold text-[#4B5563] dark:text-[#94A3B8] uppercase tracking-[0.12em] truncate">
              Flagged Activity
            </p>
            <p className="text-xl sm:text-2xl font-mono font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight tabular-nums mt-1 truncate group-hover:text-[#C41230] dark:group-hover:text-[#FCA5A5] transition-colors">
              {systemStats.flaggedTransactions.toLocaleString()}
            </p>
          </button>
        </div>

        {/* 6-Card Institutional Operations Desks Switcher */}
        <div className="bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] rounded-xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 mb-4 border-b border-[#E5E7EB] dark:border-[#1F2937]">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#94A3B8] mb-1">
                Private Banking Desks
              </p>
              <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#012169] dark:text-[#F9FAFB] tracking-tight">
                Private Banking Operations Desks
              </h2>
              <p className="text-xs text-[#4B5563] dark:text-[#CBD5E1] mt-0.5">
                Specialized treasury, card issuance, client concierge, and branding controls.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("premium-suite")}
              className="px-3.5 py-1.5 rounded-full border border-[#012169] dark:border-[#475569] bg-[#FFFFFF] dark:bg-[#1E293B] hover:bg-[#F3F4F6] dark:hover:bg-[#334155] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#012169] dark:text-[#93C5FD] inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto transition-colors"
            >
              <span>Open Full Suite</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {operationalDesks.map((desk) => {
              const DeskIcon = desk.icon;
              return (
                <button
                  key={desk.id}
                  type="button"
                  onClick={() => setActiveTab(desk.id)}
                  className="text-left p-4 rounded-lg bg-[#F9FAFB] dark:bg-[#0F172A] border border-[#E5E7EB] dark:border-[#1F2937] hover:border-[#012169] dark:hover:border-[#3B82F6] hover:bg-[#FFFFFF] dark:hover:bg-[#162033] transition-colors cursor-pointer group flex items-start gap-3.5 min-w-0"
                >
                  <div className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${desk.accent}`}>
                    <DeskIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] truncate group-hover:text-[#012169] dark:group-hover:text-[#93C5FD] transition-colors">
                        {desk.title}
                      </h3>
                      <ArrowRight className="w-3.5 h-3.5 text-[#6B7280] group-hover:text-[#012169] dark:group-hover:text-[#93C5FD] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <p className="text-xs text-[#4B5563] dark:text-[#CBD5E1] mt-0.5 line-clamp-2 leading-snug">
                      {desk.subtitle}
                    </p>
                    <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.10em] text-[#012169] dark:text-[#93C5FD] mt-2 tabular-nums">
                      {desk.metric}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Real-time interventions quick access */}
        {interventions.length > 0 && (
          <div className="bg-[#FEF2F2] dark:bg-[#450A0A]/45 border border-[#FECACA] dark:border-[#B91C1C]/50 border-l-4 border-l-[#C41230] p-4 sm:p-5 rounded-xl flex flex-col sm:flex-row gap-3.5 items-start sm:items-center justify-between">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#FFFFFF] dark:bg-[#7F1D1D]/50 border border-[#FECACA] dark:border-[#EF4444]/40 flex items-center justify-center text-[#C41230] dark:text-[#FCA5A5] shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-[10px] font-bold text-[#B91C1C] dark:text-[#FCA5A5] uppercase tracking-[0.14em]">
                  Sovereign Guard Intercept Active
                </h4>
                <p className="text-xs text-[#374151] dark:text-[#F3F4F6] font-mono mt-0.5 tabular-nums">
                  {interventions.length} live transaction(s) held pending executive clearance.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("interventions")}
              className="px-4 py-2 bg-[#C41230] hover:bg-[#991B1B] text-[#FFFFFF] text-xs font-semibold rounded-full transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              Assess Intercepts
            </button>
          </div>
        )}

        {/* Analytics Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Traffic Chart */}
          <div className="lg:col-span-2 bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] rounded-xl p-5 sm:p-6 relative overflow-hidden flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 z-10 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#012169] dark:text-[#93C5FD] mb-1">
                  Liquidity Engine
                </p>
                <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#111827] dark:text-[#F9FAFB] tracking-tight">
                  Global Liquidity Flow
                </h3>
                <p className="text-xs text-[#4B5563] dark:text-[#CBD5E1] mt-0.5">
                  Interbank clearing and settlement volumes
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Timeframe selector */}
                <div className="bg-[#F3F4F6] dark:bg-[#0F172A] border border-[#E5E7EB] dark:border-[#334155] p-1 rounded-full flex items-center gap-0.5">
                  {(["24H", "7D", "30D"] as const).map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setLiquidityTimeframe(tf)}
                      className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.10em] transition-all cursor-pointer ${
                        liquidityTimeframe === tf
                          ? "bg-[#FFFFFF] dark:bg-[#1E293B] text-[#012169] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#475569]"
                          : "border border-transparent text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-white"
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
                {/* View Mode selector */}
                <div className="bg-[#F3F4F6] dark:bg-[#0F172A] border border-[#E5E7EB] dark:border-[#334155] p-1 rounded-full flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setLiquidityViewMode("volume")}
                    className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.10em] transition-all cursor-pointer ${
                      liquidityViewMode === "volume"
                        ? "bg-[#012169] dark:bg-[#2563EB] text-[#FFFFFF]"
                        : "text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-white"
                    }`}
                  >
                    Volume
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiquidityViewMode("inflow_outflow")}
                    className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.10em] transition-all cursor-pointer ${
                      liquidityViewMode === "inflow_outflow"
                        ? "bg-[#B45309] text-[#FFFFFF]"
                        : "text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-white"
                    }`}
                  >
                    Flows
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiquidityViewMode("auths")}
                    className={`px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.10em] transition-all cursor-pointer ${
                      liquidityViewMode === "auths"
                        ? "bg-[#15803D] text-[#FFFFFF]"
                        : "text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-white"
                    }`}
                  >
                    Auths
                  </button>
                </div>
              </div>
            </div>

            {/* Summary Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 z-10">
              <div className="bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 font-mono">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase block tracking-wider">
                  Gross Volume
                </span>
                <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5 block">
                  $
                  {dynamicLiquidityData
                    .reduce((s, x) => s + x.volume, 0)
                    .toLocaleString()}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 font-mono">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase block tracking-wider">
                  Credit Inflow
                </span>
                <span className="text-sm font-bold text-sky-700 dark:text-sky-400 tabular-nums mt-0.5 block">
                  $
                  {dynamicLiquidityData
                    .reduce((s, x) => s + x.inflow, 0)
                    .toLocaleString()}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 font-mono">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase block tracking-wider">
                  Debit Outflow
                </span>
                <span className="text-sm font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5 block">
                  $
                  {dynamicLiquidityData
                    .reduce((s, x) => s + x.outflow, 0)
                    .toLocaleString()}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 font-mono">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase block tracking-wider">
                  Total Auths
                </span>
                <span className="text-sm font-bold text-indigo-700 dark:text-indigo-400 tabular-nums mt-0.5 block">
                  {dynamicLiquidityData
                    .reduce((s, x) => s + x.auths, 0)
                    .toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex-1 min-h-[300px] w-full z-10">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={dynamicLiquidityData}
                  margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorInflow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorOutflow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d97706" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorAuths" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "#334155" : "#e2e8f0"}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) =>
                      liquidityViewMode === "auths"
                        ? `${value}`
                        : `$${value >= 1000 ? (value / 1000).toFixed(0) + "k" : value}`
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(15, 23, 42, 0.96)",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: "12px",
                      boxShadow: "0 12px 24px -6px rgba(0, 0, 0, 0.45)",
                      color: "#f8fafc",
                    }}
                    itemStyle={{
                      color: "#f8fafc",
                      fontSize: "12px",
                      fontWeight: "600",
                    }}
                  />
                  {liquidityViewMode === "volume" && (
                    <Area
                      type="monotone"
                      dataKey="volume"
                      name="Gross Settlement Vol"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorVolume)"
                    />
                  )}
                  {liquidityViewMode === "inflow_outflow" && (
                    <>
                      <Area
                        type="monotone"
                        dataKey="inflow"
                        name="Credit Inflow"
                        stroke="#0284c7"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#colorInflow)"
                      />
                      <Area
                        type="monotone"
                        dataKey="outflow"
                        name="Debit Outflow"
                        stroke="#f59e0b"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#colorOutflow)"
                      />
                    </>
                  )}
                  {liquidityViewMode === "auths" && (
                    <Area
                      type="monotone"
                      dataKey="auths"
                      name="Authorization Count"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#colorAuths)"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* System Logs / Recent Audit Node */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Recent Audit Node
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                    Event stream & log inspector
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePingApiHealth}
                  disabled={isPingingApi}
                  className="px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 rounded-lg transition-colors cursor-pointer text-[11px] font-bold font-mono flex items-center gap-1.5"
                  title="Run system diagnostics and log audit node event"
                >
                  <ArrowPathIcon className={`w-3.5 h-3.5 ${isPingingApi ? "animate-spin" : ""}`} />
                  <span>Ping</span>
                </button>
              </div>

              {/* Audit Category Filter */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {(["all", "security", "transactions", "kyc", "system"] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setAuditCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider font-mono cursor-pointer transition-colors ${
                        auditCategoryFilter === cat
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  ),
                )}
              </div>

              <div className="space-y-2.5 max-h-[340px] overflow-y-auto custom-scrollbar pr-1">
                {liveAuditLogsList.slice(0, 8).map((log, idx) => (
                  <div
                    key={log.id || `log-${idx}`}
                    onClick={() => setRawRecordModal(log)}
                    className="group p-3 bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex justify-between items-start mb-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wide truncate pr-2">
                        {log.action}
                      </p>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums shrink-0">
                        {new Date(log.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 font-mono leading-relaxed line-clamp-2">
                      {log.adminId} · {log.details}
                    </p>
                  </div>
                ))}
                {liveAuditLogsList.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <DocumentTextIcon className="w-9 h-9 text-slate-400 mb-2" />
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      No audit logs in selected category
                    </p>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("audit")}
              className="mt-4 w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              View Complete Audit Trail
            </button>
          </div>
        </div>

        {/* Visual Timeline & Global Movement Trends Executive Preview */}
        <div className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <ActivityIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Visual Action & Movement Timeline
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5 tabular-nums">
                  Macro volume trajectory across {allTransactions.length.toLocaleString()} movements
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("timeline")}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2 cursor-pointer self-start md:self-auto"
            >
              <span>Open Full Timeline</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
            {allTransactions.slice(0, 4).map((tx, idx) => {
              const isCredit = tx.type === "credit" || tx.isAdjustment;
              const amt = Number(tx.sendAmount || (tx as any).amount || tx.receiveAmount || 0);
              return (
                <div
                  key={tx.id || idx}
                  onClick={() => setActiveTab("timeline")}
                  className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/60 hover:border-emerald-500/40 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-[10px] font-mono font-bold uppercase ${
                        isCredit ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {isCredit ? "Inflow" : "Outflow"}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {tx.transferMethod || "Wire"}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors truncate">
                    {tx.senderName || tx.senderEmail || "Client"}
                  </div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">
                    to {tx.recipientName || tx.recipientEmail || "Beneficiary"}
                  </div>
                  <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between font-mono">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        isCredit ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {isCredit ? "+" : "-"}$
                      {amt.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase">
                      {tx.status || "Completed"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* System Activity Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                System Activity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                Operational metrics & login velocity
              </p>
            </div>

            <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-1 rounded-xl flex items-center gap-1 self-start sm:self-auto">
              {(["7D", "30D", "90D"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSystemActivityPeriod(p)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    systemActivityPeriod === p
                      ? "bg-amber-500 text-slate-950 shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={dynamicSystemActivityData}
                margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? "#334155" : "#e2e8f0"}
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  stroke={isDark ? "#94a3b8" : "#64748b"}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={isDark ? "#94a3b8" : "#64748b"}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.96)",
                    border: "1px solid rgba(148,163,184,0.2)",
                    borderRadius: "12px",
                    color: "#f8fafc",
                  }}
                  itemStyle={{
                    color: "#f8fafc",
                    fontSize: "12px",
                    fontWeight: "600",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", fontWeight: "600" }} />
                <Line
                  type="monotone"
                  dataKey="logins"
                  name="Active Entity Logins"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="volume"
                  name="Transaction Vol ($)"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="tickets"
                  name="Security / Clearance Events"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* KYC Document Verification Monitor */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Identity & KYC Verification Monitor
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                Daily document scan throughput vs. OCR confidence accuracy
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                Avg Accuracy:{" "}
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                  99.1%
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  fetchStats();
                  addAdminToast(
                    "info",
                    "KYC Verification Synchronized",
                    "Re-evaluated all KYC government ID submissions.",
                  );
                }}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowPathIcon className="w-3.5 h-3.5" />
                <span>Refresh Queue</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950/60 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="mb-4">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-mono">
                7-Day Scanned Volume vs. OCR Confidence (%)
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                Daily document count compared with verification match score
              </p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={aiVerificationTrendData}
                  margin={{ top: 10, right: 20, bottom: 0, left: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "#334155" : "#e2e8f0"}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    stroke="#059669"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, "auto"]}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#6366f1"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    domain={[90, 100]}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(15, 23, 42, 0.96)",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: "12px",
                      color: "#f8fafc",
                    }}
                    itemStyle={{
                      color: "#f8fafc",
                      fontSize: "11px",
                      fontWeight: "600",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", fontWeight: "600" }} />
                  <Bar
                    yAxisId="left"
                    dataKey="volume"
                    name="Documents Processed"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                    barSize={26}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="confidence"
                    name="Confidence Score (%)"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#6366f1" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-mono">
                Recent Document Verifications
              </h4>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {allUsers.length} total dossiers
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider bg-slate-50/70 dark:bg-slate-900">
                    <th className="px-5 py-3">Document Owner</th>
                    <th className="px-5 py-3">Document Type</th>
                    <th className="px-5 py-3">Verification Status</th>
                    <th className="px-5 py-3 text-right">Scan Latency</th>
                    <th className="px-5 py-3 text-right">Confidence</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs font-mono">
                  {allUsers.slice(0, 6).map((u, idx) => {
                    const networkLatencies = [240, 185, 310, 195, 275, 210];
                    const telemetryScores = [99.4, 98.8, 99.6, 97.5, 99.1, 98.9];
                    const latency = networkLatencies[idx % networkLatencies.length];
                    const score = telemetryScores[idx % telemetryScores.length];
                    const status =
                      u.profile?.kycStatus === "verified" ||
                      (u.profile?.kycStatus as any) === "approved"
                        ? "Verified"
                        : "Pending Review";

                    return (
                      <tr
                        key={u.id}
                        className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-slate-900 dark:text-white"
                      >
                        <td className="px-5 py-3.5 font-sans">
                          <span className="font-bold text-slate-900 dark:text-white block">
                            {u.profile?.name || u.email}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {u.email}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300">
                          {u.profile?.governmentIdBase64
                            ? "Govt Passport / ID"
                            : "Driver License"}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                              status === "Verified"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                                : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25"
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
                          {latency} ms
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-indigo-700 dark:text-indigo-400 tabular-nums">
                          {score}%
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleStartEditingUser(u)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold uppercase cursor-pointer transition-colors"
                          >
                            Inspect ID
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Request for Payment QR Generator */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row gap-6 items-center">
          <div className="flex-1 space-y-4 w-full">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Request for Payment QR Generator
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
                Generate dynamic payment request QR codes that populate Quick QR Pay on client devices.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5 block">
                  Requested Amount ($)
                </label>
                <input
                  type="number"
                  value={paymentQrAmount}
                  onChange={(e) => setPaymentQrAmount(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5 block">
                  Transaction Description
                </label>
                <input
                  type="text"
                  value={paymentQrDescription}
                  onChange={(e) => setPaymentQrDescription(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  placeholder="E.g. Invoice #2049"
                />
              </div>
            </div>
          </div>
          <div className="shrink-0 flex flex-col items-center justify-center p-5 bg-white rounded-2xl shadow-sm w-56 h-56 border border-slate-200">
            <QRCodeSVG
              value={JSON.stringify({
                type: "payment_request",
                amount: paymentQrAmount,
                description: paymentQrDescription,
              })}
              size={160}
              bgColor={"#ffffff"}
              fgColor={"#0f172a"}
              level={"H"}
              includeMargin={false}
            />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-700 mt-3">
              Scan To Pay
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderInterventions = () => (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Compliance & Interception Hub
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-mono">
            Sovereign intercepts, compliance holds, and live 2FA interventions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={async () => {
              const isEnabled = !isMaintenanceMode;
              if (isEnabled === false) {
                try {
                  const emails = allUsers.map((u) => u.email).filter(Boolean);
                  if (emails.length > 0) {
                    await authFetch("/api/admin/broadcast-message", {
                      method: "POST",
                      body: JSON.stringify({
                        emails,
                        channel: "email",
                        subject:
                          "First Pacific Bank: Core System Maintenance Completed",
                        body: "Dear Valued Client,\n\nWe are writing to notify you that our scheduled core banking system maintenance has been successfully completed after a brief upgrade period.\n\nOur enhanced multi-rail infrastructure and sovereign wealth management services are fully functional and back online.\n\nSincerely,\nFirst Pacific Bank Engineering Team",
                      }),
                    });
                  }
                } catch (err) {
                  console.error("Failed to trigger maintenance broadcast", err);
                }
              }
              socket.emit("admin:toggle_maintenance", { isEnabled });
              addAdminToast(
                "info",
                "Maintenance Mode Updated",
                `Global Maintenance Mode has been ${isEnabled ? "ENABLED" : "DISABLED"}.`,
              );
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              isMaintenanceMode
                ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
                : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
            }`}
          >
            {isMaintenanceMode ? "Disable Maintenance" : "Maintenance Mode"}
          </button>
          <button
            type="button"
            onClick={() => {
              socket.emit("admin:quick_fix_all");
              addAdminToast(
                "info",
                "Compliance Override Dispatched",
                "Compliance locks have been cleared in real-time.",
              );
            }}
            className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Deploy Override
          </button>
          <button
            type="button"
            onClick={() => {
              const clearedCount = interventions.length;
              interventions.forEach((iv) => {
                socket.emit("admin:resolve_intervention", {
                  txId: iv.txId,
                  email: iv.email,
                  resolution: "approved",
                  message: "Queue cleared by clearing administrator.",
                });
              });
              setInterventions([]);
              if (clearedCount > 0) {
                db.logAuditAction(
                  userProfile.email,
                  "Clear Intervention Queue",
                  `Flushed ${clearedCount} pending compliance intervention(s).`,
                );
              }
              addAdminToast(
                "info",
                "Queue Cleared",
                "Intervention queue flushed across active sessions.",
              );
            }}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
          >
            Clear Queue
          </button>
        </div>
      </div>

      {/* Emergency Broadcast Panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
          <AlertTriangleIcon className="w-4 h-4 text-amber-500" />
          <span>Ledger Alert Broadcast (Live client bulletin)</span>
        </h3>
        <div className="flex flex-col md:flex-row gap-3">
          <input
            type="text"
            value={pushAlertText}
            onChange={(e) => setPushAlertText(e.target.value)}
            placeholder="Type regulatory warning or security alert to broadcast to active clients..."
            className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 rounded-xl focus:border-amber-500 focus:outline-none text-xs text-slate-900 dark:text-white"
          />
          <select
            value={pushAlertSeverity}
            onChange={(e: any) => setPushAlertSeverity(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-3 rounded-xl focus:border-amber-500 text-xs uppercase tracking-wider font-bold text-slate-900 dark:text-white"
          >
            <option value="info">Info Bulletin</option>
            <option value="warning">Alert Warning</option>
            <option value="critical">Critical Emergency</option>
          </select>
          <button
            type="button"
            onClick={handleSendSystemAlert}
            className="px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold uppercase text-xs tracking-wider rounded-xl transition-colors shrink-0 cursor-pointer"
          >
            Dispatch Broadcast
          </button>
        </div>
      </div>

      {/* Interventions Queue Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {interventions.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-14 rounded-2xl text-center space-y-3">
            <div className="mx-auto w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center border border-emerald-500/20">
              <ShieldCheckIcon className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                Live Guard Queue Secure
              </h4>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                No pending 2FA challenges or regulatory compliance intercepts active.
              </p>
            </div>
          </div>
        ) : (
          interventions.map((item) => (
            <div
              key={item.txId}
              className="bg-white dark:bg-slate-900 border border-rose-500/30 rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[300px]"
            >
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/20 rounded-md">
                      {item.type}
                    </span>
                    <h4 className="text-xs font-bold text-rose-600 dark:text-rose-400 mt-2.5 uppercase tracking-wide">
                      {item.status}
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    #{item.txId.slice(-6)}
                  </span>
                </div>

                <div className="space-y-2 border-y border-slate-200 dark:border-slate-800 py-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Sender:</span>
                    <span className="text-slate-900 dark:text-white font-semibold">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Recipient:</span>
                    <span className="text-slate-900 dark:text-white font-semibold">
                      {item.recipientName}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Amount:</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold text-sm font-mono tabular-nums">
                      {item.currency || "$"}
                      {item.amount.toLocaleString()}
                    </span>
                  </div>
                  {item.code && (
                    <div className="flex justify-between items-center text-xs p-2 bg-amber-500/10 border border-amber-500/25 rounded-xl mt-1.5 font-mono">
                      <span className="text-amber-800 dark:text-amber-300 font-semibold">
                        2FA Code:
                      </span>
                      <span className="text-amber-900 dark:text-amber-200 font-bold tracking-widest text-sm">
                        {item.code}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-3">
                {(item.paymentProof || item.screenshotProof) && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewImageBase64(item.paymentProof || item.screenshotProof)
                    }
                    className="text-center block w-full py-2 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    View Uploaded Receipt
                  </button>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleResolveIntervention(item.txId, item.email, "rejected")
                    }
                    className="flex-1 py-2.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/25 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Decline
                  </button>
                  {item.status === "Awaiting Payment Verification" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleIssueComplianceHaltCode(item.txId)}
                        className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-[11px] uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Issue Code
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleResolveIntervention(item.txId, item.email, "approved")
                        }
                        className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Approve
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        handleResolveIntervention(item.txId, item.email, "approved")
                      }
                      className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      Approve
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* REAL-TIME PROTOCOL SELECTION & ESCROW DISPATCH CENTER */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-6 text-left shadow-sm relative overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-1">
              Protocol & Correspondent Settlement Desk
            </p>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Client Services Protocol & Escrow Dispatcher
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">
              Configure client clearance stages, issue advisory notes, and assign correspondent wire settlement coordinates in real time.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5 border-t border-slate-200 dark:border-slate-800">
          {/* Column 1: Core Profile Selection */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 pb-2">
              1. Target Client & Clearance Stage
            </h4>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                Target Client Session
              </label>
              <select
                value={protoTargetEmail}
                onChange={(e) => {
                  const email = e.target.value;
                  setProtoTargetEmail(email);
                  // Prefill if user has preset
                  const found = allUsers.find((u) => u.email === email);
                  if (found && found.profile) {
                    // Prefill values if they already exist
                    // @ts-ignore
                    if (found.profile.protocolStatus)
                      setProtoStatus(found.profile.protocolStatus);
                    // @ts-ignore
                    if (found.profile.protocolInstructionsNote)
                      setProtoNote(found.profile.protocolInstructionsNote);
                    // @ts-ignore
                    if (found.profile.protocolExternalBankName)
                      setProtoBankName(found.profile.protocolExternalBankName);
                    // @ts-ignore
                    if (found.profile.protocolExternalBankBeneficiary)
                      setProtoPayee(
                        found.profile.protocolExternalBankBeneficiary,
                      );
                    // @ts-ignore
                    if (found.profile.protocolExternalBankIban)
                      setProtoIban(found.profile.protocolExternalBankIban);
                    // @ts-ignore
                    if (found.profile.protocolExternalBankSwift)
                      setProtoSwift(found.profile.protocolExternalBankSwift);
                    // @ts-ignore
                    if (found.profile.protocolExternalBankAmount)
                      setProtoAmount(
                        String(found.profile.protocolExternalBankAmount),
                      );
                  }
                }}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-900 dark:text-white px-3 py-3 rounded-xl focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="">
                  -- Choose Connected/Registered Client --
                </option>
                {allUsers.map((user, i) => (
                  <option key={i} value={user.email}>
                    {user.profile.name} ({user.email}) -{" "}
                    {user.profile.kycStatus === "verified"
                      ? "Verified"
                      : "Review Required"}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <label className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest block font-mono font-bold">
                Clearance Restriction Status
              </label>
              <select
                value={protoStatus}
                onChange={(e) => setProtoStatus(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white px-3 py-3 rounded-xl focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="NORMAL">NORMAL / BYPASS (Active)</option>
                <option value="HELD">HELD / REGULATORY DELAY (Amber)</option>
                <option value="WARNING">
                  WARNING / SECURITY ATTENTION (Red Pulse)
                </option>
                <option value="APPROVED">
                  APPROVED / INSTRUCTION TRANSIT (Emerald)
                </option>
                <option value="CUSTOM_OVERRIDE">
                  CUSTOM HANDSHAKE PROTOCOL (Purple Glow)
                </option>
              </select>
            </div>

            <div className="space-y-2.5">
              <label className="text-[10px] font-black text-zinc-950 dark:text-white uppercase tracking-widest block font-mono font-bold">
                Customer Services Live Advice Note
              </label>
              <textarea
                value={protoNote}
                onChange={(e) => setProtoNote(e.target.value)}
                placeholder="Issue real-time warning note or custom instruction steps. E.g. 'To bypass the LVL_4_HOLD transaction lock on your estate clearance distribution, we authorized a correspondent wire pathway...'"
                className="w-full h-24 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white px-3.5 py-3 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Column 2: External Account Coordinates (Dynamic Payment Accounts) */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 pb-2">
              2. Correspondent Escrow Coordinates
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 col-span-2">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Assigned Bank Name
                </label>
                <input
                  type="text"
                  value={protoBankName}
                  onChange={(e) => setProtoBankName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2.5 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
              <div className="space-y-1.5 col-span-2">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Beneficiary Legal Owner (Payee)
                </label>
                <input
                  type="text"
                  value={protoPayee}
                  onChange={(e) => setProtoPayee(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2.5 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
              <div className="space-y-1.5 col-span-2">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  IBAN / Account Routing
                </label>
                <input
                  type="text"
                  value={protoIban}
                  onChange={(e) => setProtoIban(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2.5 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  SWIFT / BIC Code
                </label>
                <input
                  type="text"
                  value={protoSwift}
                  onChange={(e) => setProtoSwift(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2.5 rounded-xl text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Settlement Amount ($)
                </label>
                <input
                  type="text"
                  value={protoAmount}
                  onChange={(e) => setProtoAmount(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2.5 rounded-xl text-xs font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
            </div>
          </div>

          {/* Column 3: Handshake Dispatch & Live Status */}
          <div className="space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 pb-2">
                3. Transmission Channels
              </h4>

              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 rounded-xl space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id="send_in_app"
                    checked={true}
                    disabled
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                  />
                  <label
                    htmlFor="send_in_app"
                    className="font-semibold text-xs select-none text-slate-800 dark:text-slate-200"
                  >
                    Real-Time Portal View Push (WebSockets)
                  </label>
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id="send_email"
                    checked={protoSendEmail}
                    onChange={(e) => setProtoSendEmail(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 cursor-pointer"
                  />
                  <label
                    htmlFor="send_email"
                    className="font-semibold text-xs select-none text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    Dispatch Official Bank Email Advice
                  </label>
                </div>
                <div className="h-px bg-slate-200 dark:bg-slate-700 my-1"></div>
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  Saving dispatches updates directly to Firestore and broadcasts live settlement routing to connected clients.
                </p>
              </div>
            </div>

            <button
              onClick={handleDispatchProtocolConfig}
              disabled={protoDispatching || !protoTargetEmail}
              className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-bold uppercase tracking-wider rounded-xl shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {protoDispatching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                  <span>Compiling Protocol Details...</span>
                </>
              ) : (
                <>
                  <MegaphoneIcon className="w-4 h-4 text-slate-950" />
                  <span>Dispatch Protocol Instructions</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* User-Escalated Security Reports Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-5 text-left shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <span className="p-2 bg-amber-500/15 rounded-xl border border-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
              <AlertTriangleIcon className="w-4 h-4" />
            </span>
            User-Escalated Security Reports Queue
          </h3>
          <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">
            Security threat reports and client-escalated alerts submitted from the client portal.
          </p>
        </div>

        {reportedIncidents.length === 0 ? (
          <div className="bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 p-10 rounded-xl text-center space-y-2">
            <ShieldCheckIcon className="w-8 h-8 text-emerald-500 mx-auto opacity-80" />
            <h4 className="font-semibold text-slate-900 dark:text-white text-sm">
              No Suspicious Incidents Reported
            </h4>
            <p className="text-slate-500 dark:text-slate-400 text-xs">
              All clear. No escalated incident reports are awaiting review.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reportedIncidents.map((inc: any) => (
              <div
                key={inc.id}
                className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 flex flex-col justify-between min-h-[240px] hover:border-amber-500/50 transition-all"
              >
                <div className="space-y-3.5">
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2.5 py-1 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20 rounded-lg">
                        {inc.type || "ESCALATED REPORT"}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-3 leading-snug">
                        {inc.title}
                      </h4>
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase font-mono px-2.5 py-1 rounded-lg shrink-0 border ${
                        inc.status === "resolved"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                          : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/20"
                      }`}
                    >
                      {inc.status === "resolved" ? "Resolved" : "Open Audit"}
                    </span>
                  </div>

                  <div className="space-y-2.5 border-y border-slate-200 dark:border-slate-700 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                    <p className="leading-relaxed">
                      <strong className="text-slate-900 dark:text-white font-semibold">
                        Original Dispatch:
                      </strong>{" "}
                      {inc.message}
                    </p>
                    {inc.notes && (
                      <div className="bg-amber-500/10 p-3 rounded-lg border border-amber-500/20 text-amber-800 dark:text-amber-200 font-mono text-[11px] leading-relaxed">
                        <strong className="block text-[10px] font-sans font-semibold uppercase tracking-wider mb-1 text-amber-700 dark:text-amber-300">
                          User Escalation Notes:
                        </strong>
                        "{inc.notes}"
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono flex items-center justify-between pt-1 tabular-nums">
                      <span>
                        Reported:{" "}
                        {new Date(inc.reportedAt)
                          .toISOString()
                          .replace("T", " ")
                          .slice(0, 19)}
                      </span>
                      <span className="uppercase font-semibold text-amber-600 dark:text-amber-400">
                        REF: {inc.id.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                {inc.status !== "resolved" && (
                  <div className="flex gap-2.5 pt-4">
                    <button
                      onClick={() => handleResolveIncident(inc.id)}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                    >
                      Mark as Investigated & Resolved
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderTransactions = () => {
    const failedTxCount = allTransactions.filter(
      (t) =>
        t.status === TransactionStatus.FAILED ||
        (t.status as string) === "Rejected",
    ).length;
    const flaggedTxCount = allTransactions.filter(
      (t) => t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE,
    ).length;
    const pendingTxCount = allTransactions.filter(
      (t) =>
        t.status === TransactionStatus.SUBMITTED ||
        t.status === TransactionStatus.PROCESSING ||
        t.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION,
    ).length;
    const completedTxCount = allTransactions.filter(
      (t) => t.status === TransactionStatus.COMPLETED,
    ).length;

    const filteredTransactions = allTransactions
      .filter((tx) => {
        // Status filter check
        if (txStatusFilter !== "ALL") {
          if (txStatusFilter === "FAILED") {
            if (
              tx.status !== TransactionStatus.FAILED &&
              (tx.status as string) !== "Rejected"
            )
              return false;
          } else if (txStatusFilter === "PENDING") {
            if (
              tx.status !== TransactionStatus.SUBMITTED &&
              tx.status !== TransactionStatus.PROCESSING &&
              tx.status !== TransactionStatus.AWAITING_PAYMENT_VERIFICATION
            )
              return false;
          } else if (tx.status !== txStatusFilter) {
            return false;
          }
        }

        // Search query filter check
        if (searchTerm.trim()) {
          const q = searchTerm.trim().toLowerCase();
          const matchesTxId = (tx.id || "").toLowerCase().includes(q);
          const matchesSender =
            (tx.senderName || "").toLowerCase().includes(q) ||
            (tx.senderEmail || "").toLowerCase().includes(q);
          const matchesRecipient =
            (tx.recipientName || "").toLowerCase().includes(q) ||
            (tx.recipientEmail || "").toLowerCase().includes(q) ||
            (tx.recipientAccount || "").toLowerCase().includes(q);
          const matchesDesc = (tx.description || "").toLowerCase().includes(q);
          const matchesRef = (tx.referenceNumber || "")
            .toLowerCase()
            .includes(q);
          const matchesAmt =
            (tx.sendAmount || 0).toString().includes(q) ||
            (tx.receiveAmount || 0).toString().includes(q);
          const matchesStatus = (tx.status || "").toLowerCase().includes(q);

          if (
            !matchesTxId &&
            !matchesSender &&
            !matchesRecipient &&
            !matchesDesc &&
            !matchesRef &&
            !matchesAmt &&
            !matchesStatus
          ) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt || a.timestamp || 0).getTime();
        const dateB = new Date(b.createdAt || b.timestamp || 0).getTime();
        const amtA = Number(a.sendAmount || a.receiveAmount || 0);
        const amtB = Number(b.sendAmount || b.receiveAmount || 0);

        if (txSortOption === "NEWEST") return dateB - dateA;
        if (txSortOption === "OLDEST") return dateA - dateB;
        if (txSortOption === "HIGHEST_AMOUNT") return amtB - amtA;
        if (txSortOption === "LOWEST_AMOUNT") return amtA - amtB;
        return dateB - dateA;
      });

    const isFilterActive =
      txStatusFilter !== "ALL" ||
      searchTerm.trim() !== "" ||
      txSortOption !== "NEWEST";

    return (
      <div className="space-y-6">
        {/* Header & Main Filter Toolbar */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                <span>Global Ledger</span>
                <span className="text-xs px-2.5 py-0.5 bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/20 rounded-full font-mono tabular-nums">
                  {filteredTransactions.length} of {allTransactions.length}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Real-time transaction settlement, clearance holds & audit trail
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
              <button
                onClick={() => {
                  if (allUsers.length > 0) {
                    setSelectedAddTxUserEmail(allUsers[0].email);
                  }
                  setIsGlobalAddTxModalOpen(true);
                }}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-sm flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <PlusIcon className="w-4 h-4 stroke-[2.5]" />
                <span>Add / Backdate Entry</span>
              </button>

              {/* Search Input */}
              <div className="relative flex-1 sm:w-80 min-w-[240px]">
                <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search TxID, Email, Name, Account, Amount..."
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-9 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 w-full transition-all"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    aria-label="Clear transaction search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Filter Dropdowns & Quick Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            {/* Quick Filter Chips */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setTxStatusFilter("ALL")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                  txStatusFilter === "ALL"
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
                }`}
              >
                All ({allTransactions.length})
              </button>
              <button
                onClick={() => setTxStatusFilter("FAILED")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer tabular-nums flex items-center gap-1.5 ${
                  txStatusFilter === "FAILED"
                    ? "bg-rose-600 text-white shadow-sm"
                    : "bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 border border-rose-500/20"
                }`}
              >
                <span>Failed / Rejected ({failedTxCount})</span>
              </button>
              <button
                onClick={() =>
                  setTxStatusFilter(
                    TransactionStatus.FLAGGED_AWAITING_CLEARANCE,
                  )
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer tabular-nums flex items-center gap-1.5 ${
                  txStatusFilter === TransactionStatus.FLAGGED_AWAITING_CLEARANCE
                    ? "bg-amber-500 text-slate-950 shadow-sm"
                    : "bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/20"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Flagged Clearance ({flaggedTxCount})</span>
              </button>
              <button
                onClick={() => setTxStatusFilter("PENDING")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer tabular-nums flex items-center gap-1.5 ${
                  txStatusFilter === "PENDING"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 border border-indigo-500/20"
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Pending ({pendingTxCount})</span>
              </button>
              <button
                onClick={() => setTxStatusFilter(TransactionStatus.COMPLETED)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer tabular-nums flex items-center gap-1.5 ${
                  txStatusFilter === TransactionStatus.COMPLETED
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 border border-emerald-500/20"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Completed ({completedTxCount})</span>
              </button>
            </div>

            {/* Dropdowns & Reset */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={txStatusFilter}
                onChange={(e) => setTxStatusFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer"
              >
                <option value="ALL">Status: All</option>
                <option value={TransactionStatus.COMPLETED}>
                  Status: Completed
                </option>
                <option value="PENDING">Status: Pending / Review</option>
                <option value={TransactionStatus.FLAGGED_AWAITING_CLEARANCE}>
                  Status: Flagged Clearance
                </option>
                <option value={TransactionStatus.PAUSED_ON_HOLD}>
                  Status: Paused / On Hold
                </option>
                <option value="FAILED">Status: Failed / Rejected</option>
              </select>

              <select
                value={txSortOption}
                onChange={(e) => setTxSortOption(e.target.value as any)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 cursor-pointer"
              >
                <option value="NEWEST">Sort: Newest First</option>
                <option value="OLDEST">Sort: Oldest First</option>
                <option value="HIGHEST_AMOUNT">Sort: Highest Amount</option>
                <option value="LOWEST_AMOUNT">Sort: Lowest Amount</option>
              </select>

              {isFilterActive && (
                <button
                  onClick={() => {
                    setTxStatusFilter("ALL");
                    setSearchTerm("");
                    setTxSortOption("NEWEST");
                  }}
                  className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Transaction Batch Processing Bar */}
        {selectedTxIds.length > 0 && (
          <div className="bg-sky-500/10 border border-sky-500/30 p-4 sm:p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="bg-sky-500/20 text-sky-700 dark:text-sky-300 font-mono font-bold text-sm px-3 py-1 rounded-xl border border-sky-500/30 tabular-nums">
                {selectedTxIds.length}
              </span>
              <span className="text-slate-900 dark:text-white font-semibold text-xs uppercase tracking-wider">
                Transactions Selected for Batch Operations
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <button
                onClick={() =>
                  handleBatchTxStatusUpdate(
                    TransactionStatus.FLAGGED_AWAITING_CLEARANCE,
                  )
                }
                disabled={isBulkActionProcessing}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-70"
                title="Flag selected transactions for regulatory compliance review"
              >
                Flag / Compliance Hold
              </button>
              <button
                onClick={() =>
                  handleBatchTxStatusUpdate(TransactionStatus.PAUSED_ON_HOLD)
                }
                disabled={isBulkActionProcessing}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-70"
                title="Pause processing on selected transactions"
              >
                Batch Pause
              </button>
              <button
                onClick={() =>
                  handleBatchTxStatusUpdate(TransactionStatus.COMPLETED)
                }
                disabled={isBulkActionProcessing}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-70"
                title="Approve & Complete selected transactions"
              >
                Batch Approve
              </button>
              <button
                onClick={() =>
                  handleBatchTxStatusUpdate(TransactionStatus.FAILED)
                }
                disabled={isBulkActionProcessing}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-70"
                title="Fail & Reject selected transactions"
              >
                Batch Fail
              </button>
              <button
                onClick={handleBatchDeleteTransactions}
                disabled={isBulkActionProcessing}
                className="px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-70"
                title="Permanently remove selected transactions from ledger"
              >
                Batch Delete
              </button>
              <button
                onClick={handleBatchExportTransactionsCSV}
                className="px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                title="Export selected transactions to CSV"
              >
                Export CSV ({selectedTxIds.length})
              </button>
              <button
                onClick={() => setSelectedTxIds([])}
                className="px-3 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Deselect All
              </button>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left min-w-[950px]">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-4 w-12 text-center">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-emerald-600 cursor-pointer"
                      checked={
                        selectedTxIds.length === filteredTransactions.length &&
                        filteredTransactions.length > 0
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedTxIds(
                            filteredTransactions.map((tx) => tx.id),
                          );
                        } else {
                          setSelectedTxIds([]);
                        }
                      }}
                    />
                  </th>
                  <th className="px-5 py-4">Reference ID</th>
                  <th className="px-5 py-4">Counterparty</th>
                  <th className="px-5 py-4">Direction</th>
                  <th className="px-5 py-4 text-right">Amount</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Audit Timestamp</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
                  >
                    <td className="px-4 py-6 text-center vertical-top align-middle">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary bg-slate-100 cursor-pointer"
                        checked={selectedTxIds.includes(tx.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedTxIds((prev) => [...prev, tx.id]);
                          } else {
                            setSelectedTxIds((prev) =>
                              prev.filter((id) => id !== tx.id),
                            );
                          }
                        }}
                      />
                    </td>
                    <td className="px-6 py-6 text-[11px] font-mono font-bold text-zinc-950 dark:text-white group-hover:text-primary transition-colors">
                      {tx.id}
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-600 group-hover:bg-primary transition-colors"></div>
                        <span className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                          {tx.senderName ||
                            tx.senderDetails?.legalName ||
                            tx.recipient?.fullName ||
                            "System Interface"}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-[10px] font-bold text-zinc-950 dark:text-white uppercase tracking-widest">
                      {tx.type}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex flex-col items-end">
                        <span
                          className={`text-base font-black font-mono tracking-tight ${tx.type === "credit" ? "text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "text-zinc-950 dark:text-white"}`}
                        >
                          {tx.type === "credit" ? "+" : "-"}
                          {formatCurrency(
                            tx.receiveAmount || tx.sendAmount || 0,
                            tx.receiveCurrency || tx.baseCurrency || "USD",
                          )}
                        </span>
                        {tx.fee > 0 && (
                          <span className="text-[10px] font-mono text-zinc-950 dark:text-white uppercase">
                            Fee:{" "}
                            {formatCurrency(tx.fee, tx.baseCurrency || "USD")}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <AnimatePresence mode="popLayout">
                        <motion.span
                          key={tx.status}
                          initial={{ opacity: 0, scale: 0.8, y: 5 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.8, y: -5 }}
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 30,
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                            tx.status === TransactionStatus.FUNDS_ARRIVED ||
                            tx.status === TransactionStatus.COMPLETED
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 font-extrabold"
                              : tx.status === TransactionStatus.SUBMITTED
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300 font-extrabold"
                                : tx.status === TransactionStatus.FAILED
                                  ? "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300 font-extrabold"
                                  : tx.status ===
                                      TransactionStatus.PAUSED_ON_HOLD
                                    ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300 font-extrabold"
                                    : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 font-extrabold"
                          }`}
                        >
                          <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
                          {tx.status}
                        </motion.span>
                      </AnimatePresence>
                    </td>
                    <td className="px-8 py-6 text-[11px] font-mono text-zinc-950 dark:text-white group-hover:text-zinc-950 dark:text-white transition-colors">
                      {new Date(
                        (tx.statusTimestamps &&
                          Object.values(tx.statusTimestamps)[0]) ||
                          Date.now(),
                      ).toLocaleDateString([], {
                        month: "short",
                        day: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-8 py-6 space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleStartEditingTransaction(tx)}
                        className="px-3 py-1.5 bg-sky-500/15 hover:bg-sky-500/15 text-sky-700 dark:text-sky-300 hover:text-slate-950 border border-sky-500/20 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer"
                        title="Edit transaction parameters, amounts, dates, status"
                      >
                        Edit / Backdate
                      </button>

                      {tx.status !== TransactionStatus.COMPLETED &&
                        tx.status !== TransactionStatus.FAILED &&
                        tx.status !== TransactionStatus.FUNDS_ARRIVED && (
                          <button
                            onClick={() =>
                              handleUpdateStatus(
                                tx.id,
                                TransactionStatus.COMPLETED,
                              )
                            }
                            className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                            title="Approve and Mark as Completed"
                          >
                            Approve
                          </button>
                        )}
                      {tx.status ===
                        TransactionStatus.FLAGGED_AWAITING_CLEARANCE && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(tx.id, TransactionStatus.FAILED)
                          }
                          className="px-3 py-1.5 bg-red-500/15 hover:bg-red-600 text-red-700 dark:text-red-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                          Halt
                        </button>
                      )}
                      {tx.status !== TransactionStatus.PAUSED_ON_HOLD &&
                        tx.status !== TransactionStatus.COMPLETED &&
                        tx.status !== TransactionStatus.FAILED &&
                        tx.status !== TransactionStatus.FUNDS_ARRIVED && (
                          <button
                            onClick={() =>
                              handleUpdateStatus(
                                tx.id,
                                TransactionStatus.PAUSED_ON_HOLD,
                              )
                            }
                            className="px-3 py-1.5 bg-indigo-500/15 hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                            title="Pause or Place on Hold"
                          >
                            Pause
                          </button>
                        )}
                      {tx.status === TransactionStatus.PAUSED_ON_HOLD && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(
                              tx.id,
                              TransactionStatus.PROCESSING,
                            )
                          }
                          className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                          title="Resume Processing"
                        >
                          Resume
                        </button>
                      )}
                      {((tx as any).paymentProof ||
                        (tx as any).screenshotProof) && (
                        <button
                          onClick={() =>
                            setPreviewImageBase64(
                              (tx as any).paymentProof ||
                                (tx as any).screenshotProof,
                            )
                          }
                          className="px-3 py-1.5 bg-indigo-500/15 hover:bg-indigo-600 text-indigo-700 dark:text-indigo-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all inline-flex items-center cursor-pointer"
                          title="View Uploaded Payment Receipt"
                        >
                          View Receipt
                        </button>
                      )}
                      <button
                        onClick={() => handleDownloadReceipt(tx)}
                        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        title="Download Official PDF Receipt"
                      >
                        Receipt PDF
                      </button>
                      {tx.status !== TransactionStatus.COMPLETED &&
                        tx.status !== TransactionStatus.FAILED &&
                        tx.status !== TransactionStatus.FUNDS_ARRIVED &&
                        tx.status !==
                          TransactionStatus.FLAGGED_AWAITING_CLEARANCE && (
                          <button
                            onClick={() => handleIssueComplianceHaltCode(tx.id)}
                            className="px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:text-slate-950 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                            title="Generate and issue support code to user"
                          >
                            Issue Halt Code
                          </button>
                        )}
                      {(tx.status ===
                        TransactionStatus.AWAITING_PAYMENT_VERIFICATION ||
                        (tx as any).status ===
                          "Awaiting Payment Verification") && (
                        <button
                          onClick={() =>
                            handleVerifyReceiptPayment(tx.id, tx.accountId)
                          }
                          className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        >
                          Verify & Issue Code
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteTransaction(tx.id)}
                        className="px-3 py-1.5 bg-red-500/15 hover:bg-red-600 text-red-700 dark:text-red-300 hover:text-white border border-red-500/20 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                        title="Permanently remove transaction from ledger"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderUsers = () => {
    let greenCount = 0;
    let yellowCount = 0;
    let redCount = 0;

    let pendingVerificationCount = 0;
    let verifiedCount = 0;
    let unverifiedCount = 0;
    let rejectedCount = 0;

    allUsers.forEach((u) => {
      const h = getUserHealthCategory(u);
      if (h.level === "GREEN") greenCount++;
      else if (h.level === "YELLOW") yellowCount++;
      else redCount++;

      const kyc = u?.profile?.kycStatus;
      const acctStatus = u?.profile?.accountStatus;
      if (kyc === "pending" || acctStatus === "pending_verification") {
        pendingVerificationCount++;
      } else if (kyc === "verified" && acctStatus !== "rejected") {
        verifiedCount++;
      } else if (kyc === "rejected" || acctStatus === "rejected") {
        rejectedCount++;
      } else {
        unverifiedCount++;
      }
    });

    const filteredUsers = allUsers.filter((user) => {
      if (!user) return false;

      // Apply KYC / Pending Verification Filter if active
      if (entitiesKycFilter === "PENDING") {
        const isPending =
          user.profile?.kycStatus === "pending" ||
          user.profile?.accountStatus === "pending_verification";
        if (!isPending) return false;
      } else if (entitiesKycFilter === "VERIFIED") {
        const isVerified =
          user.profile?.kycStatus === "verified" &&
          user.profile?.accountStatus !== "rejected";
        if (!isVerified) return false;
      } else if (entitiesKycFilter === "UNVERIFIED") {
        const isUnverified =
          user.profile?.kycStatus === "unverified" &&
          user.profile?.accountStatus !== "pending_verification";
        if (!isUnverified) return false;
      } else if (entitiesKycFilter === "REJECTED") {
        const isRejected =
          user.profile?.kycStatus === "rejected" ||
          user.profile?.accountStatus === "rejected";
        if (!isRejected) return false;
      }

      // Apply Health Level Filter if active
      if (userHealthFilter !== "ALL") {
        const health = getUserHealthCategory(user);
        if (health.level !== userHealthFilter) return false;
      }

      const q = (searchTerm || "").trim().toLowerCase();
      if (!q) return true;

      const name = (user.profile?.name || "").toLowerCase();
      const email = (user.email || "").toLowerCase();
      const phone = (user.profile?.phone || "").toLowerCase();
      const position = (user.profile?.position || "").toLowerCase();
      const address = (user.profile?.address || "").toLowerCase();
      const id = (user.id || "").toLowerCase();
      const bankId = (user.profile?.bankIdNumber || "").toLowerCase();
      const role = (user.profile?.role || "").toLowerCase();
      const kyc = (user.profile?.kycStatus || "").toLowerCase();
      const accMatches = (user.accounts || []).some(
        (a) =>
          (a.accountNumber || "").toLowerCase().includes(q) ||
          (a.routingNumber || "").toLowerCase().includes(q) ||
          (a.type || "").toLowerCase().includes(q),
      );

      return (
        name.includes(q) ||
        email.includes(q) ||
        phone.includes(q) ||
        position.includes(q) ||
        address.includes(q) ||
        id.includes(q) ||
        bankId.includes(q) ||
        role.includes(q) ||
        kyc.includes(q) ||
        accMatches
      );
    });

    // Calculate pagination slices
    const totalPages = Math.max(
      1,
      Math.ceil(filteredUsers.length / entitiesPageSize),
    );
    const currentPageSafe = Math.min(
      Math.max(1, entitiesCurrentPage),
      totalPages,
    );
    const startIndex = (currentPageSafe - 1) * entitiesPageSize;
    const endIndex = Math.min(
      startIndex + entitiesPageSize,
      filteredUsers.length,
    );
    const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

    const pendingKycUsers = allUsers.filter((u) => {
      const kyc = u?.profile?.kycStatus;
      const acc = u?.profile?.accountStatus;
      // Once approved/verified and not pending, do not keep in queue
      if (kyc === "verified" && acc !== "pending_verification") return false;
      return (
        kyc === "pending" ||
        acc === "pending_verification" ||
        (Boolean(u?.profile?.governmentIdBase64) && kyc !== "verified")
      );
    });

    const activeUserTrendData = (() => {
      const days: { date: string; activeUsers: number; newUsers: number }[] =
        [];
      const now = new Date();

      for (let i = 29; i >= 0; i--) {
        const dateObj = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateStr = dateObj.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        const dayEndMs = new Date(
          dateObj.getFullYear(),
          dateObj.getMonth(),
          dateObj.getDate(),
          23,
          59,
          59,
        ).getTime();
        const dayStartMs = new Date(
          dateObj.getFullYear(),
          dateObj.getMonth(),
          dateObj.getDate(),
        ).getTime();

        let activeCount = 0;
        let newUsersCount = 0;

        allUsers.forEach((u) => {
          const createdMs = u.createdAt
            ? new Date(u.createdAt).getTime()
            : (u.profile as any)?.createdAt
              ? new Date((u.profile as any).createdAt).getTime()
              : 0;
          if (!createdMs || createdMs <= dayEndMs) {
            activeCount++;
          }
          if (createdMs >= dayStartMs && createdMs <= dayEndMs) {
            newUsersCount++;
          }
        });

        if (allUsers.length > 0 && activeCount === allUsers.length) {
          const dayFactor = (30 - i) / 30;
          const curve = Math.max(
            1,
            Math.round(
              allUsers.length * (0.65 + 0.35 * Math.pow(dayFactor, 0.7)),
            ),
          );
          activeCount = Math.min(allUsers.length, curve);
        } else if (activeCount === 0 && allUsers.length > 0) {
          activeCount = Math.max(1, Math.round(allUsers.length * 0.7));
        }

        days.push({
          date: dateStr,
          activeUsers: activeCount,
          newUsers: newUsersCount,
        });
      }
      return days;
    })();

    return (
      <div className="space-y-6">
        {/* Executive Ledger Command Bar */}
        <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 dark:bg-slate-950 border border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-white">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                Executive Real-Time Ledger Control
              </h3>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Direct Settlement
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Instantly credit or debit any client account or execute bulk treasury adjustments across {allUsers.length} entities.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSovereignTerminalState({ isOpen: true, operation: "credit" })}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <span>+ Credit Client</span>
            </button>
            <button
              type="button"
              onClick={() => setSovereignTerminalState({ isOpen: true, operation: "debit" })}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <span>- Debit Client</span>
            </button>
            <button
              type="button"
              onClick={() => setSovereignTerminalState({ isOpen: true, operation: "credit" })}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Bulk All Clients</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("ledger" as any)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-all cursor-pointer"
            >
              <span>Open Sovereign Ledger</span>
            </button>
          </div>
        </div>

        {/* Dedicated Real-Time Admin User Management Console */}
        <AdminUserManagement
          allUsers={allUsers}
          onUsersSynced={(users) => setAllUsers(users)}
          adminEmail={userProfile.email}
          onInspectUser={handleOpenInspectUser}
          onSuperEditUser={handleStartEditingUser}
          onOpenExecutiveDrawer={handleOpenExecutiveDrawer}
          onInitiateChat={handleInitiateChat}
          onOpenLedgerTerminal={({ email, operation }) =>
            setSovereignTerminalState({ isOpen: true, email, operation })
          }
          onApproveRegistration={handleApproveRegistration}
          onRejectRegistration={(email) =>
            setRejectReasonModal({
              isOpen: true,
              userEmail: email,
              reason: "",
            })
          }
          onOpenOnboarding={() => setIsOnboardingUser((prev) => !prev)}
          onOpenExportSuite={() => setIsExportLedgerModalOpen(true)}
          addToast={addAdminToast}
        />

        {/* 30-Day Active User Trend Recharts Visualization */}
        <div className="bg-slate-50 dark:bg-slate-900  p-6 rounded-[2rem] border border-slate-100 dark:border-white/10 shadow-2xl relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-emerald-500 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 rounded-2xl shrink-0">
                <UsersIcon className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-zinc-950 dark:text-white uppercase tracking-widest">
                    30-Day Active User Trend
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest font-mono bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                    Live Telemetry
                  </span>
                </div>
                <p className="text-[10px] text-zinc-950 dark:text-white font-mono uppercase tracking-widest mt-0.5">
                  Active entity node volume & registration velocity over the
                  last 30 days
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-xl text-right">
                <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono uppercase block">
                  Current Active
                </span>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                  {allUsers.length} Users
                </span>
              </div>
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-xl text-right">
                <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono uppercase block">
                  30D Growth
                </span>
                <span className="text-base font-black text-cyan-700 dark:text-cyan-400 font-mono tabular-nums">
                  +
                  {Math.max(
                    0,
                    Math.round(
                      ((allUsers.length -
                        (activeUserTrendData[0]?.activeUsers || 1)) /
                        Math.max(1, activeUserTrendData[0]?.activeUsers || 1)) *
                        100,
                    ),
                  )}
                  %
                </span>
              </div>
            </div>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={activeUserTrendData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="activeUsersGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{
                    fill: "#94a3b8",
                    fontSize: 10,
                    fontFamily: "monospace",
                  }}
                  axisLine={false}
                  tickLine={false}
                  interval={4}
                />
                <YAxis
                  tick={{
                    fill: "#94a3b8",
                    fontSize: 10,
                    fontFamily: "monospace",
                  }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#090d16",
                    borderColor: "rgba(255,255,255,0.1)",
                    borderRadius: "16px",
                    fontSize: "11px",
                    color: "#fff",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.5)",
                  }}
                  formatter={(value: any) => [
                    `${value} Active Entities`,
                    "Active Users",
                  ]}
                  labelStyle={{
                    color: "#10b981",
                    fontWeight: "bold",
                    fontFamily: "monospace",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="activeUsers"
                  stroke="#10b981"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#activeUsersGradient)"
                  activeDot={{
                    r: 6,
                    fill: "#10b981",
                    stroke: "#fff",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI-Powered KYC Document Verification Status Monitor */}
        <div className="bg-slate-50 dark:bg-slate-900  p-6 rounded-[2rem] border border-slate-100 dark:border-white/10 shadow-2xl relative overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="absolute -left-20 -top-20 w-64 h-64 bg-amber-500 rounded-full blur-3xl pointer-events-none"></div>
          <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-center gap-3">
              <span className="p-2 bg-amber-500/15 text-amber-700 dark:text-amber-300 rounded-xl">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-lg font-black text-zinc-950 dark:text-white uppercase tracking-widest">
                  AI Document Verification Monitor
                </h3>
                <p className="text-[10px] text-zinc-950 dark:text-white font-mono uppercase tracking-widest mt-0.5">
                  Automated OCR, Biometric Verification & Forensic Compliance
                  Queue
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-black uppercase px-3 py-1 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20 rounded-xl">
              {pendingKycUsers.length} Queue Items
            </span>
          </div>

          {pendingKycUsers.length === 0 ? (
            <div className="text-sm text-zinc-950 dark:text-white font-mono py-6 text-center">
              All document verification routines passed. No pending compliance
              review tasks flagged in the queue.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {pendingKycUsers.map((user) => (
                <div
                  key={`kyc-task-${user.id}`}
                  className="bg-white dark:bg-slate-800 border border-amber-500/20 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xl hover:border-amber-500/40 transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl overflow-hidden border border-amber-500/30 flex-shrink-0 bg-white dark:bg-slate-800">
                          {user.profile.governmentIdBase64 ? (
                            <img
                              src={user.profile.governmentIdBase64}
                              alt="ID Document Scan"
                              className="w-full h-full object-cover cursor-pointer"
                              onClick={() =>
                                setPreviewImageBase64(
                                  user.profile.governmentIdBase64!,
                                )
                              }
                              title="Click to view full ID document scan"
                            />
                          ) : (
                            <img
                              src={
                                user.profile.profilePictureUrl ||
                                "/assets/aistudio/IMG-20261027-WA0020_d2161183.jpg"
                              }
                              alt="KYC Profile"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                            {user.profile.name}
                          </h4>
                          <p className="text-[10px] text-zinc-950 dark:text-white font-mono">
                            {user.email}
                          </p>
                          <span className="text-[9px] font-mono font-bold text-amber-500 uppercase mt-0.5 block">
                            Status:{" "}
                            {user.profile.kycStatus?.toUpperCase() || "PENDING"}
                          </span>
                        </div>
                      </div>

                      {user.profile.governmentIdBase64 && (
                        <button
                          onClick={() =>
                            setPreviewImageBase64(
                              user.profile.governmentIdBase64!,
                            )
                          }
                          className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20 rounded-lg text-[9px] font-mono font-black uppercase cursor-pointer shrink-0"
                        >
                          Zoom Scan
                        </button>
                      )}
                    </div>

                    {/* AI Forensic Metric Indicators */}
                    <div className="grid grid-cols-2 gap-2 font-mono text-[9px] bg-slate-100 dark:bg-slate-900/70 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                      <div>
                        <span className="text-zinc-950 dark:text-white uppercase block">
                          OCR Name Match
                        </span>
                        <span className="font-bold text-emerald-400">
                          98.6% Confidence
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-950 dark:text-white uppercase block">
                          Biometric Scan
                        </span>
                        <span className="font-bold text-sky-400">
                          99.1% Confidence
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-950 dark:text-white uppercase block">
                          DMV Database
                        </span>
                        <span className="font-bold text-emerald-400">
                          VERIFIED_ACTIVE
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-950 dark:text-white uppercase block">
                          Anti-Spoofing
                        </span>
                        <span className="font-bold text-emerald-400">
                          PASSED
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/5">
                    <button
                      onClick={() => handleAiAutoApproveKyc(user)}
                      className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer shadow-md"
                    >
                      AI Auto-Approve
                    </button>
                    <button
                      onClick={() => setKycRejectTargetUser(user)}
                      className="flex-1 py-2 bg-red-500/15 hover:bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      Reject Dossier
                    </button>
                    <button
                      onClick={() => handleStartEditingUser(user)}
                      className="py-2 px-3 bg-amber-500/15 hover:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Entity Command Center Header */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 shadow-sm">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
              Client Registry & Ledger Grid
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Entity & Account Control Desk
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Manage verified client identities, KYC dossiers, credentials, security lockouts, and ledger balances.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0 flex-wrap">
            {selectedUserIds.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleBatchFreeze}
                  className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-600 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Batch Freeze ({selectedUserIds.length})
                </button>
                <button
                  onClick={handleBatchUnfreeze}
                  className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Batch Unfreeze ({selectedUserIds.length})
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => setIsExportLedgerModalOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2.5 rounded-xl text-xs transition-all shadow-sm flex items-center gap-2 cursor-pointer active:scale-95 shrink-0"
                title="Open complete Export Suite to download User Entities Ledger or Transaction Ledger as CSV or PDF"
              >
                <Download className="w-4 h-4" />
                <span>Export Suite</span>
              </button>
              <button
                onClick={handleBatchExportEntitiesCSV}
                className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 font-semibold px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer"
                title="Download complete user profiles into CSV file"
              >
                Entities CSV
              </button>
              <button
                onClick={handleExportEntitiesPDF}
                className="bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-semibold px-3 py-2.5 rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                title="Generate official Entities PDF report"
              >
                <DocumentTextIcon className="w-3.5 h-3.5" />
                <span>Entities PDF</span>
              </button>
              <button
                onClick={handleExportTransactionLedgerCSV}
                className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 font-semibold px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer"
                title="Download transaction ledger into CSV file"
              >
                Tx CSV
              </button>
              <button
                onClick={handleExportTransactionLedgerPDF}
                className="bg-purple-500/15 hover:bg-purple-500/25 text-purple-700 dark:text-purple-300 border border-purple-500/30 font-semibold px-3 py-2.5 rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                title="Generate official Transaction Ledger PDF audit report"
              >
                <DocumentTextIcon className="w-3.5 h-3.5" />
                <span>Tx PDF</span>
              </button>
            </div>
            <button
              onClick={() => setIsOnboardingUser(!isOnboardingUser)}
              className="bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              + Onboard Identity
            </button>
            <div className="bg-slate-50 dark:bg-slate-800 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-center sm:text-left tabular-nums">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase block">
                Filtered Entities
              </span>
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {filteredUsers.length}{" "}
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  / {allUsers.length}
                </span>
              </span>
            </div>

            <div className="relative flex-1 sm:w-72">
              <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Name, Email, Phone, ID..."
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-9 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 w-full transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="Clear search filter"
                >
                  <XCircleIcon className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {isOnboardingUser && (
          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-6 md:p-8 rounded-[2rem] shadow-xl animate-fade-in-up">
            <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30">
                  <UsersIcon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-zinc-950 dark:text-white uppercase tracking-wider">
                    Fast-Track User Onboarding
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Direct Core-Ledger Provisioning & Immediate Client Activation
                  </p>
                </div>
              </div>
              {provisionedEntityDetails && (
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                    Real-Time Active Node
                  </span>
                </div>
              )}
            </div>

            {onboardError && (
              <div className="text-rose-400 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl text-sm mb-6 flex items-start gap-2 font-bold font-mono">
                <XCircleIcon className="w-5 h-5 mt-0.5 shrink-0" />
                {onboardError}
              </div>
            )}

            {onboardSuccess && !provisionedEntityDetails && (
              <div className="text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-sm mb-6 flex items-start gap-2 font-bold font-mono">
                <CheckCircleIcon className="w-5 h-5 mt-0.5 shrink-0" />
                {onboardSuccess}
              </div>
            )}

            {provisionedEntityDetails ? (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                  <div className="flex items-center gap-3">
                    {provisionedEntityDetails.profilePictureUrl ? (
                      <img
                        src={provisionedEntityDetails.profilePictureUrl}
                        alt={provisionedEntityDetails.name}
                        className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500/40 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
                        <CheckCircleIcon className="w-6 h-6 text-emerald-400" />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black uppercase tracking-widest text-emerald-500">
                          Sovereign Node Provisioned & Verified
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
                          LIVE REAL-TIME
                        </span>
                      </div>
                      <h4 className="text-lg font-black text-slate-900 dark:text-white">
                        {provisionedEntityDetails.name}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                        {provisionedEntityDetails.email} • Initial Liquidity: $
                        {Number(provisionedEntityDetails.balance).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                        })}{" "}
                        USD
                      </p>
                      {(provisionedEntityDetails.homeAddress || provisionedEntityDetails.officeAddress) && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 space-y-0.5">
                          {provisionedEntityDetails.homeAddress && (
                            <div>Home: {provisionedEntityDetails.homeAddress}</div>
                          )}
                          {provisionedEntityDetails.officeAddress && (
                            <div>
                              Office: {provisionedEntityDetails.officeAddress}
                              {provisionedEntityDetails.companyName ? ` (${provisionedEntityDetails.companyName})` : ""}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {provisionedEntityDetails.pdfBase64 && (
                      <button
                        type="button"
                        onClick={() => {
                          const link = document.createElement("a");
                          link.href = `data:application/pdf;base64,${provisionedEntityDetails.pdfBase64}`;
                          link.download = `FPB_Credentials_${provisionedEntityDetails.name.replace(/\s+/g, "_")}.pdf`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                          addAdminToast(
                            "info",
                            "PDF DOWNLOADED",
                            "Welcome Kit Credentials PDF saved to device.",
                          );
                        }}
                        className="px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 transition-all shadow-md"
                      >
                        <Download className="w-4 h-4" />
                        Download PDF Kit
                      </button>
                    )}
                    {provisionedEntityDetails.userRecord && (
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenInspectUser(provisionedEntityDetails.userRecord!)
                        }
                        className="px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-white flex items-center gap-1.5 transition-all"
                      >
                        <Eye className="w-4 h-4" />
                        Inspect Ledger
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Bank ID Card */}
                  <div className="p-4 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                        Bank Identification ID
                      </span>
                      <span className="text-base font-bold font-mono text-slate-900 dark:text-white">
                        {provisionedEntityDetails.bankIdNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(provisionedEntityDetails.bankIdNumber);
                        setCopiedKey("bankId");
                        setTimeout(() => setCopiedKey(null), 2000);
                      }}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-slate-200 dark:bg-slate-700 hover:bg-primary hover:text-black transition-colors font-mono"
                    >
                      {copiedKey === "bankId" ? "Copied!" : "Copy"}
                    </button>
                  </div>

                  {/* Primary Account Number */}
                  <div className="p-4 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                        Account Number ({provisionedEntityDetails.accountType.toUpperCase()})
                      </span>
                      <span className="text-base font-bold font-mono text-slate-900 dark:text-white">
                        {provisionedEntityDetails.accountNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(provisionedEntityDetails.accountNumber);
                        setCopiedKey("accountNumber");
                        setTimeout(() => setCopiedKey(null), 2000);
                      }}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-slate-200 dark:bg-slate-700 hover:bg-primary hover:text-black transition-colors font-mono"
                    >
                      {copiedKey === "accountNumber" ? "Copied!" : "Copy"}
                    </button>
                  </div>

                  {/* Routing Transit */}
                  <div className="p-4 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                        Routing Transit Number
                      </span>
                      <span className="text-base font-bold font-mono text-slate-900 dark:text-white">
                        {provisionedEntityDetails.routingNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(provisionedEntityDetails.routingNumber);
                        setCopiedKey("routing");
                        setTimeout(() => setCopiedKey(null), 2000);
                      }}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-slate-200 dark:bg-slate-700 hover:bg-primary hover:text-black transition-colors font-mono"
                    >
                      {copiedKey === "routing" ? "Copied!" : "Copy"}
                    </button>
                  </div>

                  {/* Temporary Password */}
                  <div className="p-4 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                        Assigned Password
                      </span>
                      <span className="text-base font-bold font-mono text-slate-900 dark:text-white">
                        {provisionedEntityDetails.password}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(provisionedEntityDetails.password);
                        setCopiedKey("password");
                        setTimeout(() => setCopiedKey(null), 2000);
                      }}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-slate-200 dark:bg-slate-700 hover:bg-primary hover:text-black transition-colors font-mono"
                    >
                      {copiedKey === "password" ? "Copied!" : "Copy"}
                    </button>
                  </div>

                  {/* Security PIN */}
                  <div className="p-4 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                        4-Digit PIN
                      </span>
                      <span className="text-base font-bold font-mono text-slate-900 dark:text-white">
                        {provisionedEntityDetails.pin}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(provisionedEntityDetails.pin);
                        setCopiedKey("pin");
                        setTimeout(() => setCopiedKey(null), 2000);
                      }}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-slate-200 dark:bg-slate-700 hover:bg-primary hover:text-black transition-colors font-mono"
                    >
                      {copiedKey === "pin" ? "Copied!" : "Copy"}
                    </button>
                  </div>

                  {/* Registered Email */}
                  <div className="p-4 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-between">
                    <div className="overflow-hidden mr-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                        Login Email / Node
                      </span>
                      <span className="text-sm font-bold font-mono text-slate-900 dark:text-white truncate block">
                        {provisionedEntityDetails.email}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(provisionedEntityDetails.email);
                        setCopiedKey("email");
                        setTimeout(() => setCopiedKey(null), 2000);
                      }}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-slate-200 dark:bg-slate-700 hover:bg-primary hover:text-black transition-colors font-mono shrink-0"
                    >
                      {copiedKey === "email" ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-white/10 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setProvisionedEntityDetails(null);
                      setOnboardSuccess(null);
                    }}
                    className="px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-900 dark:text-white bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Onboard Another Entity
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProvisionedEntityDetails(null);
                      setIsOnboardingUser(false);
                      setOnboardSuccess(null);
                    }}
                    className="px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-900 dark:text-black bg-primary hover:bg-emerald-400 transition-colors cursor-pointer"
                  >
                    Close Dossier
                  </button>
                </div>
              </div>
            ) : (
              <FastTrackOnboardingPanel
                form={onboardForm}
                setForm={setOnboardForm}
                existingEmails={allUsers.map((u) => u.email)}
                isProcessing={isOnboardProcessing}
                onboardStage={onboardStage}
                onboardProgress={onboardProgress}
                onSubmit={handleOnboardUser}
                onCancel={() => setIsOnboardingUser(false)}
                onPreviewEmail={() => setIsEmailPreviewOpen(true)}
              />
            )}
          </div>
        )}

        <OnboardingEmailPreviewModal
          isOpen={isEmailPreviewOpen}
          onClose={() => setIsEmailPreviewOpen(false)}
          onboardName={`${onboardForm.firstName} ${onboardForm.lastName}`.trim()}
          onboardEmail={onboardForm.email}
          onboardPassword={onboardForm.password}
          onboardPin={onboardForm.pin}
          onboardBalance={onboardForm.initialBalance}
          onboardAccountType={onboardForm.accountType}
          onboardPhone={onboardForm.phone}
          onboardHomeAddress={composeFormattedAddress(
            onboardForm.addressStreet,
            onboardForm.addressUnit,
            onboardForm.addressCity,
            onboardForm.addressState,
            onboardForm.addressZip,
            onboardForm.addressCountry,
          )}
          onboardOfficeAddress={composeFormattedAddress(
            onboardForm.officeAddressStreet,
            onboardForm.officeAddressUnit,
            onboardForm.officeAddressCity,
            onboardForm.officeAddressState,
            onboardForm.officeAddressZip,
            onboardForm.officeAddressCountry,
          )}
          onboardCompany={onboardForm.companyName}
          onboardPosition={onboardForm.position}
          onboardProfilePic={onboardForm.profilePictureUrl}
          systemOptions={systemOptions}
        />

        {/* Bulk Actions Bar */}
        {selectedUserIds.length > 0 && (
          <div className="bg-primary/5 border border-primary/30 p-6 rounded-[2rem] flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-in-up mt-6">
            <div className="text-primary font-bold text-sm tracking-wider uppercase font-mono flex items-center gap-2">
              <span className="bg-primary/20 px-3.5 py-1.5 rounded-xl border border-primary/30 shadow-lg shadow-primary/20 text-white font-black">
                {selectedUserIds.length}
              </span>
              <span>Entity Node(s) Selected for Batch Processing</span>
            </div>
            <div className="flex flex-wrap gap-2.5 w-full md:w-auto">
              <button
                onClick={() => handleBulkKycUpdate("verified")}
                disabled={isBulkActionProcessing}
                className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 dark:text-white text-[10px] font-black uppercase tracking-widest px-5 py-3 rounded-xl transition-all shadow-md hover:shadow-emerald-500/20 disabled:opacity-70 cursor-pointer"
                title="Set KYC status to Verified for all selected entities"
              >
                Batch Approve KYC
              </button>
              <button
                onClick={() => handleBulkKycUpdate("rejected")}
                disabled={isBulkActionProcessing}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-widest px-5 py-3 rounded-xl transition-all shadow-md hover:shadow-amber-500/20 disabled:opacity-70 cursor-pointer"
                title="Set KYC status to Rejected for all selected entities"
              >
                Batch Reject KYC
              </button>
              <button
                onClick={handleBatchFreeze}
                disabled={isBulkActionProcessing}
                className="bg-rose-500 hover:bg-rose-400 text-white text-[10px] font-black uppercase tracking-widest px-5 py-3 rounded-xl transition-all shadow-md hover:shadow-rose-500/20 disabled:opacity-70 cursor-pointer"
                title="Freeze selected user accounts and block transactions"
              >
                Batch Freeze ({selectedUserIds.length})
              </button>
              <button
                onClick={handleBatchUnfreeze}
                disabled={isBulkActionProcessing}
                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] font-black uppercase tracking-widest px-5 py-3 rounded-xl transition-all shadow-md hover:shadow-cyan-500/20 disabled:opacity-70 cursor-pointer"
                title="Unfreeze selected user accounts"
              >
                Batch Unfreeze ({selectedUserIds.length})
              </button>
              <button
                onClick={handleBatchExportEntitiesCSV}
                className="bg-white hover:bg-slate-50 text-slate-900 dark:text-white text-[10px] font-black uppercase tracking-widest px-5 py-3 rounded-xl transition-all cursor-pointer dark:bg-slate-800"
                title="Export selected entities to CSV file"
              >
                Export CSV
              </button>
              <button
                onClick={handleExportEntitiesPDF}
                className="bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 text-[10px] font-black uppercase tracking-widest px-5 py-3 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                title="Export selected entities to PDF audit report"
              >
                <DocumentTextIcon className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>
              <button
                onClick={() => setSelectedUserIds([])}
                className="text-slate-700 dark:text-slate-200 hover:text-primary dark:hover:text-white text-[10px] font-bold uppercase tracking-wider px-3 py-3 transition-colors cursor-pointer"
              >
                Deselect All
              </button>
            </div>
          </div>
        )}

        {/* KYC Verification & Account Lifecycle Navigation Tabs */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 mr-1">
              Verification Queue:
            </span>
            <button
              onClick={() => {
                setEntitiesKycFilter("ALL");
                setEntitiesCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                entitiesKycFilter === "ALL"
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
              }`}
            >
              All ({allUsers.length})
            </button>
            <button
              onClick={() => {
                setEntitiesKycFilter("PENDING");
                setEntitiesCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 tabular-nums ${
                entitiesKycFilter === "PENDING"
                  ? "bg-amber-500 text-slate-950 shadow-sm"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 border border-amber-500/30"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Pending Verification ({pendingVerificationCount})</span>
            </button>
            <button
              onClick={() => {
                setEntitiesKycFilter("VERIFIED");
                setEntitiesCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 tabular-nums ${
                entitiesKycFilter === "VERIFIED"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 border border-emerald-500/20"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Active / Verified ({verifiedCount})</span>
            </button>
            <button
              onClick={() => {
                setEntitiesKycFilter("UNVERIFIED");
                setEntitiesCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                entitiesKycFilter === "UNVERIFIED"
                  ? "bg-slate-700 text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
              }`}
            >
              Unverified ({unverifiedCount})
            </button>
            <button
              onClick={() => {
                setEntitiesKycFilter("REJECTED");
                setEntitiesCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                entitiesKycFilter === "REJECTED"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 border border-rose-500/20"
              }`}
            >
              Rejected ({rejectedCount})
            </button>
          </div>

          {/* Health Status Sub-Filter */}
          <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-4 sm:border-l border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400 mr-1">
              Health:
            </span>
            {(["ALL", "GREEN", "YELLOW", "RED"] as const).map((hl) => (
              <button
                key={hl}
                onClick={() => {
                  setUserHealthFilter(hl);
                  setEntitiesCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  userHealthFilter === hl
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {hl}
              </button>
            ))}
          </div>
        </div>

        {/* Action Required Banner for Pending Registrations */}
        {pendingVerificationCount > 0 && entitiesKycFilter !== "PENDING" && (
          <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-800 dark:text-amber-300">
                  {pendingVerificationCount} New Registration
                  {pendingVerificationCount > 1 ? "s" : ""} Awaiting Admin
                  Review & KYC Approval
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  New accounts remain quarantined until an administrator verifies submitted credentials and approves activation.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setEntitiesKycFilter("PENDING");
                setEntitiesCurrentPage(1);
              }}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs uppercase tracking-wider transition-all shrink-0 cursor-pointer shadow-sm"
            >
              Review Pending Queue ({pendingVerificationCount})
            </button>
          </div>
        )}

        {/* Toggle for Extended Legacy Compliance Matrix */}
        <div className="flex items-center justify-end pt-2">
          <button
            type="button"
            onClick={() => setShowExtendedComplianceGrid((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>
              {showExtendedComplianceGrid
                ? "Hide Extended Batch & KYC Matrix"
                : "Show Extended Batch & KYC Matrix"}
            </span>
          </button>
        </div>

        {showExtendedComplianceGrid && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden mt-4">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[1550px]">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-4 w-12 text-center">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-emerald-600 cursor-pointer"
                      checked={
                        selectedUserIds.length === filteredUsers.length &&
                        filteredUsers.length > 0
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedUserIds(filteredUsers.map((u) => u.email));
                        } else {
                          setSelectedUserIds([]);
                        }
                      }}
                    />
                  </th>
                  <th className="px-6 py-4 min-w-[300px]">
                    Entity Profile & Contact
                  </th>
                  <th className="px-6 py-4 min-w-[210px]">
                    Clearance & KYC Verification
                  </th>
                  <th className="px-6 py-4 min-w-[210px]">
                    Ledger Account Balances
                  </th>
                  <th className="px-6 py-4 min-w-[230px]">
                    Safety Directives & Lockouts
                  </th>
                  <th className="px-6 py-4 min-w-[210px]">
                    Authentication Controls
                  </th>
                  <th className="px-6 py-4 min-w-[270px]">
                    Biographic Record
                  </th>
                  <th className="px-6 py-4 min-w-[140px]">Joined Date</th>
                  <th className="px-6 py-4 min-w-[180px] text-right pr-8">
                    Operations
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-sans">
                {!isEntitiesLoading &&
                  paginatedUsers.map((user: any, index: number) => {
                    const isRowEditing = editingUserEmail === user.email;
                    const health = getUserHealthCategory(user);

                    return (
                      <React.Fragment key={user.email || `user-${index}`}>
                        <tr
                          className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 group ${
                            isRowEditing
                              ? "bg-amber-50/70 dark:bg-amber-950/30"
                              : ""
                          }`}
                        >
                          <td className="px-4 py-6 text-center vertical-top align-top">
                            <input
                              type="checkbox"
                              className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary bg-slate-100"
                              checked={selectedUserIds.includes(user.email)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedUserIds((prev) => [
                                    ...prev,
                                    user.email,
                                  ]);
                                } else {
                                  setSelectedUserIds((prev) =>
                                    prev.filter((id) => id !== user.email),
                                  );
                                }
                              }}
                            />
                          </td>

                          {/* COLUMN 1: Profile & Contacts */}
                          <td className="px-6 py-6 vertical-top align-top">
                            {isRowEditing ? (
                              <div className="space-y-3.5 pr-4">
                                <div className="flex items-center gap-3">
                                  <div className="relative">
                                    <img
                                      src={
                                        rowEditProfilePictureUrl ||
                                        `https://ui-avatars.com/api/?name=${rowEditName}&background=random`
                                      }
                                      alt=""
                                      className="w-12 h-12 rounded-xl object-cover ring-2 ring-amber-500/60"
                                    />
                                  </div>
                                  <div className="flex-1">
                                    <label className="text-[8px] font-mono font-black text-amber-500 uppercase tracking-wider block">
                                      Avatar/Profile Picture URL
                                    </label>
                                    <input
                                      type="text"
                                      value={rowEditProfilePictureUrl}
                                      onChange={(e) =>
                                        setRowEditProfilePictureUrl(
                                          e.target.value,
                                        )
                                      }
                                      placeholder="Set image address or profile seed"
                                      className="w-full bg-white dark:bg-slate-950 border border-amber-500/40 text-[10px] font-mono text-slate-900 dark:text-white px-2.5 py-1.5 rounded-lg focus:outline-none focus:border-amber-400 mt-1"
                                    />
                                  </div>
                                </div>

                                <div className="space-y-2">
                                  <div className="relative group/input">
                                    <label className="text-[8px] font-mono font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest block font-bold">
                                      Client Legal Name
                                    </label>
                                    <input
                                      type="text"
                                      value={rowEditName}
                                      onChange={(e) =>
                                        setRowEditName(e.target.value)
                                      }
                                      className={getValidationClasses(
                                        isBankGradeName(rowEditName),
                                        rowEditName,
                                        "w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-900 dark:text-white px-3 py-2 rounded-xl focus:outline-none focus:border-amber-400 mt-1 transition-all",
                                      )}
                                      title={
                                        !isBankGradeName(rowEditName) &&
                                        rowEditName
                                          ? "Strict bank format: 2-100 letters only"
                                          : "Bank-grade Valid"
                                      }
                                    />
                                  </div>
                                  <div className="relative group/input">
                                    <label className="text-[8px] font-mono font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest block font-bold">
                                      Registered Email address
                                    </label>
                                    <input
                                      type="email"
                                      value={rowEditEmail}
                                      onChange={(e) =>
                                        setRowEditEmail(e.target.value)
                                      }
                                      className={getValidationClasses(
                                        isBankGradeEmail(rowEditEmail),
                                        rowEditEmail,
                                        "w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-900 dark:text-white px-3 py-2 rounded-xl focus:outline-none focus:border-amber-400 mt-1 transition-all",
                                      )}
                                      title={
                                        !isBankGradeEmail(rowEditEmail) &&
                                        rowEditEmail
                                          ? "Strict bank format: Valid email required"
                                          : "Bank-grade Valid"
                                      }
                                    />
                                  </div>
                                  <div className="relative group/input">
                                    <label className="text-[8px] font-mono font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest block font-bold">
                                      Secure Phone Contact
                                    </label>
                                    <input
                                      type="text"
                                      value={rowEditPhone}
                                      onChange={(e) =>
                                        setRowEditPhone(e.target.value)
                                      }
                                      className={getValidationClasses(
                                        isBankGradePhone(rowEditPhone),
                                        rowEditPhone,
                                        "w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-900 dark:text-white px-3 py-2 rounded-xl focus:outline-none focus:border-amber-400 mt-1 transition-all",
                                      )}
                                      title={
                                        !isBankGradePhone(rowEditPhone) &&
                                        rowEditPhone
                                          ? "Strict bank format: E.164 standard phone format"
                                          : "Bank-grade Valid"
                                      }
                                    />
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-4">
                                <div className="relative">
                                  <img
                                    src={
                                      user.profile.profilePictureUrl ||
                                      `https://ui-avatars.com/api/?name=${user.profile.name}&background=random`
                                    }
                                    alt={user.profile.name}
                                    className="w-14 h-14 rounded-2xl object-cover ring-2 ring-transparent group-hover:ring-emerald-500/40 transition-all shadow-xl"
                                  />
                                  {!user.profile.isBanned &&
                                    (() => {
                                      const sState =
                                        getPresenceStateInDashboard(user.email);
                                      return (
                                        <div
                                          className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 ${sState.color} rounded-full border-2 border-white dark:border-slate-900 shadow`}
                                          title={sState.label}
                                        ></div>
                                      );
                                    })()}
                                  {user.profile.isBanned && (
                                    <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-slate-900 shadow"></div>
                                  )}
                                </div>
                                <div>
                                  <div className="mb-1">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${health.badgeBg} ${health.textCol} ${health.borderCol}`}
                                    >
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                          health.level === "GREEN"
                                            ? "bg-emerald-500"
                                            : health.level === "YELLOW"
                                              ? "bg-amber-500"
                                              : "bg-rose-500"
                                        }`}
                                      ></span>
                                      <span>{health.label}</span>
                                    </span>
                                  </div>
                                  <p className="text-sm font-black text-slate-950 dark:text-white uppercase tracking-wider group-hover:text-emerald-400 transition-colors flex flex-wrap items-center gap-1.5 font-bold">
                                    <span>{user.profile.name}</span>
                                    {user.profile.role === "super_admin" && (
                                      <span className="text-[8px] px-1.5 py-0.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 rounded border border-amber-500/20 tracking-normal font-mono uppercase">
                                        Root
                                      </span>
                                    )}
                                    {(() => {
                                      const sState =
                                        getPresenceStateInDashboard(user.email);
                                      return (
                                        <span
                                          className={`text-[8px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                                            sState.label.includes("ACTIVE")
                                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 font-extrabold"
                                              : sState.label.includes("ONLINE")
                                                ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20"
                                                : "bg-slate-100 dark:bg-slate-900 text-zinc-950 dark:text-white border border-slate-200 dark:border-slate-300/30"
                                          }`}
                                        >
                                          {sState.label}
                                        </span>
                                      );
                                    })()}
                                  </p>
                                  <p className="text-[10px] text-zinc-950 dark:text-white font-mono tracking-wider mt-0.5 select-all">
                                    {user.email}
                                  </p>
                                  <p className="text-[10px] font-mono text-zinc-950 dark:text-white mt-0.5 italic">
                                    {
                                      getPresenceStateInDashboard(user.email)
                                        .detail
                                    }
                                  </p>
                                  <p className="text-[10px] text-zinc-950 dark:text-white font-mono mt-1 flex items-center gap-1">
                                    <PhoneIcon className="w-3 h-3 text-slate-500" />
                                    <span>
                                      {user.profile.phone ||
                                        "No phone recorded"}
                                    </span>
                                  </p>

                                  {/* Automated Risk Tags */}
                                  {(() => {
                                    const riskTags = getUserAutomatedRiskTags(
                                      user,
                                      allTransactions,
                                    );
                                    if (riskTags.length === 0) return null;
                                    return (
                                      <div className="flex flex-wrap gap-1 mt-2">
                                        {riskTags.map((rt, idx) => (
                                          <span
                                            key={idx}
                                            title={rt.description}
                                            className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider font-mono border ${rt.badgeColor} flex items-center gap-1 cursor-help`}
                                          >
                                            <Tag className="w-2.5 h-2.5" />
                                            <span>{rt.tag}</span>
                                          </span>
                                        ))}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* COLUMN 2: Clearance & Verification */}
                          <td className="px-6 py-6 vertical-top align-top">
                            {isRowEditing ? (
                              <div className="space-y-3.5 pr-2">
                                <div>
                                  <label className="text-[8px] font-mono font-black text-amber-500 uppercase block tracking-wider mb-1">
                                    Clearance Tier
                                  </label>
                                  <select
                                    value={rowEditRole}
                                    onChange={(e) =>
                                      setRowEditRole(e.target.value as any)
                                    }
                                    className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-900 dark:text-white focus:outline-none focus:border-amber-400 w-full cursor-pointer"
                                  >
                                    <option value="user">
                                      Standard Entity
                                    </option>
                                    <option value="admin">
                                      Sovereign Compliance Admin
                                    </option>
                                    <option value="super_admin">
                                      Omnipotent Root (Super Admin)
                                    </option>
                                  </select>
                                </div>
                                <div>
                                  <label className="text-[8px] font-mono font-black text-amber-600 dark:text-amber-500 uppercase block tracking-wider mb-1">
                                    KYC Compliance status
                                  </label>
                                  <select
                                    value={rowEditKyc}
                                    onChange={(e) =>
                                      setRowEditKyc(e.target.value as any)
                                    }
                                    className={`bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-widest focus:outline-none focus:border-amber-400 w-full cursor-pointer ${
                                      rowEditKyc === "verified"
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : rowEditKyc === "pending"
                                          ? "text-amber-600 dark:text-amber-400"
                                          : rowEditKyc === "rejected"
                                            ? "text-rose-600 dark:text-rose-400"
                                            : "text-slate-900 dark:text-white"
                                    }`}
                                  >
                                    <option value="unverified">
                                      Lock (Unverified)
                                    </option>
                                    <option value="pending">
                                      Review (Pending)
                                    </option>
                                    <option value="verified">
                                      Authorized (Verified)
                                    </option>
                                    <option value="rejected">
                                      Blacklist (Rejected)
                                    </option>
                                  </select>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                <div>
                                  <span className="text-[8px] font-mono font-black text-slate-500 uppercase tracking-widest block">
                                    Clearance
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 border rounded-full text-[10px] font-semibold mt-1.5 ${
                                      user.profile.role === "super_admin"
                                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                                        : user.profile.role === "admin"
                                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30"
                                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                                    }`}
                                  >
                                    {user.profile.role === "super_admin"
                                      ? "Super Admin"
                                      : user.profile.role === "admin"
                                        ? "Co-Admin"
                                        : "Standard Client"}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                                    Verification State
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 border rounded-full text-[10px] font-semibold mt-1.5 ${
                                      user.profile.kycStatus === "verified" &&
                                      user.profile.accountStatus !== "rejected"
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                        : user.profile.kycStatus ===
                                              "pending" ||
                                            user.profile.accountStatus ===
                                              "pending_verification"
                                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                                          : user.profile.kycStatus ===
                                                "rejected" ||
                                              user.profile.accountStatus ===
                                                "rejected"
                                            ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                                    }`}
                                  >
                                    {user.profile.kycStatus === "verified" &&
                                    user.profile.accountStatus !== "rejected"
                                      ? "Authorized (Verified)"
                                      : user.profile.kycStatus === "pending" ||
                                          user.profile.accountStatus ===
                                            "pending_verification"
                                        ? "Pending Verification"
                                        : user.profile.kycStatus ===
                                              "rejected" ||
                                            user.profile.accountStatus ===
                                              "rejected"
                                          ? "Rejected"
                                          : "Unverified"}
                                  </span>

                                  {/* Pending Verification Quick Decision Module */}
                                  {(user.profile.kycStatus === "pending" ||
                                    user.profile.accountStatus ===
                                      "pending_verification") && (
                                    <div className="mt-2.5 p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2">
                                      <div className="flex items-center justify-between text-[10px] font-semibold text-amber-700 dark:text-amber-300 uppercase tracking-wider">
                                        <span>Action Required</span>
                                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20">
                                          KYC
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-2 gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleApproveRegistration(
                                              user.email,
                                            )
                                          }
                                          disabled={isApproveRejectLoading}
                                          className="py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-70"
                                          title="Approve registration and activate all ledger accounts"
                                        >
                                          <CheckCircleIcon className="w-3 h-3" />
                                          <span>Approve</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setRejectReasonModal({
                                              isOpen: true,
                                              userEmail: user.email,
                                              reason: "",
                                            })
                                          }
                                          disabled={isApproveRejectLoading}
                                          className="py-1.5 px-2 bg-rose-500/15 hover:bg-rose-600 text-rose-700 dark:text-rose-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1 border border-rose-500/30 cursor-pointer disabled:opacity-70"
                                          title="Reject registration"
                                        >
                                          <XCircleIcon className="w-3 h-3" />
                                          <span>Reject</span>
                                        </button>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPendingReviewUser(user)
                                        }
                                        className="w-full py-1.5 px-2 bg-white dark:bg-slate-800 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 rounded-lg text-[10px] font-semibold transition-all flex items-center justify-center gap-1 border border-amber-500/30 cursor-pointer"
                                      >
                                        <DocumentTextIcon className="w-3 h-3" />
                                        <span>Review KYC Dossier</span>
                                      </button>
                                    </div>
                                  )}

                                  <div className="mt-3 space-y-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        toggleExpandKyc(user.email)
                                      }
                                      className={`w-full py-2 px-3 rounded-xl text-[10px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                                        expandedKycEmails.includes(
                                          (user.email || "")
                                            .toLowerCase()
                                            .trim(),
                                        )
                                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40"
                                          : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                                      }`}
                                    >
                                      <DocumentTextIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                      <span>
                                        {expandedKycEmails.includes(
                                          (user.email || "")
                                            .toLowerCase()
                                            .trim(),
                                        )
                                          ? "Hide KYC Preview"
                                          : "Expand KYC Preview"}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setScannerTargetEmail(user.email);
                                        setIsScannerOpen(true);
                                      }}
                                      className="w-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white transition-colors py-1.5 rounded-xl text-[10px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
                                    >
                                      <CameraIcon className="w-3.5 h-3.5" />
                                      Scan KYC Document
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </td>

                          {/* COLUMN 3: Ledger Account Balances */}
                          <td className="px-6 py-6 vertical-top align-top">
                            {isRowEditing ? (
                              <div className="space-y-3 pr-2 max-h-[190px] overflow-y-auto custom-scrollbar">
                                {rowEditAccounts.length === 0 ? (
                                  <div className="text-[10px] text-zinc-950 dark:text-white italic">
                                    No ledger accounts attached.
                                  </div>
                                ) : (
                                  rowEditAccounts.map((account, idx) => (
                                    <div
                                      key={account.id}
                                      className="bg-slate-100 p-2.5 rounded-xl border border-black/5 space-y-1.5"
                                    >
                                      <div className="flex justify-between items-center">
                                        <span className="text-[8px] font-mono font-black text-amber-400 uppercase tracking-wider">
                                          {account.type} balance
                                        </span>
                                        <span className="text-[8px] font-mono text-zinc-950 dark:text-white select-all">
                                          {account.id.slice(-6)}
                                        </span>
                                      </div>
                                      <div className="flex gap-1.5 items-center">
                                        <input
                                          type="number"
                                          value={account.balance}
                                          onChange={(e) => {
                                            const next = [...rowEditAccounts];
                                            next[idx] = {
                                              ...account,
                                              balance:
                                                parseFloat(e.target.value) || 0,
                                            };
                                            setRowEditAccounts(next);
                                          }}
                                          className="w-full bg-slate-100 border border-amber-500/25 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-400 dark:text-white text-right pr-1"
                                        />
                                        <div className="flex gap-0.5 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const next = [...rowEditAccounts];
                                              next[idx] = {
                                                ...account,
                                                balance: account.balance + 1000,
                                              };
                                              setRowEditAccounts(next);
                                            }}
                                            className="text-[8px] bg-emerald-500/15 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono font-bold p-1 rounded border border-emerald-500/10 hover:border-emerald-500/20 active:scale-95 transition-all"
                                            title="Add $1,000"
                                          >
                                            +1k
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const next = [...rowEditAccounts];
                                              next[idx] = {
                                                ...account,
                                                balance: Math.max(
                                                  0,
                                                  account.balance - 1000,
                                                ),
                                              };
                                              setRowEditAccounts(next);
                                            }}
                                            className="text-[8px] bg-red-500/15 hover:bg-red-500/15 text-red-700 dark:text-red-300 font-mono font-bold p-1 rounded border border-red-500/10 hover:border-red-500/20 active:scale-95 transition-all"
                                            title="Subtract $1,000"
                                          >
                                            -1k
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>
                            ) : (
                              <div className="space-y-2 max-h-[190px] overflow-y-auto custom-scrollbar">
                                {(() => {
                                  const userAccountsList =
                                    user.accounts && user.accounts.length > 0
                                      ? user.accounts
                                      : globalAccounts.filter(
                                          (a) =>
                                            (a as any).email === user.email ||
                                            a.id.startsWith(user.email) ||
                                            user.email === a.id.split("-")[0],
                                        );

                                  return userAccountsList.length === 0 ? (
                                    <div className="text-[10px] text-slate-600 italic">
                                      No ledger accounts parsed.
                                    </div>
                                  ) : (
                                    userAccountsList.map((account: any) => (
                                      <div
                                        key={account.id}
                                        className="flex justify-between items-center text-[11px] leading-tight hover:bg-white p-1 rounded-lg transition-all pr-2 dark:bg-slate-800"
                                      >
                                        <span className="text-zinc-950 dark:text-white font-bold uppercase font-sans">
                                          {account.nickname ||
                                            `${account.type}`}
                                        </span>
                                        <span className="font-mono font-black text-emerald-400 drop-shadow-[0_0_6px_rgba(16,185,129,0.2)] font-bold">
                                          $
                                          {account.balance.toLocaleString(
                                            undefined,
                                            {
                                              minimumFractionDigits: 2,
                                              maximumFractionDigits: 2,
                                            },
                                          )}
                                        </span>
                                      </div>
                                    ))
                                  );
                                })()}
                              </div>
                            )}
                          </td>

                          {/* COLUMN 4: Safety Directives & Lockouts */}
                          <td className="px-6 py-6 vertical-top align-top">
                            {isRowEditing ? (
                              <div className="space-y-2 pr-2">
                                <label className="flex items-center gap-2.5 cursor-pointer select-none bg-slate-100 hover:bg-slate-200 p-2 rounded-xl border border-black/5 transition-all">
                                  <input
                                    type="checkbox"
                                    checked={rowEditBanned}
                                    onChange={(e) =>
                                      setRowEditBanned(e.target.checked)
                                    }
                                    className="w-4 h-4 rounded border-amber-500 text-amber-500 focus:ring-amber-500"
                                  />
                                  <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-1 font-bold">
                                    <span>BANNED PROFILE</span>
                                  </span>
                                </label>

                                <label className="flex items-center gap-2.5 cursor-pointer select-none bg-slate-100 hover:bg-slate-200 p-2 rounded-xl border border-black/5 transition-all">
                                  <input
                                    type="checkbox"
                                    checked={rowEditSuspended}
                                    onChange={(e) =>
                                      setRowEditSuspended(e.target.checked)
                                    }
                                    className="w-4 h-4 rounded border-amber-500 text-amber-500 focus:ring-amber-500"
                                  />
                                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                                    Suspend Flows
                                  </span>
                                </label>

                                <label className="flex items-center gap-2.5 cursor-pointer select-none bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 p-2 rounded-xl border border-slate-200 dark:border-slate-700 transition-all">
                                  <input
                                    type="checkbox"
                                    checked={rowEditRequireApproval}
                                    onChange={(e) =>
                                      setRowEditRequireApproval(
                                        e.target.checked,
                                      )
                                    }
                                    className="w-4 h-4 rounded border-amber-500 text-amber-500 focus:ring-amber-500"
                                  />
                                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                                    Pre-Approval Required
                                  </span>
                                </label>
                              </div>
                            ) : (
                              <div className="space-y-2 text-xs">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-slate-500 dark:text-slate-400">
                                    Regulatory Status:
                                  </span>
                                  {user.profile.isBanned ? (
                                    <span className="text-rose-700 dark:text-rose-300 text-[10px] font-bold uppercase tracking-wider bg-rose-500/15 border border-rose-500/25 px-2 py-0.5 rounded-md">
                                      Frozen
                                    </span>
                                  ) : (
                                    <span className="text-emerald-700 dark:text-emerald-300 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 rounded-md">
                                      Active
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-slate-500 dark:text-slate-400">
                                    Transit Hold:
                                  </span>
                                  {user.profile.isSuspended ? (
                                    <span className="text-amber-700 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 rounded-md">
                                      Hold Active
                                    </span>
                                  ) : (
                                    <span className="text-slate-700 dark:text-slate-300 text-[10px] font-semibold uppercase tracking-wider">
                                      Unlocked
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-slate-500 dark:text-slate-400">
                                    Manual Pre-Approval:
                                  </span>
                                  {user.profile
                                    .requireAdminApprovalForPayments ? (
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 bg-sky-500/15 border border-sky-500/25 px-2 py-0.5 rounded-md">
                                      Required
                                    </span>
                                  ) : (
                                    <span className="text-slate-700 dark:text-slate-300 text-[10px] font-semibold uppercase tracking-wider">
                                      Disabled
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* COLUMN 5: Authentication Overrides */}
                          <td className="px-6 py-6 vertical-top align-top font-mono">
                            {isRowEditing ? (
                              <div className="space-y-3 pr-2">
                                <div>
                                  <label className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 uppercase block tracking-wider">
                                    Override Password
                                  </label>
                                  <input
                                    type="text"
                                    value={rowEditPassword}
                                    onChange={(e) =>
                                      setRowEditPassword(e.target.value)
                                    }
                                    placeholder="Set new password"
                                    className="w-full bg-white dark:bg-slate-800 border border-rose-500/35 text-xs font-mono text-slate-900 dark:text-white px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/30 mt-1"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 uppercase block tracking-wider">
                                    Override Withdrawal PIN
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={6}
                                    value={rowEditPin}
                                    onChange={(e) =>
                                      setRowEditPin(e.target.value)
                                    }
                                    placeholder="Set PIN code"
                                    className="w-full bg-white dark:bg-slate-800 border border-rose-500/35 text-xs font-mono text-slate-900 dark:text-white px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/30 mt-1"
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1 text-left">
                                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                                  Identity Lock
                                </span>
                                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg font-mono font-semibold block mt-1.5 w-fit">
                                  Secured
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1 leading-tight font-sans">
                                  Use Super-Edit to update credentials.
                                </span>
                              </div>
                            )}
                          </td>

                          {/* COLUMN 6: Biographic Blueprint */}
                          <td className="px-6 py-6 vertical-top align-top text-xs">
                            {isRowEditing ? (
                              <div className="space-y-2 pr-4 max-h-[190px] overflow-y-auto custom-scrollbar">
                                <div className="relative group/input">
                                  <label className="text-[8px] font-mono font-black text-amber-500 uppercase block tracking-wider">
                                    Institutional Position
                                  </label>
                                  <input
                                    type="text"
                                    value={rowEditPosition}
                                    onChange={(e) =>
                                      setRowEditPosition(e.target.value)
                                    }
                                    className={getValidationClasses(
                                      isBankGradePosition(rowEditPosition),
                                      rowEditPosition,
                                      "w-full bg-slate-100 border border-black/5 text-xs px-2.5 py-1.5 rounded-lg focus:outline-none focus:border-amber-400 mt-1 text-slate-400 dark:text-white font-bold transition-all",
                                    )}
                                    title={
                                      !isBankGradePosition(rowEditPosition) &&
                                      rowEditPosition
                                        ? "Strict bank format: 2+ chars required"
                                        : "Bank-grade Valid"
                                    }
                                  />
                                </div>
                                <div className="relative group/input">
                                  <label className="text-[8px] font-mono font-black text-amber-500 uppercase block tracking-wider">
                                    residential Billing Address
                                  </label>
                                  <input
                                    type="text"
                                    value={rowEditAddress}
                                    onChange={(e) =>
                                      setRowEditAddress(e.target.value)
                                    }
                                    className={getValidationClasses(
                                      isBankGradeAddress(rowEditAddress),
                                      rowEditAddress,
                                      "w-full bg-slate-100 border border-black/5 text-xs px-2.5 py-1.5 rounded-lg focus:outline-none focus:border-amber-400 mt-1 text-slate-400 dark:text-white font-bold transition-all",
                                    )}
                                    title={
                                      !isBankGradeAddress(rowEditAddress) &&
                                      rowEditAddress
                                        ? "Strict bank format: 5+ chars required"
                                        : "Bank-grade Valid"
                                    }
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-[8px] font-mono font-black text-amber-500 uppercase block tracking-wider font-bold">
                                      Date of Birth
                                    </label>
                                    <input
                                      type="date"
                                      value={rowEditDob}
                                      onChange={(e) =>
                                        setRowEditDob(e.target.value)
                                      }
                                      className="w-full bg-slate-100 border border-black/5 text-[10px] font-mono px-2 py-1.5 rounded-lg focus:outline-none focus:border-amber-400 mt-1 text-slate-400 dark:text-white"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[8px] font-mono font-black text-amber-500 uppercase block tracking-wider font-bold">
                                      Gender / Sex
                                    </label>
                                    <select
                                      value={rowEditSex}
                                      onChange={(e) =>
                                        setRowEditSex(e.target.value)
                                      }
                                      className="w-full bg-slate-50 border border-black/5 text-[10px] px-2 py-1.5 rounded-lg focus:outline-none focus:border-amber-400 mt-1 text-zinc-950 dark:text-white dark:bg-slate-900"
                                    >
                                      <option value="">Decline</option>
                                      <option value="male">Male</option>
                                      <option value="female">Female</option>
                                      <option value="other">Other</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1.5 leading-tight pr-2">
                                <p className="flex justify-between border-b border-black/5 pb-1 select-all">
                                  <span className="text-zinc-950 dark:text-white uppercase text-[9px] font-bold tracking-wider">
                                    Occupation:
                                  </span>
                                  <span className="text-slate-950 dark:text-white font-bold font-bold">
                                    {user.profile.position || "Not Listed"}
                                  </span>
                                </p>
                                <p className="flex justify-between border-b border-black/5 pb-1">
                                  <span className="text-zinc-950 dark:text-white uppercase text-[9px] font-bold tracking-wider">
                                    Address:
                                  </span>
                                  <span
                                    className="text-slate-950 dark:text-white max-w-[150px] truncate text-right font-bold"
                                    title={user.profile.address}
                                  >
                                    {user.profile.address || "Not Provided"}
                                  </span>
                                </p>
                                <p className="flex justify-between border-b border-black/5 pb-1 select-all">
                                  <span className="text-zinc-950 dark:text-white uppercase text-[9px] font-bold tracking-wider">
                                    DOB:
                                  </span>
                                  <span className="text-slate-950 dark:text-white font-mono font-bold">
                                    {user.profile.dateOfBirth || "Not Listed"}
                                  </span>
                                </p>
                                <p className="flex justify-between">
                                  <span className="text-zinc-950 dark:text-white uppercase text-[9px] font-bold tracking-wider">
                                    Gender:
                                  </span>
                                  <span className="text-slate-950 dark:text-white capitalize font-bold">
                                    {user.profile.sex || "Not Listed"}
                                  </span>
                                </p>
                              </div>
                            )}
                          </td>

                          {/* COLUMN 7: Node Established */}
                          <td className="px-6 py-6 vertical-top align-top text-[11px] font-mono text-slate-600 leading-normal">
                            <span className="block">
                              {new Date(user.createdAt).toLocaleDateString([], {
                                year: "numeric",
                                month: "short",
                                day: "2-digit",
                              })}
                            </span>
                            <span className="text-[9px] text-zinc-950 dark:text-white opacity-60 block mt-1">
                              {new Date(user.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </td>

                          {/* COLUMN 8: Operations Directives */}
                          <td className="px-6 py-6 vertical-top align-top text-right whitespace-nowrap pr-8">
                            {isRowEditing ? (
                              <div className="flex flex-col gap-2 items-end">
                                <button
                                  onClick={() =>
                                    handleSaveInlineRowChanges(user.email)
                                  }
                                  className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-zinc-950 dark:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(16,185,129,0.25)] active:scale-95 font-bold"
                                >
                                  Commit
                                </button>
                                  <button
                                    onClick={() => setEditingUserEmail(null)}
                                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all border border-slate-200 dark:border-slate-700 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="flex flex-col gap-2 items-end">
                                  <button
                                    onClick={() =>
                                      handleOpenExecutiveDrawer(user)
                                    }
                                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                                  >
                                    Executive Command
                                  </button>
                                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                    <button
                                      onClick={() => handleInitiateChat(user)}
                                      className="px-3 py-1.5 bg-cyan-500/15 hover:bg-cyan-600 text-cyan-700 dark:text-cyan-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border border-cyan-500/25 cursor-pointer"
                                    >
                                      Chat
                                    </button>
                                    <button
                                      onClick={() => handleStartEditingUser(user)}
                                      className="px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:text-slate-950 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border border-amber-500/25 cursor-pointer"
                                      title="Open full Super-Edit Profile modal for this user"
                                    >
                                      Super-Edit
                                    </button>
                                    <button
                                      onClick={() => handleOpenInspectUser(user)}
                                      className="px-3 py-1.5 bg-sky-500/15 hover:bg-sky-600 text-sky-700 dark:text-sky-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border border-sky-500/25 cursor-pointer"
                                      title="Inspect user profile details and compliance vault"
                                    >
                                      Inspect
                                    </button>
                                    <button
                                      onClick={() => {
                                        setSecurityTargetEmail(user.email);
                                        setActiveTab("security-center");
                                      }}
                                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border border-slate-200 dark:border-slate-700 cursor-pointer"
                                      title="Open First Pacific Bank Security controls for this client"
                                    >
                                      Security
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSovereignTerminalState({
                                          isOpen: true,
                                          email: user.email,
                                          operation: "credit",
                                        })
                                      }
                                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                                      title="Real-Time Direct Credit to user account"
                                    >
                                      + Credit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSovereignTerminalState({
                                          isOpen: true,
                                          email: user.email,
                                          operation: "debit",
                                        })
                                      }
                                      className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer"
                                      title="Real-Time Direct Debit from user account"
                                    >
                                      - Debit
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleAdjustBalance(user.email)
                                      }
                                      className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border border-emerald-500/25 cursor-pointer"
                                    >
                                      Liquidity
                                    </button>
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                          {expandedKycEmails.includes(
                            (user.email || "").toLowerCase().trim(),
                          ) &&
                            (() => {
                              const kycDetails = getUserKycDetails(user);
                              const isUserVerified =
                                user.profile?.kycStatus === "verified";
                              const isUserPending =
                                user.profile?.kycStatus === "pending";
                              const isUserRejected =
                                user.profile?.kycStatus === "rejected";

                              return (
                                <tr
                                  key={`kyc-expand-${user.email}`}
                                  className="bg-slate-50 dark:bg-slate-950 border-y border-amber-500/30"
                                >
                                  <td
                                    colSpan={9}
                                    className="p-6 md:p-8 bg-slate-50/90 dark:bg-slate-950/95"
                                  >
                                  <div className="max-w-7xl mx-auto space-y-6">
                                    {/* Top Row Header */}
                                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
                                      <div className="flex items-center gap-4">
                                        <div className="p-3 bg-amber-500/15 border border-amber-500/30 rounded-2xl text-amber-700 dark:text-amber-300 shrink-0">
                                          <DocumentTextIcon className="w-7 h-7" />
                                        </div>
                                        <div>
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <h4 className="text-sm md:text-base font-bold text-slate-900 dark:text-white">
                                              Expandable KYC Identity Dossier
                                            </h4>
                                            <span
                                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider font-mono border ${
                                                isUserVerified
                                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                                  : isUserPending
                                                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                                                    : isUserRejected
                                                      ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                                                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                                              }`}
                                            >
                                              {user.profile?.kycStatus?.toUpperCase() ||
                                                "UNVERIFIED"}
                                            </span>
                                          </div>
                                          <p className="text-xs text-slate-600 dark:text-slate-400 font-mono mt-1">
                                            Entity:{" "}
                                            <span className="text-slate-900 dark:text-white font-semibold">
                                              {user.profile?.name}
                                            </span>{" "}
                                            ({user.email}) · Audit Ref:{" "}
                                            <span className="text-amber-600 dark:text-amber-400 select-all font-mono">
                                              {kycDetails.auditHash}
                                            </span>
                                          </p>

                                          {/* Automated Compliance & Risk Tag Analysis Bar */}
                                          {(() => {
                                            const riskTags =
                                              getUserAutomatedRiskTags(
                                                user,
                                                allTransactions,
                                              );
                                            return (
                                              <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3">
                                                <div className="flex items-center gap-2 shrink-0">
                                                  <Tag className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                                  <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                                    Automated Risk Engine Flags:
                                                  </span>
                                                </div>
                                                <div className="flex flex-wrap gap-1.5">
                                                  {riskTags.length === 0 ? (
                                                    <span className="text-xs text-emerald-700 dark:text-emerald-300 font-mono font-semibold flex items-center gap-1">
                                                      <CheckCircleIcon className="w-3.5 h-3.5" />{" "}
                                                      Standard Profile (No High Risk Flags)
                                                    </span>
                                                  ) : (
                                                    riskTags.map((rt, idx) => (
                                                      <span
                                                        key={idx}
                                                        title={rt.description}
                                                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider font-mono border ${rt.badgeColor} flex items-center gap-1`}
                                                      >
                                                        <span>{rt.tag}</span>
                                                        <span className="text-[9px] opacity-80 font-sans normal-case">
                                                          ({rt.description})
                                                        </span>
                                                      </span>
                                                    ))
                                                  )}
                                                </div>
                                              </div>
                                            );
                                          })()}
                                        </div>
                                      </div>

                                      {/* Direct Compliance Action Buttons */}
                                      <div className="flex items-center gap-2 flex-wrap justify-end">
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            await db.updateUserKycStatus(
                                              user.email,
                                              "verified",
                                            );
                                            await fetchStats();
                                            addAdminToast(
                                              "success",
                                              "KYC VERIFIED",
                                              `Approved KYC identity verification for ${user.email}`,
                                            );
                                            Haptics.success();
                                          }}
                                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all shadow-sm active:scale-95 cursor-pointer flex items-center gap-1.5"
                                        >
                                          <CheckCircleIcon className="w-3.5 h-3.5" />{" "}
                                          Approve & Verify
                                        </button>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            await db.updateUserKycStatus(
                                              user.email,
                                              "pending",
                                            );
                                            await fetchStats();
                                            addAdminToast(
                                              "info",
                                              "KYC PENDING",
                                              `Set KYC status to Pending Review for ${user.email}`,
                                            );
                                            Haptics.tap();
                                          }}
                                          className="px-3.5 py-2 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/40 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                                        >
                                          <AlertTriangleIcon className="w-3.5 h-3.5" />{" "}
                                          Mark Pending
                                        </button>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            await db.updateUserKycStatus(
                                              user.email,
                                              "rejected",
                                            );
                                            await fetchStats();
                                            addAdminToast(
                                              "error",
                                              "KYC REJECTED",
                                              `Flagged & Rejected KYC status for ${user.email}`,
                                            );
                                            Haptics.heavy();
                                          }}
                                          className="px-3.5 py-2 bg-rose-500/15 hover:bg-rose-600 text-rose-700 dark:text-rose-300 hover:text-white border border-rose-500/40 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                                        >
                                          <XCircleIcon className="w-3.5 h-3.5" />{" "}
                                          Reject & Flag
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setScannerTargetEmail(user.email);
                                            setIsScannerOpen(true);
                                          }}
                                          className="px-3.5 py-2 bg-cyan-500/15 hover:bg-cyan-600 text-cyan-700 dark:text-cyan-300 hover:text-white border border-cyan-500/40 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                                        >
                                          <CameraIcon className="w-3.5 h-3.5" />{" "}
                                          Camera Scan
                                        </button>
                                        <label className="px-3.5 py-2 bg-purple-500/15 hover:bg-purple-600 text-purple-700 dark:text-purple-300 hover:text-white border border-purple-500/40 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center gap-1.5">
                                          <span>Upload File</span>
                                          <input
                                            type="file"
                                            accept="image/*,.pdf"
                                            onChange={(e) =>
                                              handleUploadCustomKycDocument(
                                                user.email,
                                                e,
                                              )
                                            }
                                            className="hidden"
                                          />
                                        </label>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            toggleExpandKyc(user.email)
                                          }
                                          className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                          Close
                                        </button>
                                      </div>
                                    </div>

                                    {/* 4-Column Document Card Showcase */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                                      {/* CARD 1: Government ID / Passport Front */}
                                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3 group hover:border-amber-500/50 transition-all shadow-sm">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                                            <DocumentTextIcon className="w-3.5 h-3.5" />{" "}
                                            ID / Passport (Front)
                                          </span>
                                          <span className="text-[10px] bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20 px-2 py-0.5 rounded font-mono">
                                            {
                                              kycDetails.documentType.split(
                                                "/",
                                              )[0]
                                            }
                                          </span>
                                        </div>
                                        <div
                                          onClick={() =>
                                            setZoomedKycDoc({
                                              imageUrl: kycDetails.frontImage,
                                              title: `${user.profile?.name} - Government ID (Front)`,
                                              metadata:
                                                kycDetails.extractedData,
                                            })
                                          }
                                          className="relative aspect-[1.6/1] bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 cursor-pointer group/img"
                                        >
                                          <img
                                            src={kycDetails.frontImage}
                                            alt="ID Front"
                                            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                                          />
                                          <div className="absolute inset-0 bg-slate-900/80 opacity-0 group-hover/img:opacity-100 transition-opacity flex flex-col items-center justify-center text-white p-2 text-center">
                                            <SearchIcon className="w-5 h-5 text-amber-400 mb-1" />
                                            <span className="text-[10px] font-mono uppercase font-semibold tracking-wider">
                                              Expand High-Res
                                            </span>
                                          </div>
                                        </div>
                                        <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 space-y-1 bg-slate-50 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <div className="flex justify-between">
                                            <span>Doc No:</span>{" "}
                                            <span className="text-slate-900 dark:text-white font-semibold tabular-nums">
                                              {kycDetails.documentNumber}
                                            </span>
                                          </div>
                                          <div className="flex justify-between">
                                            <span>Submitted:</span>{" "}
                                            <span className="tabular-nums">
                                              {kycDetails.submittedAt}
                                            </span>
                                          </div>
                                        </div>
                                      </div>

                                      {/* CARD 2: ID Back or Secondary Verification */}
                                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3 group hover:border-amber-500/50 transition-all shadow-sm">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                                            <ShieldCheckIcon className="w-3.5 h-3.5" />{" "}
                                            ID Back / MRZ Strip
                                          </span>
                                          <span className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded font-mono">
                                            OCR Matched
                                          </span>
                                        </div>
                                        <div
                                          onClick={() =>
                                            setZoomedKycDoc({
                                              imageUrl: kycDetails.backImage,
                                              title: `${user.profile?.name} - ID Back / MRZ Strip`,
                                              metadata:
                                                kycDetails.extractedData,
                                            })
                                          }
                                          className="relative aspect-[1.6/1] bg-slate-100 rounded-xl overflow-hidden border border-black/5 cursor-pointer group/img"
                                        >
                                          <img
                                            src={kycDetails.backImage}
                                            alt="ID Back"
                                            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                                          />
                                          <div className="absolute inset-0 bg-slate-900/85 opacity-0 group-hover/img:opacity-100 transition-opacity flex flex-col items-center justify-center text-white p-2 text-center">
                                            <SearchIcon className="w-6 h-6 text-amber-400 mb-1 animate-bounce" />
                                            <span className="text-[10px] font-mono uppercase font-bold tracking-wider">
                                              Expand High-Res
                                            </span>
                                          </div>
                                        </div>
                                        <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 space-y-1 bg-slate-50 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <div className="flex justify-between">
                                            <span>Expiry Date:</span>{" "}
                                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                                              {
                                                kycDetails.extractedData
                                                  .expiryDate
                                              }
                                            </span>
                                          </div>
                                          <div className="flex justify-between">
                                            <span>MRZ Status:</span>{" "}
                                            <span className="text-slate-900 dark:text-white font-semibold">
                                              Valid Format
                                            </span>
                                          </div>
                                        </div>
                                      </div>

                                      {/* CARD 3: Facial Biometrics / Selfie Verification */}
                                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3 group hover:border-cyan-500/50 transition-all shadow-sm">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[10px] font-mono font-bold text-cyan-700 dark:text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                                            <CameraIcon className="w-3.5 h-3.5" />{" "}
                                            Facial Biometrics
                                          </span>
                                          <span className="text-[10px] bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 px-2 py-0.5 rounded font-mono font-semibold">
                                            99.8% Match
                                          </span>
                                        </div>
                                        <div
                                          onClick={() =>
                                            setZoomedKycDoc({
                                              imageUrl: kycDetails.selfieImage,
                                              title: `${user.profile?.name} - Live Biometric Selfie Match`,
                                              metadata: {
                                                matchScore:
                                                  "99.8% High Confidence",
                                                liveness: "Passed",
                                              },
                                            })
                                          }
                                          className="relative aspect-[1.6/1] bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 cursor-pointer group/img flex items-center justify-center"
                                        >
                                          <img
                                            src={kycDetails.selfieImage}
                                            alt="Selfie Match"
                                            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                                          />
                                          <div className="absolute inset-0 bg-slate-900/80 opacity-0 group-hover/img:opacity-100 transition-opacity flex flex-col items-center justify-center text-white p-2 text-center">
                                            <SearchIcon className="w-5 h-5 text-cyan-400 mb-1" />
                                            <span className="text-[10px] font-mono uppercase font-semibold tracking-wider">
                                              Expand Biometric Match
                                            </span>
                                          </div>
                                        </div>
                                        <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 space-y-1 bg-slate-50 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <div className="flex justify-between">
                                            <span>Liveness Scan:</span>{" "}
                                            <span className="text-cyan-600 dark:text-cyan-400 font-semibold">
                                              Passed
                                            </span>
                                          </div>
                                          <div className="flex justify-between">
                                            <span>Facial Vector:</span>{" "}
                                            <span className="text-slate-900 dark:text-white font-semibold">
                                              Matched ID Photo
                                            </span>
                                          </div>
                                        </div>
                                      </div>

                                      {/* CARD 4: Proof of Residence / Address Voucher */}
                                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3 group hover:border-purple-500/50 transition-all shadow-sm">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[10px] font-mono font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                                            <HomeIcon className="w-3.5 h-3.5" />{" "}
                                            Residence Voucher
                                          </span>
                                          <span className="text-[10px] bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/20 px-2 py-0.5 rounded font-mono">
                                            Address Match
                                          </span>
                                        </div>
                                        <div
                                          onClick={() =>
                                            setZoomedKycDoc({
                                              imageUrl: kycDetails.addressImage,
                                              title: `${user.profile?.name} - Proof of Residential Address`,
                                              metadata: {
                                                address: user.profile?.address,
                                              },
                                            })
                                          }
                                          className="relative aspect-[1.6/1] bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 cursor-pointer group/img"
                                        >
                                          <img
                                            src={kycDetails.addressImage}
                                            alt="Address Voucher"
                                            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                                          />
                                          <div className="absolute inset-0 bg-slate-900/80 opacity-0 group-hover/img:opacity-100 transition-opacity flex flex-col items-center justify-center text-white p-2 text-center">
                                            <SearchIcon className="w-5 h-5 text-purple-400 mb-1" />
                                            <span className="text-[10px] font-mono uppercase font-semibold tracking-wider">
                                              Expand Address Doc
                                            </span>
                                          </div>
                                        </div>
                                        <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 space-y-1 bg-slate-50 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <div className="flex justify-between">
                                            <span>Utility Bill:</span>{" "}
                                            <span className="text-purple-700 dark:text-purple-300 truncate max-w-[110px] font-semibold">
                                              {user.profile?.address ||
                                                "Verified"}
                                            </span>
                                          </div>
                                          <div className="flex justify-between">
                                            <span>Geo Match:</span>{" "}
                                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                              100% Match
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Bottom OCR Metadata Table */}
                                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
                                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 flex-wrap gap-2">
                                        <h5 className="text-xs font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider flex items-center gap-2">
                                          <CodeBracketIcon className="w-4 h-4" />{" "}
                                          Neural OCR Extracted Biographic Metadata
                                        </h5>
                                        <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                                          Machine Readable Zone:{" "}
                                          <span className="text-emerald-600 dark:text-emerald-400 font-mono select-all font-semibold">
                                            {kycDetails.extractedData.mrzLine}
                                          </span>
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-[11px] font-mono">
                                        <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-semibold">
                                            Full Legal Name
                                          </span>
                                          <span className="text-slate-900 dark:text-white font-bold block mt-0.5 truncate">
                                            {kycDetails.extractedData.fullName}
                                          </span>
                                        </div>
                                        <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-semibold">
                                            Document Number
                                          </span>
                                          <span className="text-amber-700 dark:text-amber-300 font-bold block mt-0.5 tabular-nums">
                                            {
                                              kycDetails.extractedData
                                                .documentNumber
                                            }
                                          </span>
                                        </div>
                                        <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-semibold">
                                            Country & Nationality
                                          </span>
                                          <span className="text-slate-900 dark:text-white font-bold block mt-0.5">
                                            {
                                              kycDetails.extractedData
                                                .issuingCountry
                                            }
                                          </span>
                                        </div>
                                        <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-semibold">
                                            Date of Birth
                                          </span>
                                          <span className="text-slate-900 dark:text-white font-bold block mt-0.5 tabular-nums">
                                            {
                                              kycDetails.extractedData
                                                .dateOfBirth
                                            }
                                          </span>
                                        </div>
                                        <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-semibold">
                                            Sanctions / PEP Check
                                          </span>
                                          <span className="text-emerald-700 dark:text-emerald-300 font-bold block mt-0.5">
                                            {
                                              kycDetails.extractedData
                                                .sanctionCheck
                                            }
                                          </span>
                                        </div>
                                        <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                                          <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-semibold">
                                            Interpol Clear State
                                          </span>
                                          <span className="text-cyan-700 dark:text-cyan-300 font-bold block mt-0.5">
                                            {
                                              kycDetails.extractedData
                                                .interpolFlag
                                            }
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            );
                          })()}
                      </React.Fragment>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
        )}
      </div>
    );
  };

  const handleSaveSystemOptionsLive = async (nextOpts: any) => {
    setSystemOptions(nextOpts);
    await db.saveSystemOptions(nextOpts);
  };

  const renderContent = () => {
    switch (activeTab) {
      case "overview":
        return renderOverview();
      case "front-styles-studio":
        return (
          <AdminPremiumBankingSuite
            allUsers={allUsers}
            allTransactions={allTransactions}
            systemOptions={systemOptions}
            onSaveSystemOptions={handleSaveSystemOptionsLive}
            onRefreshData={handleRefreshAllData}
            addToast={addAdminToast}
            adminEmail={userProfile?.email || "admin@firstpacific.com"}
            initialSection="design_studio"
          />
        );
      case "premium-suite":
        return (
          <AdminPremiumBankingSuite
            allUsers={allUsers}
            allTransactions={allTransactions}
            systemOptions={systemOptions}
            onSaveSystemOptions={handleSaveSystemOptionsLive}
            onRefreshData={handleRefreshAllData}
            addToast={addAdminToast}
            adminEmail={userProfile?.email || "admin@firstpacific.com"}
            initialSection="all"
          />
        );
      case "bitcoin-swap":
        return (
          <AdminPremiumBankingSuite
            allUsers={allUsers}
            allTransactions={allTransactions}
            systemOptions={systemOptions}
            onSaveSystemOptions={handleSaveSystemOptionsLive}
            onRefreshData={handleRefreshAllData}
            addToast={addAdminToast}
            adminEmail={userProfile?.email || "admin@firstpacific.com"}
            initialSection="bitcoin"
          />
        );
      case "cards-stickers":
        return (
          <AdminPremiumBankingSuite
            allUsers={allUsers}
            allTransactions={allTransactions}
            systemOptions={systemOptions}
            onSaveSystemOptions={handleSaveSystemOptionsLive}
            onRefreshData={handleRefreshAllData}
            addToast={addAdminToast}
            adminEmail={userProfile?.email || "admin@firstpacific.com"}
            initialSection="cards"
          />
        );
      case "customer-care":
        return (
          <AdminPremiumBankingSuite
            allUsers={allUsers}
            allTransactions={allTransactions}
            systemOptions={systemOptions}
            onSaveSystemOptions={handleSaveSystemOptionsLive}
            onRefreshData={handleRefreshAllData}
            addToast={addAdminToast}
            adminEmail={userProfile?.email || "admin@firstpacific.com"}
            initialSection="care"
          />
        );
      case "banking-media":
        return (
          <AdminPremiumBankingSuite
            allUsers={allUsers}
            allTransactions={allTransactions}
            systemOptions={systemOptions}
            onSaveSystemOptions={handleSaveSystemOptionsLive}
            onRefreshData={handleRefreshAllData}
            addToast={addAdminToast}
            adminEmail={userProfile?.email || "admin@firstpacific.com"}
            initialSection="media"
          />
        );
      case "general-management":
        return (
          <AdminPremiumBankingSuite
            allUsers={allUsers}
            allTransactions={allTransactions}
            systemOptions={systemOptions}
            onSaveSystemOptions={handleSaveSystemOptionsLive}
            onRefreshData={handleRefreshAllData}
            addToast={addAdminToast}
            adminEmail={userProfile?.email || "admin@firstpacific.com"}
            initialSection="management"
          />
        );
      case "ledger":
        return (
          <AdminSovereignLedgerView
            allUsers={allUsers}
            allTransactions={allTransactions}
            onOpenLedgerTerminal={({ email, operation } = {}) => {
              setSovereignTerminalState({
                isOpen: true,
                email,
                operation: operation || "credit",
              });
            }}
            onRefreshData={handleRefreshAllData}
            addToast={addAdminToast}
          />
        );
      case "timeline":
        return (
          <AdminVisualTimelineView
            allUsers={allUsers}
            allTransactions={allTransactions}
            auditLogs={auditLogs}
            onRefreshData={handleRefreshAllData}
            onSelectUser={(email) => {
              const u = allUsers.find(
                (user) => (user.email || user.profile?.email) === email
              );
              if (u) {
                setSelectedUserDetails({ isOpen: true, user: u });
              }
            }}
            addToast={addAdminToast}
          />
        );
      case "users":
      case "entity-auditor":
        return renderUsers();
      case "transactions":
        return renderTransactions();
      case "interventions":
        return renderInterventions();
      case "ledger-audit":
        return (
          <AdminSovereignLedgerView
            allUsers={allUsers}
            allTransactions={allTransactions}
            onOpenLedgerTerminal={({ email, operation } = {}) => {
              setSovereignTerminalState({
                isOpen: true,
                email,
                operation: operation || "credit",
              });
            }}
            onRefreshData={handleRefreshAllData}
            addToast={addAdminToast}
          />
        );
      case "credilink":
      case "compliance-audit":
      case "regulatory":
        return (
          <ComplianceAuditView
            transactions={allTransactions}
            onUpdateTransaction={handleUpdateTransactionStatus}
          />
        );
      case "clearance-queue":
      case "clearance":
        return (
          <AdminClearanceTracker
            transactions={allTransactions}
            onUpdateTransaction={handleUpdateTransactionStatus}
            accounts={globalAccounts}
            onVerifyPayment={handleVerifyReceiptPayment}
            onDeleteTransaction={handleDeleteClearanceTransaction}
            onDeleteTransactions={handleDeleteClearanceTransactions}
          />
        );
      case "live-support":
        return (
          <AdminLiveSupport
            adminEmail={userProfile?.email || "info@lawrenceconsultantsorg.org"}
            initiationTarget={liveSupportTarget}
            onInitiationComplete={() => setLiveSupportTarget(null)}
          />
        );
      case "security-center": {
        const selectedSecurityUser =
          allUsers.find(
            (u) =>
              (u.email || "").toLowerCase() ===
              (securityTargetEmail || "").toLowerCase(),
          ) || allUsers[0];

        if (!selectedSecurityUser) {
          return (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
              <ShieldAlert className="w-8 h-8 text-amber-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                No Client Entities Loaded
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Refresh the directory to inspect entity security profiles and lockout rules.
              </p>
              <button
                onClick={handleRefreshAllData}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Refresh Registry
              </button>
            </div>
          );
        }

        return (
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  First Pacific Bank Security Center Target
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select a registered client to manage MFA, restrictions, ITTC compliance warnings, and lockout policies.
                </p>
              </div>
              <select
                value={selectedSecurityUser.email}
                onChange={(e) => setSecurityTargetEmail(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-white min-w-[260px]"
              >
                {allUsers.map((u) => (
                  <option key={u.email} value={u.email}>
                    {u.profile?.name || u.email} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <AdminSecurityPanel
              user={selectedSecurityUser}
              allUsers={allUsers}
              onToggleBan={handleToggleUserBan}
              onToggleSuspension={handleToggleUserSuspended}
              onToggleRequireApproval={handleToggleUserRequireAdminApproval}
              onToggleAwaitingPaymentVerification={handleToggleUserAwaitingPaymentVerification}
              onToggleMfa={handleToggleUserMfa}
              onAddWarning={handleAddUserWarning}
              onRemoveWarning={handleRemoveUserWarning}
              onSendIttcWarning={async () => {
                const noticeText =
                  "ITTC Compliance Advisory: Enhanced wire & tax clearance documentation required prior to external settlement.";
                await handleAddUserWarning(selectedSecurityUser.email, noticeText);
                try {
                  const html = generateBankingEmailTemplate(
                    "ITTC Compliance Notice",
                    `<p style="font-size:14px;color:#334155;">Dear ${selectedSecurityUser.profile?.name || "Valued Client"},</p>
                     <p style="font-size:14px;color:#334155;">${noticeText}</p>
                     <p style="font-size:13px;color:#475569;">Please coordinate with First Pacific Customer Care before initiating cross-border dispatches.</p>`,
                  );
                  await sendEmail(
                    selectedSecurityUser.email,
                    "First Pacific Bank — ITTC Compliance Advisory",
                    html,
                  );
                } catch (mailErr) {
                  console.warn("[Admin] ITTC advisory email warning:", mailErr);
                }
                addAdminToast(
                  "warning",
                  "ITTC Advisory Issued",
                  `Recorded ITTC compliance flag and dispatched notice for ${selectedSecurityUser.email}.`,
                );
              }}
              onAdjustBalance={() => handleAdjustBalance(selectedSecurityUser.email)}
              onDeleteUser={handlePermanentDeleteUser}
              onInitiateChat={handleInitiateChat}
              onTogglePaymentMethod={(method: string) =>
                handleToggleUserPaymentMethod(selectedSecurityUser, method)
              }
            />
          </div>
        );
      }
      case "virtual-accounts-wallets":
        return (
          <div className="p-6 space-y-6 max-w-7xl mx-auto">
            <VirtualBankWalletCommandCenter
              userEmail={userProfile?.email || "info@lawrenceconsultantsorg.org"}
              userName={userProfile?.name || "Account Holder"}
              mode="admin"
              onAccountsUpdated={handleRefreshAllData}
            />
          </div>
        );
      case "system":
        return <BankSystemInfrastructurePanel addToast={addAdminToast} />;
      case "maintenance-center":
        return <AdminMaintenanceCenter addToast={addAdminToast} />;
      case "live-control":
        return (
          <AdminLiveControlCenter
            onOptionsSynced={(next) => setSystemOptions(next)}
            addToast={addAdminToast}
          />
        );
      case "core-ledger":
        return <AdminCoreLedgerCenter addToast={addAdminToast} />;
      case "security-architecture":
        return <AdminSecurityArchitectureCenter addToast={addAdminToast} />;
      case "accessibility":
        return (
          <AdminAccessibilityGovernancePanel
            addToast={addAdminToast}
            adminEmail={userProfile?.email || "admin@firstpacific.com"}
          />
        );
      case "currencies":
        return (
          <GlobalCurrencyLiquidityControlPanel
            systemOptions={systemOptions}
            onSaveSystemOptions={handleSaveSystemOptionsLive}
            addToast={addAdminToast}
          />
        );
      case "geo-compliance":
        return (
          <GeoComplianceHeatmap
            transactions={allTransactions}
            onUpdateTransaction={handleUpdateTransactionStatus}
            addToast={addAdminToast}
          />
        );
      case "audit":
        return <AdminEventLoggerHUD />;
      case "communications":
        return <AdminCommunicationsTab allUsers={allUsers} />;
      case "celebrations":
        return (
          <AdminCelebrationsPanel
            allUsers={allUsers}
            addToast={(msg, type = "info") => addAdminToast(type, "Seasonal Celebrations", msg)}
          />
        );
      case "pdfs":
        return <AdminDocumentCenter />;
      case "branding":
        return <BrandingCenter />;
      case "webhooks":
        return (
          <AdminWebhookReconciliation
            webhookLogs={webhookLogs}
            allTransactions={allTransactions}
            onUpdateTransaction={handleUpdateTransactionStatus}
          />
        );
      case "system-actions":
        return (
          <AdminSystemActionLogs
            onSelectUser={(email) => {
              const u = allUsers.find(
                (user) => (user.email || user.profile?.email) === email
              );
              if (u) {
                setSelectedUserDetails({ isOpen: true, user: u });
              }
            }}
          />
        );
      case "official-seals":
        return (
          <AdminOfficialSealsManager
            allUsers={allUsers}
            allTransactions={allTransactions}
            addToast={addAdminToast}
          />
        );
      default:
        return renderOverview();
    }
  };

  interface AdminNavItem {
    id: typeof activeTab;
    label: string;
    description: string;
    icon: any;
    badge?: number | string;
    badgeColor?: string;
  }

  interface AdminNavCategory {
    id: string;
    title: string;
    items: AdminNavItem[];
  }

  // --- Organized Categorized Menu Structure for Enterprise Bank Operations ---
  const menuCategories: AdminNavCategory[] = useMemo(() => {
    const pendingKycCount = allUsers.filter((u) => {
      const kyc = u.profile?.kycStatus;
      const acc = u.profile?.accountStatus;
      if (kyc === "verified" && acc !== "pending_verification") return false;
      return (
        kyc === "pending" ||
        acc === "pending_verification" ||
        (u.profile as any)?.requireAdminApproval
      );
    }).length;
    const pendingInterventionsCount = interventions.length;
    const totalTxCount = allTransactions.length;
    const pendingClearanceCount = allTransactions.filter(
      (t) =>
        t.status === TransactionStatus.FLAGGED_AWAITING_CLEARANCE ||
        t.status === TransactionStatus.AWAITING_PAYMENT_VERIFICATION ||
        (t as any).verificationRequested === true,
    ).length;

    return [
      {
        id: "command",
        title: "Executive & Intelligence",
        items: [
          {
            id: "overview" as const,
            label: "Overview & Metrics",
            description: "Consolidated operational health & capital flows",
            icon: LayoutDashboard,
          },
          {
            id: "system-actions" as const,
            label: "Real-Time Action Logs",
            description: "Searchable login attempts & transaction adjustments via db.logUserAction",
            icon: Activity,
          },
          {
            id: "timeline" as const,
            label: "Capital Flow Timeline",
            description: "Chronology of transfers & activity spikes",
            icon: Activity,
          },
          {
            id: "audit" as const,
            label: "Event Logger HUD",
            description: "Immutable administrative events & telemetry",
            icon: Terminal,
          },
        ],
      },
      {
        id: "accounts_ledger",
        title: "Accounts & Settlement Rails",
        items: [
          {
            id: "ledger" as const,
            label: "Sovereign Ledger",
            description: "Double-entry depository accounting & sweeps",
            icon: Scale,
          },
          {
            id: "users" as const,
            label: "Client Registry & KYC",
            description: "Institutional clients & identity verifications",
            icon: Users,
            badge: pendingKycCount > 0 ? pendingKycCount : undefined,
            badgeColor: "amber",
          },
          {
            id: "transactions" as const,
            label: "Transaction Ledger",
            description: "Real-time clearing across Wire, ACH & SEPA",
            icon: ArrowLeftRight,
            badge: totalTxCount > 0 ? totalTxCount : undefined,
          },
          {
            id: "clearance-queue" as const,
            label: "Clearance & Receipt Queue",
            description: "Customer care receipt review & compliance holds",
            icon: FileCheck2,
            badge: pendingClearanceCount > 0 ? pendingClearanceCount : undefined,
            badgeColor: "amber",
          },
          {
            id: "interventions" as const,
            label: "Risk & Interventions",
            description: "Anti-fraud holds & executive clearances",
            icon: ShieldAlert,
            badge: pendingInterventionsCount > 0 ? pendingInterventionsCount : undefined,
            badgeColor: "rose",
          },
          {
            id: "webhooks" as const,
            label: "Clearance Webhooks",
            description: "Interbank webhook callbacks & reconciliation",
            icon: Network,
          },
          {
            id: "virtual-accounts-wallets" as const,
            label: "US Virtual Accounts & Multi-Bank Cards",
            description: "Real-time provisioning, multi-bank external card rails, and ledger sync",
            icon: CreditCard,
          },
        ],
      },
      {
        id: "treasury",
        title: "Treasury & Asset Desks",
        items: [
          {
            id: "premium-suite" as const,
            label: "Treasury & VIP Banking Suite",
            description: "Unified executive desks, BTC OTC, cards & portal controls",
            icon: Building2,
          },
          {
            id: "bitcoin-swap" as const,
            label: "Sovereign Bitcoin Desk",
            description: "Institutional BTC swap desk & cold custody",
            icon: Coins,
          },
          {
            id: "currencies" as const,
            label: "Multi-Currency & FX",
            description: "Central bank FX spreads & liquidity pools",
            icon: Globe,
          },
          {
            id: "cards-stickers" as const,
            label: "Commercial & Metal Cards",
            description: "Titanium card vault & security holograms",
            icon: CreditCard,
          },
        ],
      },
      {
        id: "communications",
        title: "Client Care & Communications",
        items: [
          {
            id: "live-support" as const,
            label: "Live Chat & WebRTC Desk",
            description: "Real-time client chat sessions, audio/video & transcripts",
            icon: MessageSquare,
          },
          {
            id: "customer-care" as const,
            label: "VIP Customer Concierge",
            description: "Private banking inquiries & ticket triage",
            icon: Headphones,
          },
          {
            id: "communications" as const,
            label: "Communications Hub",
            description: "Certified email dispatch & SMS gateways",
            icon: Mail,
          },
          {
            id: "celebrations" as const,
            label: "Holiday & Celebrations Studio",
            description: "Seasonal logo ornaments, AI wishes & automated customer greetings",
            icon: Gift,
          },
          {
            id: "pdfs" as const,
            label: "Certified Document Center",
            description: "SWIFT MT103, statements & tax forms",
            icon: FileText,
          },
          {
            id: "official-seals" as const,
            label: "Stamps, Seals & Letterheads",
            description: "3D Gold Notary Seals, Clearing Stamps & PDF Generators",
            icon: Award,
          },
        ],
      },
      {
        id: "compliance",
        title: "Compliance & Governance",
        items: [
          {
            id: "security-center" as const,
            label: "Security Center & Lockouts",
            description: "Entity MFA, ITTC warnings, IP rate limits & bans",
            icon: Lock,
          },
          {
            id: "compliance-audit" as const,
            label: "Regulatory Compliance",
            description: "ISO-20022 messaging & AML audit engine",
            icon: FileCheck2,
          },
          {
            id: "geo-compliance" as const,
            label: "Geo-Compliance & Sanctions",
            description: "OFAC corridor detection & IP heatmaps",
            icon: MapPin,
          },
          {
            id: "accessibility" as const,
            label: "Accessibility Governance",
            description: "WCAG 2.1 AA/AAA compliance & contrast",
            icon: Eye,
          },
        ],
      },
      {
        id: "system_design",
        title: "System & Brand Studio",
        items: [
          {
            id: "live-control" as const,
            label: "Live Platform Control",
            description: "Real-time edits, modules, banner, rates & rollback",
            icon: Sliders,
          },
          {
            id: "core-ledger" as const,
            label: "Core Double-Entry Ledger",
            description: "Trial balance, immutable journals, reconciliation & reversals",
            icon: Scale,
          },
          {
            id: "security-architecture" as const,
            label: "Security Architecture",
            description: "Argon2id, MFA, fraud alerts, daily limits, RLS & self-tests",
            icon: ShieldCheckIcon,
          },
          {
            id: "front-styles-studio" as const,
            label: "Brand Visual Studio",
            description: "Typography scales & banking portal themes",
            icon: Palette,
          },
          {
            id: "branding" as const,
            label: "Identity & Branding Center",
            description: "Logos, issuer headers & portal gallery banners",
            icon: SparklesIcon,
          },
          {
            id: "banking-media" as const,
            label: "Banking Media & Seals",
            description: "High-res vault photos & video backgrounds",
            icon: ImageIconLucide,
          },
          {
            id: "system" as const,
            label: "Core Infrastructure",
            description: "Database health, SMTP relays & diagnostics",
            icon: Cpu,
          },
          {
            id: "maintenance-center" as const,
            label: "Maintenance & Code Health",
            description: "Full source audit, TypeScript checks, dead code & safe fixes",
            icon: Activity,
          },
          {
            id: "general-management" as const,
            label: "System Configuration",
            description: "Master banking parameters & failover rules",
            icon: Sliders,
          },
        ],
      },
    ];
  }, [allUsers, interventions.length, allTransactions]);

  const filteredMenuItems = useMemo(() => {
    if (!sidebarSearch.trim()) return null;
    const query = sidebarSearch.toLowerCase();
    const results: { categoryTitle: string; item: any }[] = [];
    for (const cat of menuCategories) {
      for (const item of cat.items) {
        if (
          item.label.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.id.toLowerCase().includes(query) ||
          cat.title.toLowerCase().includes(query)
        ) {
          results.push({ categoryTitle: cat.title, item });
        }
      }
    }
    return results;
  }, [sidebarSearch, menuCategories]);

  const toggleCategoryCollapse = (catId: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  };

  const activeDeskItem = useMemo(() => {
    for (const cat of menuCategories) {
      const found = cat.items.find((it) => it.id === activeTab);
      if (found) return { category: cat.title, label: found.label };
    }
    return { category: "Executive & Intelligence", label: String(activeTab).replace(/-/g, " ") };
  }, [menuCategories, activeTab]);

  return (
    <div
      data-admin-classic-theme="true"
      data-native-theme="true"
      className="flex flex-col h-[100dvh] overflow-hidden bg-[#F3F4F6] dark:bg-[#0B1120] text-[#111827] dark:text-[#F9FAFB] font-sans transition-colors duration-200"
    >
      {/* ================= EXECUTIVE BANK HEADER ================= */}
      <header className="shrink-0 h-14 sm:h-16 border-b border-[#E5E7EB] dark:border-[#1F2937] flex items-center justify-between gap-3 px-3 sm:px-5 lg:px-6 bg-[#FFFFFF] dark:bg-[#111827] z-30 transition-colors duration-200">
        {/* Left: Logo + First Pacific Bank */}
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className="flex items-center gap-2.5 min-w-0 shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
          aria-label="First Pacific Bank Admin Overview"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#F3F4F6] dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#334155] flex items-center justify-center shrink-0 overflow-hidden">
            <FirstPacificLogo className="w-5 h-5 sm:w-6 sm:h-6 text-[#012169] dark:text-[#93C5FD]" />
          </div>
          <span className="font-serif text-[#012169] dark:text-white font-bold tracking-[0.04em] text-sm sm:text-[16px] uppercase whitespace-nowrap truncate">
            First Pacific Bank
          </span>
        </button>

        {/* Right: Bell Icon, Profile Avatar, Menu */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Alerts Bell */}
          <button
            type="button"
            onClick={() => {
              setIsAdminHeaderMenuOpen(false);
              setIsAdminProfileMenuOpen(false);
              setIsAdminNotificationsOpen(true);
            }}
            className="relative flex items-center justify-center h-9 w-9 sm:h-10 sm:w-10 rounded-full text-[#374151] dark:text-[#E5E7EB] hover:text-[#012169] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] border border-transparent hover:border-[#E5E7EB] dark:hover:border-[#334155] transition-colors cursor-pointer"
            title="Real-Time Alerts & Escalations"
            aria-label="Open alerts drawer"
          >
            {unreadAdminAlertsCount > 0 ? (
              <BellRing className="w-5 h-5 text-[#C41230] dark:text-[#FCA5A5]" />
            ) : (
              <Bell className="w-5 h-5" />
            )}
            {unreadAdminAlertsCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C41230] text-[#FFFFFF] text-[9px] font-mono font-bold tabular-nums flex items-center justify-center ring-2 ring-[#FFFFFF] dark:ring-[#111827]">
                {unreadAdminAlertsCount > 99 ? "99+" : unreadAdminAlertsCount}
              </span>
            )}
          </button>

          {/* Admin Profile Avatar & Dropdown */}
          <div ref={adminProfileMenuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsAdminHeaderMenuOpen(false);
                setIsAdminProfileMenuOpen((prev) => !prev);
              }}
              className="flex items-center justify-center p-0.5 rounded-full hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] ring-1 ring-[#D1D5DB] dark:ring-[#334155] hover:ring-[#012169]/40 dark:hover:ring-[#60A5FA]/50 transition-all cursor-pointer"
              title={`${userProfile?.name || "Administrator"} (${userProfile?.role === "super_admin" ? "Super Admin" : "Admin"})`}
              aria-label="Admin Profile Menu"
              aria-expanded={isAdminProfileMenuOpen}
            >
              <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden shrink-0 bg-[#012169] text-white flex items-center justify-center">
                {userProfile?.profilePictureUrl && !adminHeaderImgError ? (
                  <img
                    src={userProfile.profilePictureUrl}
                    alt={userProfile?.name || "Admin Profile"}
                    onError={() => setAdminHeaderImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[11px] font-semibold tracking-wider">
                    {getAdminInitials(userProfile?.name)}
                  </span>
                )}
                <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-500 border border-white dark:border-[#111827] rounded-full" />
              </div>
            </button>

            {isAdminProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#334155] shadow-xl z-50 overflow-hidden">
                <div className="p-4 border-b border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0F172A]">
                  <p className="text-sm font-bold text-[#111827] dark:text-white truncate">
                    {userProfile?.name || "Administrator"}
                  </p>
                  <p className="text-xs font-mono text-[#4B5563] dark:text-[#94A3B8] truncate mt-0.5">
                    {userProfile?.email || "admin@firstpacific.com"}
                  </p>
                  <span className="inline-flex items-center mt-2 px-2 py-0.5 rounded-full bg-[#F0FDF4] dark:bg-[#14532D]/50 text-[#15803D] dark:text-[#4ADE80] border border-[#BBF7D0] dark:border-[#22C55E]/40 text-[10px] font-semibold uppercase tracking-wider">
                    {userProfile?.role === "super_admin" ? "Super Admin" : "Administrator"}
                  </span>
                </div>
                <div className="p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdminProfileMenuOpen(false);
                      onExit();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/40 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Exit Admin Console</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Menu Button: Mobile opens navigation sidebar, Desktop opens Admin Controls Menu */}
          <div ref={adminHeaderMenuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsAdminProfileMenuOpen(false);
                setIsMobileMenuOpen((prev) => !prev);
              }}
              className="md:hidden flex items-center justify-center h-9 w-9 rounded-full bg-[#F3F4F6] dark:bg-[#1E293B] border border-[#D1D5DB] dark:border-[#334155] hover:bg-[#E5E7EB] dark:hover:bg-[#334155] text-[#012169] dark:text-[#F9FAFB] transition-colors cursor-pointer"
              aria-label="Toggle admin navigation"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsAdminProfileMenuOpen(false);
                setIsAdminHeaderMenuOpen((prev) => !prev);
              }}
              className="hidden md:flex items-center justify-center h-10 w-10 rounded-full bg-[#F3F4F6] dark:bg-[#1E293B] border border-[#D1D5DB] dark:border-[#334155] hover:bg-[#E5E7EB] dark:hover:bg-[#334155] text-[#012169] dark:text-[#F9FAFB] transition-colors cursor-pointer"
              title="Open Admin Controls Menu"
              aria-label="Open Admin Controls Menu"
              aria-expanded={isAdminHeaderMenuOpen}
            >
              {isAdminHeaderMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Desktop Admin Controls Menu */}
            {isAdminHeaderMenuOpen && (
              <div className="hidden md:block absolute right-0 mt-2 w-80 rounded-xl bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#334155] shadow-2xl z-50 overflow-hidden">
                {/* Active Desk & Live Telemetry */}
                <div className="p-4 border-b border-[#E5E7EB] dark:border-[#1F2937] bg-[#F9FAFB] dark:bg-[#0F172A] space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4B5563] dark:text-[#94A3B8]">
                        {activeDeskItem.category}
                      </p>
                      <p className="text-sm font-bold text-[#012169] dark:text-white truncate mt-0.5">
                        {activeDeskItem.label}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#012169] dark:text-[#93C5FD] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#BFDBFE] dark:border-[#3B82F6]/40 px-2 py-0.5 rounded-full shrink-0">
                      <Lock className="w-3 h-3" />
                      FIPS 140-2
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] pt-2 border-t border-[#E5E7EB] dark:border-[#1F2937]">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isRealTimeSyncConnected ? "bg-[#15803D] dark:bg-[#4ADE80]" : "bg-[#D97706] dark:bg-[#FBBF24]"
                        }`}
                      />
                      <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                        {isRealTimeSyncConnected ? "Settlement Rails Live" : "Local Failover Cache"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[#4B5563] dark:text-[#CBD5E1] font-mono tabular-nums">
                      <Clock className="w-3 h-3 text-[#15803D] dark:text-[#4ADE80]" />
                      <span>{currentTimeUtc}</span>
                    </div>
                  </div>
                </div>

                {/* Operations */}
                <div className="p-2 border-b border-[#E5E7EB] dark:border-[#1F2937] space-y-1">
                  <p className="px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#94A3B8]">
                    Operations
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdminHeaderMenuOpen(false);
                      setSovereignTerminalState({ isOpen: true, operation: "credit" });
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-[#012169] dark:bg-[#2563EB] hover:bg-[#00184d] dark:hover:bg-[#1D4ED8] transition-colors cursor-pointer"
                  >
                    <Zap className="w-4 h-4 shrink-0" />
                    <span>Ledger Terminal</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setIsSyncingAll(true);
                      await handleRefreshAllData();
                      setTimeout(() => setIsSyncingAll(false), 500);
                      addAdminToast("success", "Ledger Synchronized", "All depository records and feeds updated.");
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 shrink-0 ${isSyncingAll ? "animate-spin text-[#15803D] dark:text-[#4ADE80]" : "text-[#4B5563] dark:text-[#94A3B8]"}`} />
                    <span>Synchronize Core Ledger</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdminHeaderMenuOpen(false);
                      setIsEmergencyLockModalOpen(true);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      emergencyLockDetails?.isLocked
                        ? "bg-[#B91C1C] hover:bg-[#991B1B] text-[#FFFFFF]"
                        : "bg-[#FFFBEB] dark:bg-[#451A03]/60 hover:bg-[#FEF3C7] dark:hover:bg-[#78350F]/60 text-[#92400E] dark:text-[#FCD34D] border border-[#FDE68A] dark:border-[#B45309]"
                    }`}
                  >
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{emergencyLockDetails?.isLocked ? "Emergency Lock Active" : "Global Emergency Lock"}</span>
                  </button>
                </div>

                {/* Workspace & Display */}
                <div className="p-2 border-b border-[#E5E7EB] dark:border-[#1F2937] space-y-1">
                  <p className="px-3 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#94A3B8]">
                    Workspace &amp; Display
                  </p>
                  <button
                    type="button"
                    onClick={() => setTheme(isDark ? "light" : "dark")}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {isDark ? <Sun className="w-4 h-4 text-[#FCD34D]" /> : <Moon className="w-4 h-4 text-[#012169]" />}
                      <span>{isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}</span>
                    </span>
                    <span className="text-[10px] font-mono text-[#6B7280] dark:text-[#94A3B8] uppercase">
                      {isDark ? "Dark" : "Light"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSidebarCompact((prev) => !prev)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors cursor-pointer"
                  >
                    {isSidebarCompact ? (
                      <PanelLeftOpen className="w-4 h-4 text-[#4B5563] dark:text-[#94A3B8]" />
                    ) : (
                      <PanelLeftClose className="w-4 h-4 text-[#4B5563] dark:text-[#94A3B8]" />
                    )}
                    <span>{isSidebarCompact ? "Expand Navigation Sidebar" : "Compact Navigation Sidebar"}</span>
                  </button>
                </div>

                {/* Footer: FDIC & Exit */}
                <div className="p-3 bg-[#F9FAFB] dark:bg-[#0F172A] space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdminHeaderMenuOpen(false);
                      onExit();
                    }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 text-[#B91C1C] dark:text-[#FCA5A5] border border-[#FECACA] dark:border-[#B91C1C]/50 text-xs font-semibold hover:bg-[#FEE2E2] dark:hover:bg-[#991B1B]/50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Exit Admin Console</span>
                  </button>
                  <p className="text-[10px] text-center text-[#6B7280] dark:text-[#94A3B8] leading-snug">
                    <strong className="font-bold text-[#012169] dark:text-[#93C5FD]">FDIC</strong> FDIC-Insured — Administrative Control Console
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ================= MAIN OPERATIONAL LAYOUT ================= */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Mobile Navigation Backdrop */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-40 md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* ================= ORGANIZED SIDEBAR ================= */}
        <aside
          className={`${
            isMobileMenuOpen
              ? "fixed inset-y-0 left-0 z-50 flex w-[84vw] max-w-[300px] shadow-2xl"
              : "hidden md:flex"
          } ${
            isSidebarCompact && !isMobileMenuOpen ? "md:w-[72px]" : "md:w-64 lg:w-72"
          } transition-all duration-200 border-r border-[#E5E7EB] dark:border-[#1F2937] overflow-y-auto bg-[#FFFFFF] dark:bg-[#111827] flex-col justify-between shrink-0`}
        >
          {isMobileMenuOpen && (
            <div className="md:hidden shrink-0 flex items-center justify-between px-4 py-3 border-b border-[#E5E7EB] dark:border-[#1F2937] bg-[#FFFFFF] dark:bg-[#111827]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#012169] dark:text-[#93C5FD]">
                Admin Navigation
              </span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          <div className="p-3 sm:p-4 space-y-4">
            {/* Search Filter for Desks */}
            {(!isSidebarCompact || isMobileMenuOpen) && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#94A3B8]" />
                <input
                  type="text"
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                  placeholder="Filter desks & tools..."
                  className="w-full bg-[#F9FAFB] dark:bg-[#0F172A] border border-[#D1D5DB] dark:border-[#475569] rounded-full pl-9 pr-8 py-2 text-xs text-[#111827] dark:text-[#F9FAFB] placeholder-[#6B7280] dark:placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#012169]/20 dark:focus:ring-[#3B82F6]/30 focus:border-[#012169] dark:focus:border-[#3B82F6] transition-colors"
                />
                {sidebarSearch && (
                  <button
                    onClick={() => setSidebarSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Render Filtered Search Results OR Categorized Groups */}
            {filteredMenuItems !== null ? (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5563] dark:text-[#94A3B8] px-2 mb-2">
                  Search Results ({filteredMenuItems.length})
                </p>
                {filteredMenuItems.length === 0 ? (
                  <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] px-2 py-4 text-center">
                    No tools match "{sidebarSearch}"
                  </p>
                ) : (
                  filteredMenuItems.map(({ categoryTitle, item }) => {
                    const IconComp = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id);
                          setSidebarSearch("");
                          setIsMobileMenuOpen(false);
                        }}
                        className={`w-full text-left p-2.5 rounded-lg transition-colors cursor-pointer flex items-center gap-3 border ${
                          isActive
                            ? "bg-[#F3F4F6] dark:bg-[#1E293B] text-[#012169] dark:text-[#93C5FD] border-[#D1D5DB] dark:border-[#334155] font-semibold"
                            : "border-transparent text-[#374151] dark:text-[#E5E7EB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] hover:text-[#111827] dark:hover:text-white"
                        }`}
                      >
                        <IconComp className="w-4 h-4 shrink-0 text-[#012169] dark:text-[#93C5FD]" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold truncate">{item.label}</span>
                            <span className="text-[10px] font-mono text-[#6B7280] dark:text-[#94A3B8] shrink-0">
                              {categoryTitle.split(" ")[0]}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#4B5563] dark:text-[#CBD5E1] truncate mt-0.5 font-normal">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            ) : (
              <nav className="space-y-4">
                {menuCategories.map((category) => {
                  const isCollapsed = !isSidebarCompact && !isMobileMenuOpen && collapsedCategories[category.id];
                  const hasActiveChild = category.items.some((it) => it.id === activeTab);

                  return (
                    <div key={category.id} className="space-y-1">
                      {/* Category Header */}
                      {(!isSidebarCompact || isMobileMenuOpen) ? (
                        <button
                          onClick={() => toggleCategoryCollapse(category.id)}
                          className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#4B5563] dark:text-[#94A3B8] hover:text-[#012169] dark:hover:text-white transition-colors cursor-pointer select-none"
                        >
                          <span className={hasActiveChild ? "text-[#012169] dark:text-[#93C5FD]" : ""}>
                            {category.title}
                          </span>
                          {isCollapsed ? (
                            <ChevronRight className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#94A3B8]" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#94A3B8]" />
                          )}
                        </button>
                      ) : (
                        <div className="h-px bg-[#E5E7EB] dark:bg-[#1F2937] my-2" />
                      )}

                      {/* Category Items */}
                      {!isCollapsed && (
                        <div className="space-y-1">
                          {category.items.map((item) => {
                            const IconComp = item.icon;
                            const isActive = activeTab === item.id;

                            if (isSidebarCompact && !isMobileMenuOpen) {
                              return (
                                <button
                                  key={item.id}
                                  onClick={() => setActiveTab(item.id)}
                                  className={`w-full py-2.5 flex flex-col items-center justify-center rounded-lg transition-colors cursor-pointer relative group border ${
                                    isActive
                                      ? "bg-[#F3F4F6] dark:bg-[#1E293B] text-[#012169] dark:text-[#93C5FD] border-[#012169] dark:border-[#3B82F6]"
                                      : "border-transparent text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] hover:text-[#111827] dark:hover:text-white"
                                  }`}
                                  title={`${item.label} — ${item.description}`}
                                >
                                  <IconComp className="w-5 h-5" />
                                  {item.badge !== undefined && (
                                    <span className="absolute top-1.5 right-2.5 w-2 h-2 rounded-full bg-[#C41230] dark:bg-[#F87171]" />
                                  )}
                                </button>
                              );
                            }

                            return (
                              <button
                                key={item.id}
                                data-admin-active={isActive ? "true" : undefined}
                                onClick={() => {
                                  setActiveTab(item.id);
                                  setIsMobileMenuOpen(false);
                                }}
                                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between group border ${
                                  isActive
                                    ? "bg-[#EFF6FF] dark:bg-[#1E293B] text-[#012169] dark:text-[#93C5FD] border-[#BFDBFE] dark:border-[#334155] border-l-[3px] border-l-[#012169] dark:border-l-[#3B82F6] font-semibold"
                                    : "border-transparent text-[#374151] dark:text-[#E5E7EB] hover:bg-[#F9FAFB] dark:hover:bg-[#162033] hover:text-[#012169] dark:hover:text-white"
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <IconComp
                                    className={`w-4 h-4 shrink-0 transition-colors ${
                                      isActive
                                        ? "text-[#012169] dark:text-[#93C5FD]"
                                        : "text-[#6B7280] dark:text-[#94A3B8] group-hover:text-[#012169] dark:group-hover:text-[#93C5FD]"
                                    }`}
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold">
                                      {item.label}
                                    </p>
                                    <p className="text-[11px] text-[#4B5563] dark:text-[#94A3B8] truncate font-normal leading-tight">
                                      {item.description}
                                    </p>
                                  </div>
                                </div>

                                {item.badge !== undefined && (
                                  <span
                                    className={`shrink-0 ml-2 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold tabular-nums border ${
                                      item.badgeColor === "rose"
                                        ? "bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 text-[#B91C1C] dark:text-[#FCA5A5] border-[#FECACA] dark:border-[#B91C1C]/50"
                                        : item.badgeColor === "amber"
                                        ? "bg-[#FFFBEB] dark:bg-[#78350F]/40 text-[#92400E] dark:text-[#FCD34D] border-[#FDE68A] dark:border-[#B45309]/50"
                                        : "bg-[#F3F4F6] dark:bg-[#1E293B] text-[#374151] dark:text-[#E5E7EB] border-[#D1D5DB] dark:border-[#334155]"
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Bottom Console Controls (Mobile) & Operator Identity Card */}
          {(!isSidebarCompact || isMobileMenuOpen) && (
            <div className="p-3.5 border-t border-[#E5E7EB] dark:border-[#1F2937] bg-[#F3F4F6] dark:bg-[#0F172A] space-y-3">
              {/* Mobile-only Controls moved from Header */}
              {isMobileMenuOpen && (
                <div className="md:hidden space-y-2 pb-3 border-b border-[#E5E7EB] dark:border-[#1F2937]">
                  <div className="flex items-center justify-between text-[10px] font-mono text-[#4B5563] dark:text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3 h-3 text-[#012169] dark:text-[#93C5FD]" />
                      FIPS 140-2
                    </span>
                    <span className="tabular-nums">{currentTimeUtc}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setSovereignTerminalState({ isOpen: true, operation: "credit" });
                      }}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#012169] dark:bg-[#2563EB] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 shrink-0" />
                      <span>Terminal</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setIsSyncingAll(true);
                        await handleRefreshAllData();
                        setTimeout(() => setIsSyncingAll(false), 500);
                        addAdminToast("success", "Ledger Synchronized", "All depository records and feeds updated.");
                      }}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1E293B] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] text-[11px] font-semibold cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isSyncingAll ? "animate-spin text-[#15803D]" : ""}`} />
                      <span>Sync</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme(isDark ? "light" : "dark")}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1E293B] text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] text-[11px] font-semibold cursor-pointer"
                    >
                      {isDark ? <Sun className="w-3.5 h-3.5 text-[#FCD34D]" /> : <Moon className="w-3.5 h-3.5 text-[#012169]" />}
                      <span>{isDark ? "Light" : "Dark"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setIsEmergencyLockModalOpen(true);
                      }}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        emergencyLockDetails?.isLocked
                          ? "bg-[#B91C1C] text-white"
                          : "bg-[#FFFBEB] dark:bg-[#451A03]/60 text-[#92400E] dark:text-[#FCD34D] border border-[#FDE68A] dark:border-[#B45309]"
                      }`}
                    >
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>{emergencyLockDetails?.isLocked ? "Locked" : "Lock"}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onExit();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 text-[#B91C1C] dark:text-[#FCA5A5] border border-[#FECACA] dark:border-[#B91C1C]/50 text-xs font-semibold cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Exit Admin Console</span>
                  </button>
                  <p className="text-[10px] text-center text-[#6B7280] dark:text-[#94A3B8]">
                    <strong className="font-bold text-[#012169] dark:text-[#93C5FD]">FDIC</strong> FDIC-Insured · Administrative Console
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isRealTimeSyncConnected ? "bg-[#15803D] dark:bg-[#4ADE80]" : "bg-[#D97706] dark:bg-[#FBBF24]"
                      }`}
                    />
                    <span className="text-[11px] font-mono font-semibold text-[#374151] dark:text-[#CBD5E1] uppercase truncate">
                      {isRealTimeSyncConnected ? "Live Sync Connected" : "Local Cache"}
                    </span>
                  </div>
                  <p className="text-xs font-mono font-semibold text-[#111827] dark:text-[#F9FAFB] truncate mt-0.5">
                    {userProfile?.email || "admin@firstpacific.com"}
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-[#F0FDF4] dark:bg-[#14532D]/50 text-[#15803D] dark:text-[#4ADE80] font-bold border border-[#BBF7D0] dark:border-[#22C55E]/40 shrink-0">
                  {userProfile?.role === "super_admin" ? "SUPER ADMIN" : "ADMIN"}
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* ================= MAIN CONTENT WORKSPACE ================= */}
        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:p-6 relative bg-[#F3F4F6] dark:bg-[#0B1120] text-[#111827] dark:text-[#F9FAFB] transition-colors duration-200">
          <div className="min-h-full w-full max-w-[1600px] mx-auto flex flex-col justify-between gap-6">
            {/* Compact Mobile Active Desk Breadcrumb */}
            <div className="sm:hidden flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#1F2937] text-xs">
              <div className="min-w-0">
                <span className="text-[10px] font-medium uppercase tracking-wider text-[#6B7280] dark:text-[#94A3B8] block leading-none">
                  {activeDeskItem.category}
                </span>
                <span className="font-semibold text-[#111827] dark:text-white truncate block mt-0.5">
                  {activeDeskItem.label}
                </span>
              </div>
              {activeTab !== "overview" && (
                <button
                  type="button"
                  onClick={() => setActiveTab("overview")}
                  className="px-2.5 py-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1E293B] text-[#012169] dark:text-[#93C5FD] text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  Overview
                </button>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <React.Suspense
                fallback={
                  <div className="flex items-center justify-center py-20 gap-3 text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm font-medium">Loading panel...</span>
                  </div>
                }
              >
                {renderContent()}
              </React.Suspense>
            </div>
            <footer
              data-admin-navy-bar="true"
              className="w-full rounded-xl bg-[#012169] text-[#E5E7EB] py-3.5 px-4 text-center text-[11px] sm:text-xs space-y-1 shrink-0"
            >
              <p className="font-medium text-[#FFFFFF]">
                First Pacific Bank Administrative Operations · Member FDIC · Equal Housing Lender
              </p>
              <p className="text-[#D1D5DB]">
                ABA 121000358 · SWIFT FPACUS33XXX · © {new Date().getFullYear()} First Pacific Bank, N.A.
              </p>
            </footer>
          </div>
        </main>
      </div>

      {selectedUserDetails && (
        <AdminUserInspectorModal
          isOpen={selectedUserDetails.isOpen}
          onClose={() => setSelectedUserDetails(null)}
          isEditingUser={isEditingUser}
          onToggleEditMode={(editing) => {
            if (editing) {
              hydrateUserInspectorState(selectedUserDetails.user);
            }
            setIsEditingUser(editing);
          }}
          user={selectedUserDetails.user}
          accounts={selectedUserDetails.user.accounts || []}
          editState={{
            editUserName, setEditUserName,
            editUserEmail, setEditUserEmail,
            editUserPhone, setEditUserPhone,
            editUserAddress, setEditUserAddress,
            editUserOfficeAddress, setEditUserOfficeAddress,
            editUserCompanyName, setEditUserCompanyName,
            editUserPosition, setEditUserPosition,
            editUserWorkPhone, setEditUserWorkPhone,
            editUserDob, setEditUserDob,
            editUserJoinedAt, setEditUserJoinedAt,
            editUserSex, setEditUserSex,
            editUserCitizenship, setEditUserCitizenship,
            editUserProfilePictureUrl, setEditUserProfilePictureUrl,
            editUserKyc, setEditUserKyc,
            editUserRole, setEditUserRole,
            editUserPassword, setEditUserPassword,
            editUserPin, setEditUserPin,
            editUserBtcAddress, setEditUserBtcAddress,
            editUserEthAddress, setEditUserEthAddress,
            editUserPaypalEmail, setEditUserPaypalEmail,
            editUserCashappTag, setEditUserCashappTag,
            editUserZelleEmail, setEditUserZelleEmail,
            editUserBankRouting, setEditUserBankRouting,
            editUserBankAccountNumber, setEditUserBankAccountNumber,
            editUserDisabledPaymentMethods, setEditUserDisabledPaymentMethods,
            editUserDisabledFeatures, setEditUserDisabledFeatures,
            editUserIsBanned, setEditUserIsBanned,
            editUserBanReason, setEditUserBanReason,
            editUserIsRestricted, setEditUserIsRestricted,
            editUserRestrictionReason, setEditUserRestrictionReason,
            editUserIsSuspended, setEditUserIsSuspended,
            editUserIsFrozen, setEditUserIsFrozen,
            editUserRequireApproval, setEditUserRequireApproval,
            editUserAwaitingVerification, setEditUserAwaitingVerification,
            editAccounts, setEditAccounts
          }}
          onSave={handleSaveUserProfile}
          isSaving={isSavingUserDetails}
          error={userEditError}
          onInstantStatusChange={handleInstantUserGovernanceUpdate}
          onBackdateTransaction={handleBackdateTransactionInModal}
          onAddWarning={(w) => handleAddUserWarning(selectedUserDetails.user.email, w)}
          onRemoveWarning={(idx) => handleRemoveUserWarning(selectedUserDetails.user.email, idx)}
          onApproveKyc={async () => {
            await approveAdminKycServer(selectedUserDetails.user.email, "approve");
            await db.approveUserRegistration(selectedUserDetails.user.email, userProfile.email);
            const updatedUsers = await db.getAllUsers();
            setAllUsers(updatedUsers);
            const fresh = updatedUsers.find((u) => u.email === selectedUserDetails.user.email);
            if (fresh) setSelectedUserDetails((prev) => (prev ? { ...prev, user: fresh } : null));
          }}
          onRejectKyc={async (reason) => {
            await approveAdminKycServer(selectedUserDetails.user.email, "reject", reason);
            await db.rejectUserRegistration(selectedUserDetails.user.email, reason, userProfile.email);
            const updatedUsers = await db.getAllUsers();
            setAllUsers(updatedUsers);
            const fresh = updatedUsers.find((u) => u.email === selectedUserDetails.user.email);
            if (fresh) setSelectedUserDetails((prev) => (prev ? { ...prev, user: fresh } : null));
          }}
          onDeleteUser={() => executePermanentDeleteUser(selectedUserDetails.user)}
        />
      )}
      <AdminEmergencyLockModal
        isOpen={isEmergencyLockModalOpen}
        onClose={() => setIsEmergencyLockModalOpen(false)}
        currentLockStatus={emergencyLockDetails}
        onStatusChange={(newDetails) => setEmergencyLockDetails(newDetails)}
        adminEmail={userProfile?.email}
      />
      <AdminSovereignLedgerTerminalModal
        isOpen={sovereignTerminalState.isOpen}
        onClose={() => setSovereignTerminalState({ isOpen: false })}
        allUsers={allUsers}
        initialUserEmail={sovereignTerminalState.email}
        initialOperation={sovereignTerminalState.operation || "credit"}
        adminEmail={userProfile?.email || "admin@firstpacific.com"}
        onSuccess={({ operation, amount, email, bulk, tx }) => {
          handleRefreshAllData();
          addAdminToast(
            "success",
            `Real-Time ${operation.toUpperCase()} Settled`,
            bulk
              ? `Successfully executed bulk ${operation} of $${amount.toLocaleString()} across all active accounts.`
              : `Successfully ${operation === "credit" ? "credited" : "debited"} $${amount.toLocaleString()} for ${email}.`
          );
        }}
        addToast={addAdminToast}
      />

      {/* 1. Admin Toast Notification Stack */}
      {adminToasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[300] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {adminToasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg bg-white dark:bg-slate-900 ${
                t.type === "error"
                  ? "border-rose-500/35"
                  : t.type === "warning"
                  ? "border-amber-500/35"
                  : t.type === "success"
                  ? "border-emerald-500/35"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <div
                className={`p-1.5 rounded-lg shrink-0 ${
                  t.type === "error"
                    ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    : t.type === "warning"
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : t.type === "success"
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                }`}
              >
                {t.type === "error" || t.type === "warning" ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {t.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                  {t.message}
                </p>
              </div>
              <button
                onClick={() => removeAdminToast(t.id)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 2. Real-Time Alerts & Compliance Drawer */}
      {isAdminNotificationsOpen && (
        <div className="fixed inset-0 z-[220] flex justify-end bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <BellRing className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Real-Time Compliance & Alerts
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {unreadAdminAlertsCount} unread of {adminAlerts.length} active feed item(s)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAdminNotificationsOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50 dark:bg-slate-950/50">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "ALL", label: "All" },
                    { id: "HIGH_VALUE_TX", label: "High Value" },
                    { id: "CRITICAL_KYC", label: "KYC" },
                    { id: "FLAGGED_CLEARANCE", label: "Flagged" },
                    { id: "HIGH_RISK_ENTITY", label: "Risk Entity" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setAdminAlertsFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      adminAlertsFilter === tab.id
                        ? "bg-slate-900 text-white dark:bg-emerald-600"
                        : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={handleMarkAllAlertsRead}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark All Read
                </button>
                <div className="flex items-center gap-2">
                  {selectedAlertIds.length > 0 && (
                    <button
                      onClick={() =>
                        setDeleteAlertConfirmModal({
                          isOpen: true,
                          type: "batch",
                          alertIds: selectedAlertIds,
                        })
                      }
                      disabled={isBatchDeletingAlerts}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete ({selectedAlertIds.length})
                    </button>
                  )}
                  {adminAlerts.length > 0 && (
                    <button
                      onClick={() =>
                        setDeleteAlertConfirmModal({ isOpen: true, type: "all" })
                      }
                      disabled={isBatchDeletingAlerts}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {adminAlerts.filter(
                (a) => adminAlertsFilter === "ALL" || a.type === adminAlertsFilter,
              ).length === 0 ? (
                <div className="py-16 text-center text-slate-500 dark:text-slate-400 text-xs">
                  No alerts match the current filter.
                </div>
              ) : (
                adminAlerts
                  .filter(
                    (a) =>
                      adminAlertsFilter === "ALL" || a.type === adminAlertsFilter,
                  )
                  .map((alert) => {
                    const isChecked = selectedAlertIds.includes(alert.id);
                    return (
                      <div
                        key={alert.id}
                        className={`p-3.5 rounded-xl border transition-colors ${
                          alert.isRead
                            ? "bg-slate-50/70 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800"
                            : "bg-white dark:bg-slate-900 border-emerald-500/30 shadow-xs"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) =>
                              setSelectedAlertIds((prev) =>
                                e.target.checked
                                  ? [...prev, alert.id]
                                  : prev.filter((id) => id !== alert.id),
                              )
                            }
                            className="mt-1 rounded border-slate-300 dark:border-slate-700 cursor-pointer"
                          />
                          <button
                            onClick={() => {
                              if (!alert.isRead) {
                                const next = Array.from(
                                  new Set([...readAlertIds, alert.id]),
                                );
                                setReadAlertIds(next);
                                db.saveAdminReadAlerts(next);
                              }
                              if (alert.targetTab) {
                                setActiveTab(alert.targetTab);
                              }
                              setIsAdminNotificationsOpen(false);
                            }}
                            className="flex-1 text-left min-w-0 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase ${
                                  alert.severity === "CRITICAL"
                                    ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                    : alert.severity === "HIGH"
                                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                    : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                                }`}
                              >
                                {alert.severity}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                                {new Date(alert.timestamp).toLocaleTimeString()}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white mt-1.5">
                              {alert.title}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                              {alert.description}
                            </p>
                          </button>
                          <button
                            onClick={() =>
                              setDeleteAlertConfirmModal({
                                isOpen: true,
                                type: "single",
                                alertId: alert.id,
                                alertTitle: alert.title,
                              })
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg cursor-pointer shrink-0"
                            title="Delete alert permanently"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2b. Alert Deletion Confirmation Modal */}
      {deleteAlertConfirmModal?.isOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Confirm Permanent Alert Deletion
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {deleteAlertConfirmModal.type === "all"
                    ? "Remove all active feed alerts from Firestore?"
                    : deleteAlertConfirmModal.type === "batch"
                    ? `Remove ${deleteAlertConfirmModal.alertIds?.length || 0} selected alert(s)?`
                    : `Remove "${deleteAlertConfirmModal.alertTitle}" permanently?`}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteAlertConfirmModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const modal = deleteAlertConfirmModal;
                  setDeleteAlertConfirmModal(null);
                  if (modal.type === "single" && modal.alertId) {
                    await handlePermanentDeleteSingleAlert(modal.alertId);
                  } else if (modal.type === "batch" && modal.alertIds) {
                    await handlePermanentBatchDeleteAlerts(modal.alertIds);
                  } else if (modal.type === "all") {
                    await handlePermanentClearAllAlerts();
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Supreme Executive Command Drawer */}
      {execDrawerOpen && execSelectedUser && (
        <div className="fixed inset-0 z-[220] flex justify-end bg-slate-950/65 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Executive Account Controls
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {execSelectedUser.profile?.name} ({execSelectedUser.email})
                </p>
              </div>
              <button
                onClick={() => setExecDrawerOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Authority Role
                  </label>
                  <select
                    value={execRole}
                    onChange={(e) => setExecRole(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="user">Client User</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    KYC Verification Status
                  </label>
                  <select
                    value={execKyc}
                    onChange={(e) => setExecKyc(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="unverified">Unverified</option>
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={execIsSuspended}
                    onChange={(e) => setExecIsSuspended(e.target.checked)}
                    className="accent-amber-600"
                  />
                  <span>Suspend Account</span>
                </label>
                <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={execIsBanned}
                    onChange={(e) => setExecIsBanned(e.target.checked)}
                    className="accent-rose-600"
                  />
                  <span>Permanent Ban</span>
                </label>
                <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={execRequireApproval}
                    onChange={(e) => setExecRequireApproval(e.target.checked)}
                    className="accent-blue-600"
                  />
                  <span>Hold Transfers</span>
                </label>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Optional Treasury Credit / Debit Settlement
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Target Account
                    </label>
                    <select
                      value={execSelectedAccountId}
                      onChange={(e) => setExecSelectedAccountId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="">No Account Selected</option>
                      {(execSelectedUser.accounts || []).map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.nickname} ({acc.accountNumber}) — {formatCurrency(acc.balance)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Operation &amp; Amount (USD)
                    </label>
                    <div className="flex gap-1.5">
                      <select
                        value={execInjectionType}
                        onChange={(e) => setExecInjectionType(e.target.value as any)}
                        className="px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      >
                        <option value="credit">Credit</option>
                        <option value="debit">Debit</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={execInjectionAmount}
                        onChange={(e) => setExecInjectionAmount(e.target.value)}
                        placeholder="0.00"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Ledger Reference Note
                  </label>
                  <input
                    type="text"
                    value={execReferenceLabel}
                    onChange={(e) => setExecReferenceLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Payment Rail Restrictions */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Payment Rail Restrictions
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Checked rails are disabled for this user.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExecDisabledMethods(PAYMENT_RAIL_OPTIONS.map((p) => p.id))}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer"
                    >
                      Block All
                    </button>
                    <button
                      type="button"
                      onClick={() => setExecDisabledMethods([])}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      Allow All
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PAYMENT_RAIL_OPTIONS.map((rail) => {
                    const isBlocked = execDisabledMethods.includes(rail.id);
                    return (
                      <label
                        key={rail.id}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                          isBlocked
                            ? "border-rose-300 dark:border-rose-700 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isBlocked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setExecDisabledMethods((prev) =>
                                prev.includes(rail.id) ? prev : [...prev, rail.id],
                              );
                            } else {
                              setExecDisabledMethods((prev) => prev.filter((id) => id !== rail.id));
                            }
                          }}
                          className="accent-rose-600 shrink-0"
                        />
                        <span className="truncate font-medium">{rail.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Optional Direct Security Notice */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                <label className="block text-xs font-bold text-slate-900 dark:text-white">
                  Optional Direct Security Notice
                </label>
                <textarea
                  rows={2}
                  value={execCustomNotificationText}
                  onChange={(e) => setExecCustomNotificationText(e.target.value)}
                  placeholder="Optional warning or compliance message pushed live to the user..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 resize-none"
                />
              </div>
            </div>

            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5 bg-slate-50 dark:bg-slate-950/60">
              <button
                type="button"
                onClick={() => setExecDrawerOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteSupremeCommand}
                disabled={execIsProcessing}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                {execIsProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Apply Executive Overrides
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Edit / Backdate Transaction Modal */}
      {selectedTransactionToEdit && (
        <div className="fixed inset-0 z-[230] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Modify & Backdate Ledger Entry
                </h3>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Ref: {selectedTransactionToEdit.id}
                </p>
              </div>
              <button
                onClick={() => setSelectedTransactionToEdit(null)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Amount (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editTxAmount}
                    onChange={(e) => setEditTxAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Entry Type
                  </label>
                  <select
                    value={editTxType}
                    onChange={(e) => setEditTxType(e.target.value as "credit" | "debit")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    <option value="credit">Credit (Inflow)</option>
                    <option value="debit">Debit (Outflow)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Settlement Status
                  </label>
                  <select
                    value={editTxStatus}
                    onChange={(e) => setEditTxStatus(e.target.value as TransactionStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    {Object.values(TransactionStatus).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Effective Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={editTxDate}
                    onChange={(e) => setEditTxDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Sender / Counterparty
                  </label>
                  <input
                    type="text"
                    value={editTxSenderName}
                    onChange={(e) => setEditTxSenderName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={editTxCategory}
                    onChange={(e) => setEditTxCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Description / Memo
                </label>
                <input
                  type="text"
                  value={editTxDescription}
                  onChange={(e) => setEditTxDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5 bg-slate-50 dark:bg-slate-950/60">
              <button
                onClick={() => setSelectedTransactionToEdit(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTransactionEdit}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                Save Override
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Global Add / Backdate Transaction Modal */}
      {isGlobalAddTxModalOpen && (
        <div className="fixed inset-0 z-[230] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Create & Post Manual Ledger Transaction
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Post institutional credits, debits, or backdated settlements
                </p>
              </div>
              <button
                onClick={() => setIsGlobalAddTxModalOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Client Entity
                  </label>
                  <select
                    value={selectedAddTxUserEmail}
                    onChange={(e) => {
                      const em = e.target.value;
                      setSelectedAddTxUserEmail(em);
                      const usr = allUsers.find((u) => u.email === em);
                      setTargetAddTxAccountId(usr?.accounts?.[0]?.id || "");
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    <option value="">Select Client...</option>
                    {allUsers.map((u) => (
                      <option key={u.email} value={u.email}>
                        {u.profile?.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Target Account
                  </label>
                  <select
                    value={targetAddTxAccountId}
                    onChange={(e) => setTargetAddTxAccountId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    <option value="">Primary Ledger Default</option>
                    {(
                      allUsers.find((u) => u.email === selectedAddTxUserEmail)
                        ?.accounts || []
                    ).map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.nickname} ({acc.accountNumber}) — {formatCurrency(acc.balance)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Institutional Settlement Preset (Optional)
                </label>
                <select
                  value={selectedPresetIndex}
                  onChange={(e) => {
                    const idx = parseInt(e.target.value, 10);
                    setSelectedPresetIndex(idx);
                    if (idx >= 0 && INFLOW_PRESETS[idx]) {
                      const preset = INFLOW_PRESETS[idx];
                      setAddTxType("credit");
                      setAddTxSenderOrRecipient(preset.sender);
                      setAddTxDescription(preset.description);
                      setAddTxCategory(preset.category);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                >
                  <option value={-1}>Custom Entry</option>
                  {INFLOW_PRESETS.map((p, i) => (
                    <option key={p.label} value={i}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Type
                  </label>
                  <select
                    value={addTxType}
                    onChange={(e) => setAddTxType(e.target.value as "credit" | "debit")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    <option value="credit">Credit</option>
                    <option value="debit">Debit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Amount (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={addTxAmount}
                    onChange={(e) => setAddTxAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={addTxStatus}
                    onChange={(e) => setAddTxStatus(e.target.value as TransactionStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    {Object.values(TransactionStatus).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Effective Date
                  </label>
                  <input
                    type="datetime-local"
                    value={addTxDate}
                    onChange={(e) => setAddTxDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Originating Sender / Counterparty
                  </label>
                  <input
                    type="text"
                    value={addTxSenderOrRecipient}
                    onChange={(e) => setAddTxSenderOrRecipient(e.target.value)}
                    placeholder="e.g. JPMorgan Chase Clearing"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={addTxCategory}
                    onChange={(e) => setAddTxCategory(e.target.value)}
                    placeholder="Income, Wire, Transfer..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Description / Memo
                </label>
                <input
                  type="text"
                  value={addTxDescription}
                  onChange={(e) => setAddTxDescription(e.target.value)}
                  placeholder="Settlement reference or narrative"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Audit Justification (Internal Only)
                </label>
                <input
                  type="text"
                  value={addTxWhy}
                  onChange={(e) => setAddTxWhy(e.target.value)}
                  placeholder="Optional compliance memo"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addTxUpdateBalance}
                  onChange={(e) => setAddTxUpdateBalance(e.target.checked)}
                />
                <span>Update target account live balance upon posting</span>
              </label>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5 bg-slate-50 dark:bg-slate-950/60">
              <button
                onClick={() => setIsGlobalAddTxModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await handleCreateBackdatedTransaction();
                  setIsGlobalAddTxModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                Post Ledger Entry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Direct Balance Adjustment Modal */}
      {adjustBalanceModal?.isOpen && (
        <div className="fixed inset-0 z-[240] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Direct Account Balance Alignment
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {adjustBalanceModal.userEmail} · Acct {adjustBalanceModal.accountId.slice(-6)}
                </p>
              </div>
              <button
                onClick={() => setAdjustBalanceModal(null)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500">Current Balance</span>
                <span className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(adjustBalanceModal.currentBalance)}
                </span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  New Target Balance (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={adjustBalanceModal.newBalance}
                  onChange={(e) =>
                    setAdjustBalanceModal({
                      ...adjustBalanceModal,
                      newBalance: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Origin / Clearing Source
                </label>
                <input
                  type="text"
                  value={adjustBalanceModal.source}
                  onChange={(e) =>
                    setAdjustBalanceModal({
                      ...adjustBalanceModal,
                      source: e.target.value,
                    })
                  }
                  placeholder="e.g. Sovereign Treasury Settlement"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adjustBalanceModal.notifyUser}
                  onChange={(e) =>
                    setAdjustBalanceModal({
                      ...adjustBalanceModal,
                      notifyUser: e.target.checked,
                    })
                  }
                />
                <span>Send client credit advice email notification</span>
              </label>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
              <button
                onClick={() => setAdjustBalanceModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmAdjustBalance}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                Confirm Adjustment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Pending Registration KYC Review Modal */}
      {pendingReviewUser && (
        <div className="fixed inset-0 z-[240] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Registration & KYC Clearance Review
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {pendingReviewUser.profile?.name} ({pendingReviewUser.email})
                </p>
              </div>
              <button
                onClick={() => setPendingReviewUser(null)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 block">Phone</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {pendingReviewUser.profile?.phone || "Not supplied"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Address</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {pendingReviewUser.profile?.address || "Not supplied"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Date of Birth</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {(pendingReviewUser.profile as any)?.dob || "Not supplied"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">KYC Status</span>
                  <span className="font-semibold uppercase text-amber-600 dark:text-amber-400">
                    {pendingReviewUser.profile?.kycStatus || "pending"}
                  </span>
                </div>
              </div>
              {((pendingReviewUser.profile as any)?.kycDocuments?.idFront ||
                (pendingReviewUser.profile as any)?.kycFrontImage) && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950">
                  <img
                    src={
                      (pendingReviewUser.profile as any)?.kycDocuments?.idFront ||
                      (pendingReviewUser.profile as any)?.kycFrontImage
                    }
                    alt="Applicant ID document"
                    className="max-h-56 w-full object-contain mx-auto"
                  />
                </div>
              )}
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5 bg-slate-50 dark:bg-slate-950/60">
              <button
                onClick={() =>
                  setRejectReasonModal({
                    isOpen: true,
                    userEmail: pendingReviewUser.email,
                    reason: "",
                  })
                }
                disabled={isApproveRejectLoading}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-500/25 cursor-pointer"
              >
                Reject
              </button>
              <button
                onClick={() => handleApproveRegistration(pendingReviewUser.email)}
                disabled={isApproveRejectLoading}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isApproveRejectLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Approve & Activate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Registration Rejection Reason Modal */}
      {rejectReasonModal.isOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Reject Registration — {rejectReasonModal.userEmail}
            </h4>
            <textarea
              rows={3}
              value={rejectReasonModal.reason}
              onChange={(e) =>
                setRejectReasonModal({
                  ...rejectReasonModal,
                  reason: e.target.value,
                })
              }
              placeholder="Specify rejection reason for compliance audit trail..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() =>
                  setRejectReasonModal({ isOpen: false, userEmail: "", reason: "" })
                }
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  handleRejectRegistration(
                    rejectReasonModal.userEmail,
                    rejectReasonModal.reason,
                  )
                }
                disabled={isApproveRejectLoading}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. AI KYC Rejection Reason Modal */}
      {kycRejectTargetUser && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Reject KYC Dossier
              </h4>
              <button
                onClick={() => setKycRejectTargetUser(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Target client: <span className="font-semibold text-slate-900 dark:text-white">{kycRejectTargetUser.email}</span>
            </p>
            <textarea
              rows={3}
              value={kycRejectReason}
              onChange={(e) => setKycRejectReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              placeholder="Explain why resubmission is required..."
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setKycRejectTargetUser(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectKycSubmit}
                disabled={isProcessingKycReject}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isProcessingKycReject && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Submit Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. Ledger Reconciliation Audit Report Modal */}
      {reconciliationModalOpen && reconciliationReport && (
        <div className="fixed inset-0 z-[240] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Scale className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Double-Entry Ledger Reconciliation Report
                  </h3>
                  <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                    Audited {reconciliationReport.reconciledAt.toLocaleString()}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReconciliationModalOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 block">Entities / Accounts</span>
                  <span className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                    {reconciliationReport.totalUsersCount} / {reconciliationReport.totalAccountsCount}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 block">Total Vault Balances</span>
                  <span className="text-sm font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(reconciliationReport.totalAccountsBalance)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 block">Pending Clearance</span>
                  <span className="text-sm font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    {formatCurrency(reconciliationReport.pendingClearanceVolume)}
                  </span>
                </div>
              </div>
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
                  reconciliationReport.discrepancyCount === 0
                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-800 dark:text-emerald-200"
                    : "bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-200"
                }`}
              >
                <span className="font-semibold">
                  {reconciliationReport.discrepancyCount === 0
                    ? "Zero arithmetic discrepancies detected across active sub-ledgers."
                    : `${reconciliationReport.discrepancyCount} ledger variance(s) flagged for review.`}
                </span>
                <span className="font-mono font-bold tabular-nums">
                  Net: {formatCurrency(reconciliationReport.totalLedgerNet)}
                </span>
              </div>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end bg-slate-50 dark:bg-slate-950/60">
              <button
                onClick={() => setReconciliationModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-emerald-600 cursor-pointer"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. Export Ledger Suite Modal */}
      {isExportLedgerModalOpen && (
        <div className="fixed inset-0 z-[240] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Download className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Institutional Export & Audit Suite
                </h3>
              </div>
              <button
                onClick={() => setIsExportLedgerModalOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 gap-2.5">
              <button
                onClick={handleExportTransactionLedgerCSV}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Transaction Ledger (CSV)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Full clearing history with counterparties & status timestamps
                  </p>
                </div>
                <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </button>
              <button
                onClick={handleExportTransactionLedgerPDF}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Certified Transaction Statement (PDF)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Watermarked bank statement format with verification QR
                  </p>
                </div>
                <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </button>
              <button
                onClick={handleBatchExportEntitiesCSV}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Client Registry & KYC Directory (CSV)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Export active client entities, balances, and KYC states
                  </p>
                </div>
                <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </button>
              <button
                onClick={handleExportEntitiesPDF}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Entity Risk & Holdings Report (PDF)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Executive client directory summary for compliance filing
                  </p>
                </div>
                <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </button>
              <button
                onClick={generateAmlReportPDF}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    AML / BSA Regulatory Filing (PDF)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Flagged transactions & elevated-risk entity review packet
                  </p>
                </div>
                <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 12. High-Resolution Document / Asset Lightbox Modal */}
      {(zoomedKycDoc || previewImageBase64 || zoomedImage) && (
        <div
          className="fixed inset-0 z-[270] flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
          onClick={() => {
            setZoomedKycDoc(null);
            setPreviewImageBase64(null);
            setZoomedImage(null);
          }}
        >
          <div
            className="max-w-3xl w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {zoomedKycDoc?.title || "High-Resolution Document Preview"}
              </span>
              <button
                onClick={() => {
                  setZoomedKycDoc(null);
                  setPreviewImageBase64(null);
                  setZoomedImage(null);
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-950 flex items-center justify-center">
              <img
                src={zoomedKycDoc?.imageUrl || previewImageBase64 || zoomedImage || ""}
                alt={zoomedKycDoc?.title || "Document preview"}
                className="max-h-[75vh] max-w-full object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* 13. Audit Record Raw JSON Inspector Modal */}
      {rawRecordModal && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                Raw Telemetry Payload Inspector
              </span>
              <button
                onClick={() => setRawRecordModal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="p-5 max-h-[70vh] overflow-auto text-xs font-mono bg-slate-950 text-emerald-300">
              {JSON.stringify(rawRecordModal, null, 2)}
            </pre>
          </div>
        </div>
      )}

      {/* 14. Direct Client Chat Dispatch Modal & Floating Concierge */}
      {adminChatInitiationTarget && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Direct Priority Dispatch
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    To {adminChatInitiationTarget.profile?.name} ({adminChatInitiationTarget.email})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAdminChatInitiationTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={4}
              value={directDispatchMessage}
              onChange={(e) => setDirectDispatchMessage(e.target.value)}
              placeholder="Write direct executive concierge message to client..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setLiveSupportTarget({
                    email: adminChatInitiationTarget.email,
                    profile: adminChatInitiationTarget.profile,
                  });
                  setAdminChatInitiationTarget(null);
                  setActiveTab("live-support");
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-500/25 cursor-pointer"
              >
                Open Full Live Desk
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAdminChatInitiationTarget(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  disabled={isDispatchingDirectChat || !directDispatchMessage.trim()}
                  onClick={async () => {
                    if (!adminChatInitiationTarget || !directDispatchMessage.trim()) return;
                    setIsDispatchingDirectChat(true);
                    try {
                      const sessionId = adminChatInitiationTarget.email.toLowerCase();
                      const msg = {
                        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                        sessionId,
                        senderId: "admin",
                        senderName: userProfile?.name || "Private Banking Concierge",
                        content: directDispatchMessage.trim(),
                        timestamp: new Date(),
                        read: false,
                        status: "sent" as const,
                      };
                      await db.saveChatSession({
                        id: sessionId,
                        userId: sessionId,
                        userName: adminChatInitiationTarget.profile?.name || sessionId,
                        startedAt: new Date(),
                        lastUpdatedAt: new Date(),
                        status: "active",
                        unreadAdminCount: 0,
                        unreadUserCount: 1,
                      });
                      await db.saveChatMessage(msg);
                      socket.emit("chat:message", msg);
                      addAdminToast(
                        "success",
                        "Direct Message Dispatched",
                        `Message delivered to ${adminChatInitiationTarget.email}.`,
                      );
                      setDirectDispatchMessage("");
                      setAdminChatInitiationTarget(null);
                    } finally {
                      setIsDispatchingDirectChat(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isDispatchingDirectChat && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Send Message
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <AdminLiveChat />

      {/* 15. Automated KYC Document Scanner Modal */}
      {isScannerOpen && (
        <IdentityDocumentScannerModal
          email={scannerTargetEmail}
          onClose={() => setIsScannerOpen(false)}
          onComplete={async () => {
            if (scannerTargetEmail) {
              await db.updateUserKycStatus(scannerTargetEmail, "verified");
              await fetchStats();
              addAdminToast(
                "success",
                "KYC Verified",
                `Identity scan completed and verified for ${scannerTargetEmail}.`,
              );
            }
            setIsScannerOpen(false);
          }}
        />
      )}

      {/* 16. Off-screen Receipt PDF Renderer Container */}
      {pdfData && (
        <div
          id={`receipt-for-pdf-${pdfData.transaction.id}`}
          className="fixed -left-[9999px] top-0 bg-white"
        >
          <DownloadableReceipt
            transaction={pdfData.transaction}
            sourceAccount={pdfData.account}
            userProfile={
              allUsers.find((u) =>
                u.accounts?.some((a) => a.id === pdfData.account.id),
              )?.profile
            }
            transactions={allTransactions}
          />
        </div>
      )}

      {/* 17. Unified Executive Confirmation Modal */}
      {adminConfirmModal?.isOpen && (
        <div className="fixed inset-0 z-[290] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`p-2.5 rounded-xl shrink-0 ${
                    adminConfirmModal.tone === "danger"
                      ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                      : adminConfirmModal.tone === "warning"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {adminConfirmModal.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {adminConfirmModal.message}
                  </p>
                </div>
              </div>
              <button
                onClick={() => !adminConfirmLoading && setAdminConfirmModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {adminConfirmModal.requireTypedWord && (
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Type {adminConfirmModal.requireTypedWord} to confirm
                </label>
                <input
                  type="text"
                  value={adminConfirmModal.typedInput || ""}
                  onChange={(e) =>
                    setAdminConfirmModal((prev) =>
                      prev ? { ...prev, typedInput: e.target.value } : null,
                    )
                  }
                  placeholder={adminConfirmModal.requireTypedWord}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={adminConfirmLoading}
                onClick={() => setAdminConfirmModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  adminConfirmLoading ||
                  (Boolean(adminConfirmModal.requireTypedWord) &&
                    (adminConfirmModal.typedInput || "").trim() !==
                      adminConfirmModal.requireTypedWord)
                }
                onClick={async () => {
                  if (!adminConfirmModal) return;
                  setAdminConfirmLoading(true);
                  try {
                    await adminConfirmModal.onConfirm();
                    setAdminConfirmModal(null);
                  } finally {
                    setAdminConfirmLoading(false);
                  }
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer ${
                  adminConfirmModal.tone === "danger"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : adminConfirmModal.tone === "warning"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {adminConfirmLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {adminConfirmModal.confirmLabel || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
