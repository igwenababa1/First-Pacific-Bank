
import React, { useState, useEffect, useMemo, useId } from 'react';
import { BANKS_BY_COUNTRY, SERVICES_CONFIG, UTILITY_BILLERS, AIRTIME_PROVIDERS } from './constants';
import {
  getGlobalCelebrationLogoHoliday,
  subscribeGlobalCelebrationLogo,
  HolidayId,
} from '../utils/celebrations';
import {
  Menu, Bell, X, Search, ChevronRight, ChevronLeft, ChevronDown, ArrowRight, ArrowLeft,
  Plus, Minus, CheckCircle2, XCircle, AlertCircle, AlertTriangle, Info, Lock, Eye, EyeOff,
  Settings, Trash2, Pencil, RefreshCw, ShieldCheck, FileCheck, FileText, UserCircle, Users, Building2,
  Landmark, CreditCard, Wallet, DollarSign, Globe, Activity, BarChart3, TrendingUp,
  ArrowUpCircle, ArrowDownCircle, PlusCircle, MapPin, Clock, Calendar, Mail, Phone,
  Smartphone, Monitor, QrCode, Fingerprint, ScanFace, Sparkles, Star, MessageSquare,
  ShoppingBag, Home, Server, CloudUpload, PiggyBank, Download, HelpCircle, ArrowRightLeft,
  ArrowUpRight, ArrowDownLeft, Loader2, LogOut, Camera, Wifi, Briefcase, GripHorizontal,
  Share2, Scale, Clipboard, Trophy, Zap, Network, BadgeCheck, Sun, Moon, LifeBuoy, Banknote,
  Lightbulb, Package, Tv, Satellite, Box, Ticket, Wrench, Puzzle, Heart, Layers, Code,
  Award, Truck, User, Map, List, Crosshair, Shield, Scan, Terminal, Filter,
  Gift, Leaf, Receipt, Paperclip, Flame, Flag, ThumbsUp, Cloud, CloudRain, CloudSnow, CloudLightning, Wind,
  ExternalLink, Link, Copy, Megaphone, Film, Bookmark, Printer, FileSpreadsheet, Send
} from 'lucide-react';

// --- General UI & Cohesive Banking Icon System (Mapped to Lucide with uniform stroke geometry) ---
export const BookmarkIcon = Bookmark;
export const FilmIcon = Film;
export const MenuIcon = Menu;
export const BellIcon = Bell;
export const XIcon = X;
export const SearchIcon = Search;
export const ChevronRightIcon = ChevronRight;
export const ChevronLeftIcon = ChevronLeft;
export const ChevronDownIcon = ChevronDown;
export const ArrowRightIcon = ArrowRight;
export const ArrowLeftIcon = ArrowLeft;
export const PlusIcon = Plus;
export const MinusIcon = Minus;
export const CheckCircleIcon = CheckCircle2;
export const XCircleIcon = XCircle;
export const ExclamationCircleIcon = AlertCircle;
export const ExclamationTriangleIcon = AlertTriangle;
export const AlertTriangleIcon = AlertTriangle;
export const InfoIcon = Info;
export const LockClosedIcon = Lock;
export const MegaphoneIcon = Megaphone;
export const EyeIcon = Eye;
export const EyeSlashIcon = EyeOff;
export const CogIcon = Settings;
export const TrashIcon = Trash2;
export const PencilIcon = Pencil;
export const ArrowPathIcon = RefreshCw;
export const ShieldCheckIcon = ShieldCheck;
export const DocumentCheckIcon = FileCheck;
export const DocumentTextIcon = FileText;
export const UserCircleIcon = UserCircle;
export const UsersIcon = Users;
export const BuildingOfficeIcon = Building2;
export const BankIcon = Landmark;
export const CreditCardIcon = CreditCard;
export const WalletIcon = Wallet;
export const CurrencyDollarIcon = DollarSign;
export const GlobeAmericasIcon = Globe;
export const ActivityIcon = Activity;
export const ChartBarIcon = BarChart3;
export const TrendingUpIcon = TrendingUp;
export const ArrowUpCircleIcon = ArrowUpCircle;
export const ArrowDownCircleIcon = ArrowDownCircle;
export const PlusCircleIcon = PlusCircle;
export const MapPinIcon = MapPin;
export const ClockIcon = Clock;
export const CalendarDaysIcon = Calendar;
export const EnvelopeIcon = Mail;
export const PhoneIcon = Phone;
export const DevicePhoneMobileIcon = Smartphone;
export const ComputerDesktopIcon = Monitor;
export const QrCodeIcon = QrCode;
export const FingerprintIcon = Fingerprint;
export const FaceIdIcon = ScanFace;
export const SparklesIcon = Sparkles;
export const StarIcon = Star;
export const ChatBubbleLeftRightIcon = MessageSquare;
export const MessageSquareIcon = MessageSquare;
export const ShoppingBagIcon = ShoppingBag;
export const HomeIcon = Home;
export const ServerIcon = Server;
export const CloudArrowUpIcon = CloudUpload;
export const PiggyBankIcon = PiggyBank;
export const ArrowDownTrayIcon = Download;
export const QuestionMarkCircleIcon = HelpCircle;
export const ArrowsRightLeftIcon = ArrowRightLeft;
export const WithdrawIcon = ArrowUpRight;
export const DepositIcon = ArrowDownLeft;
export const SpinnerIcon = Loader2;
export const LogoutIcon = LogOut;
export const CameraIcon = Camera;
export const WifiIcon = Wifi;
export const BriefcaseIcon = Briefcase;
export const KeypadIcon = GripHorizontal;
export const ShareIcon = Share2;
export const ScaleIcon = Scale;
export const ClipboardDocumentIcon = Clipboard;
export const LinkIcon = Link;
export const CopyIcon = Copy;
export const TrophyIcon = Trophy;
export const ZapIcon = Zap;
export const NetworkIcon = Network;
export const VerifiedBadgeIcon = BadgeCheck;
export const SunIcon = Sun;
export const MoonIcon = Moon;
export const LifebuoyIcon = LifeBuoy;
export const CashIcon = Banknote;
export const LightBulbIcon = Lightbulb;
export const LightningBoltIcon = Zap;
export const PackageIcon = Package;
export const TvIcon = Tv;
export const SatelliteDishIcon = Satellite;
export const CubeTransparentIcon = Box;
export const AirplaneTicketIcon = Ticket;
export const WrenchScrewdriverIcon = Wrench;
export const PuzzlePieceIcon = Puzzle;
export const HeartIcon = Heart;
export const LayersIcon = Layers;
export const CodeBracketIcon = Code;
export const CertificateIcon = Award;
export const ArrowLongRightIcon = ArrowRight;
export { Truck };
export { User };
export const MapIcon = Map;
export const ListBulletIcon = List;
export const CrosshairsIcon = Crosshair;
export const ReCaptchaIcon = ({ className = 'w-8 h-8' }: { className?: string }) => (
    <svg viewBox="0 0 64 64" className={className} xmlns="http://www.w3.org/2000/svg" aria-label="Google reCAPTCHA">
        <path
            d="M32 10c10.1 0 18.6 6.8 21.2 16H45l11 11 1-14-4.2 3.2C49.7 15.2 41.6 8 32 8c-7.5 0-14.2 3.4-18.6 8.8l5.2 4.3C21.8 17.3 26.6 14 32 14z"
            fill="#1C3AA9"
        />
        <path
            d="M54 32c0 10.1-6.8 18.6-16 21.2V45L27 56l14 1-3.2-4.2C48.8 49.7 56 41.6 56 32c0-2.7-.5-5.3-1.4-7.7l-5.7 3.1c.7 1.5 1.1 3 1.1 4.6z"
            fill="#4285F4"
        />
        <path
            d="M10 32c0-4.9 1.6-9.4 4.3-13L9 14.4C5.4 19.3 3.2 25.4 3.2 32c0 12.1 7.6 22.4 18.3 26.4l2.1-6.2C15.7 49.2 10 41.3 10 32z"
            fill="#ABABAB"
        />
    </svg>
);

export const GoogleIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
    <svg viewBox="0 0 24 24" className={className} xmlns="http://www.w3.org/2000/svg" aria-label="Google">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
);
export const ViewfinderIcon = Scan;
export { Terminal };
export const FunnelIcon = Filter;
export const GiftIcon = Gift;
export const BoltIcon = Zap;
export const LeafIcon = Leaf;
export const ReceiptIcon = Receipt;
export const PaperClipIcon = Paperclip;
export const FlameIcon = Flame;
export const FlagIcon = Flag;
export const HandThumbUpIcon = ThumbsUp;
export { ExternalLink };
export const PrinterIcon = Printer;
export const PrintIcon = Printer;
export const FileSpreadsheetIcon = FileSpreadsheet;
export const SendPaymentIcon = Send;

// Semantic Banking Icon System Aliases (Consistent 24x24 ViewBox & Stroke Proportions)
export const AccountIcon = Landmark;
export const TransferIcon = ArrowRightLeft;
export const PaymentIcon = Banknote;
export const CardIcon = CreditCard;
export const TransactionIcon = Activity;
export const BeneficiaryIcon = Users;
export const BillIcon = Receipt;
export const StatementIcon = FileText;
export const NotificationIcon = Bell;
export const SecurityIcon = ShieldCheck;
export const SettingsIcon = Settings;
export const ProfileIcon = UserCircle;
export const SupportIcon = LifeBuoy;
export const FilterIcon = Filter;
export const DownloadIcon = Download;
export const ExportIcon = Download;
export const VerificationIcon = BadgeCheck;
export const SuccessStateIcon = CheckCircle2;
export const ErrorStateIcon = XCircle;
export const WarningStateIcon = AlertTriangle;

export const CheckChequeIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <line x1="6" y1="9" x2="11" y2="9" />
        <line x1="15" y1="9" x2="18" y2="9" />
        <line x1="6" y1="13" x2="13" y2="13" />
        <path d="M15 14.5c.7-.8 1.5-.8 2.2 0 .6.7 1.3.7 1.8-.2" />
        <line x1="6" y1="16.5" x2="10" y2="16.5" strokeDasharray="1.5 1.5" />
    </svg>
);

// Weather Icons
export const CloudIcon = Cloud;
export const CloudRainIcon = CloudRain;
export const CloudSnowIcon = CloudSnow;
export const CloudLightningIcon = CloudLightning;
export const WindIcon = Wind;

// --- Aliases for Backward Compatibility ---
export const UserGroupIcon = Users;
export const Cog8ToothIcon = Settings;
export const GlobeAltIcon = Globe;
export const RefreshCwIcon = RefreshCw;
export const MailIcon = Mail;
export const TransportIcon = Truck;
export const FoodDrinkIcon = CoffeeIcon;
export const EntertainmentIcon = Ticket;

// --- Helper Icons (Internal use only) ---
function CoffeeIcon({ className }: { className?: string }) {
    return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M17 8h1a4 4 0 1 1 0 8h-1" /><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" /><line x1="6" x2="6" y1="2" y2="4" /><line x1="10" x2="10" y1="2" y2="4" /><line x1="14" x2="14" y1="2" y2="4" /></svg>;
}

export const SearchCode: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
    </svg>
);

// --- Custom / Brand Icons ---

export interface FirstPacificLogoProps {
    className?: string;
    variant?: 'premium' | 'standard' | 'modern';
    includeBackground?: boolean;
    celebrationHoliday?: HolidayId | null;
    disableSeasonalAccent?: boolean;
}

const renderLogoSeasonalOrnament = (holiday: HolidayId, uid: string) => {
    switch (holiday) {
        case 'christmas':
            return (
                <g aria-hidden="true">
                    {/* Santa Cap tilted on upper-left crest */}
                    <g transform="translate(-4, -9) rotate(-14 34 26)">
                        <path
                            d="M12 29 C16 10, 34 2, 54 11 C48 16, 44 21, 46 27 Z"
                            fill={`url(#santaCap-${uid})`}
                            stroke="#7F1D1D"
                            strokeWidth="1.2"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M52 10 C57 12, 59 17, 56 22 C52 20, 48 17, 46 15 Z"
                            fill="#B91C1C"
                        />
                        {/* White fur brim */}
                        <rect
                            x="9"
                            y="24"
                            width="40"
                            height="9"
                            rx="4.5"
                            fill="#FFFFFF"
                            stroke="#E2E8F0"
                            strokeWidth="1"
                        />
                        {/* White pom-pom */}
                        <circle
                            cx="57"
                            cy="21"
                            r="5.2"
                            fill="#FFFFFF"
                            stroke="#CBD5E1"
                            strokeWidth="0.9"
                        />
                    </g>
                    {/* Miniature Wrapped Christmas Gift Box at lower-right */}
                    <g transform="translate(69, 68)">
                        <rect
                            x="2"
                            y="8"
                            width="26"
                            height="21"
                            rx="3"
                            fill="#047857"
                            stroke="#064E3B"
                            strokeWidth="1.2"
                        />
                        <rect
                            x="0.5"
                            y="4.5"
                            width="29"
                            height="5.5"
                            rx="2"
                            fill="#DC2626"
                            stroke="#7F1D1D"
                            strokeWidth="1"
                        />
                        {/* Gold Ribbon Cross */}
                        <rect x="13" y="4.5" width="4" height="24.5" fill="#FBBF24" />
                        <rect x="2" y="16" width="26" height="3.5" fill="#FBBF24" />
                        {/* Ribbon Bow */}
                        <path
                            d="M15 4.8 C10 0, 5 2, 9 5.5 Z M15 4.8 C20 0, 25 2, 21 5.5 Z"
                            fill="#FDE047"
                            stroke="#D97706"
                            strokeWidth="0.8"
                        />
                    </g>
                </g>
            );
        case 'new_year':
            return (
                <g aria-hidden="true">
                    {/* Radiant Golden Starburst Crown at top-right */}
                    <g transform="translate(68, -4)">
                        <path
                            d="M16 0 L19.5 11.5 L31 15 L19.5 18.5 L16 30 L12.5 18.5 L1 15 L12.5 11.5 Z"
                            fill="#FBBF24"
                            stroke="#FFFFFF"
                            strokeWidth="0.9"
                        />
                        <circle cx="4" cy="6" r="2.2" fill="#38BDF8" />
                        <circle cx="28" cy="25" r="2" fill="#FDE047" />
                    </g>
                    <g transform="translate(4, 72)">
                        <path d="M10 0 L12.2 6.8 L19 9 L12.2 11.2 L10 18 L7.8 11.2 L1 9 L7.8 6.8 Z" fill="#FDE047" />
                    </g>
                </g>
            );
        case 'valentines':
            return (
                <g aria-hidden="true">
                    {/* Lover's Day Rose-Gold & Crimson Heart Seal */}
                    <g transform="translate(69, -4)">
                        <path
                            d="M15 26 C15 26 2 17.5 2 9.5 C2 5.2 5.4 2 9.5 2 C12.1 2 14.3 3.4 15 5.4 C15.7 3.4 17.9 2 20.5 2 C24.6 2 28 5.2 28 9.5 C28 17.5 15 26 15 26 Z"
                            fill="#E11D48"
                            stroke="#FFF1F2"
                            strokeWidth="1.4"
                        />
                        <path
                            d="M8.5 7.5 C7.5 8.5 7 10 7.2 11.5"
                            stroke="#FDA4AF"
                            strokeWidth="1.3"
                            strokeLinecap="round"
                            fill="none"
                        />
                    </g>
                    <g transform="translate(75, 76)">
                        <path
                            d="M10 17 C10 17 2 11.5 2 6.3 C2 3.6 4.2 1.5 6.8 1.5 C8.5 1.5 9.6 2.4 10 3.6 C10.4 2.4 11.5 1.5 13.2 1.5 C15.8 1.5 18 3.6 18 6.3 C18 11.5 10 17 10 17 Z"
                            fill="#F43F5E"
                            stroke="#FFFFFF"
                            strokeWidth="1"
                        />
                    </g>
                </g>
            );
        case 'easter':
            return (
                <g aria-hidden="true">
                    {/* Painted Spring Easter Egg & Blossom Accent */}
                    <g transform="translate(70, 68)">
                        <ellipse
                            cx="13"
                            cy="15"
                            rx="10.5"
                            ry="13.5"
                            fill="#10B981"
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                        />
                        <path d="M4 13 Q9 10 13 13 T22 13" stroke="#FDE047" strokeWidth="1.8" fill="none" />
                        <path d="M4.5 19 Q9 22 13 19 T21.5 19" stroke="#FBCFE8" strokeWidth="1.6" fill="none" />
                        <circle cx="13" cy="8.5" r="1.6" fill="#FEF08A" />
                    </g>
                    <g transform="translate(-2, 0)">
                        <circle cx="14" cy="14" r="5" fill="#FDE047" stroke="#047857" strokeWidth="1.2" />
                        <circle cx="8" cy="18" r="3" fill="#A7F3D0" />
                    </g>
                </g>
            );
        case 'thanksgiving':
            return (
                <g aria-hidden="true">
                    {/* Warm Harvest Crest */}
                    <g transform="translate(71, 69)">
                        <circle cx="13" cy="13" r="11" fill="#B45309" stroke="#FDE68A" strokeWidth="1.3" />
                        <path d="M13 5 L16 11 L21 10 L17 15 L19 20 L13 17 L7 20 L9 15 L5 10 L10 11 Z" fill="#FDE68A" />
                    </g>
                </g>
            );
        case 'independence':
            return (
                <g aria-hidden="true">
                    <g transform="translate(70, -2)">
                        <path
                            d="M14 1 L17.4 8.5 L25.6 9.5 L19.5 15 L21.1 23 L14 19 L6.9 23 L8.5 15 L2.4 9.5 L10.6 8.5 Z"
                            fill="#DC2626"
                            stroke="#FFFFFF"
                            strokeWidth="1.2"
                        />
                    </g>
                </g>
            );
        case 'womens_day':
            return (
                <g aria-hidden="true">
                    <g transform="translate(71, -2)">
                        <circle cx="13" cy="13" r="11" fill="#7C3AED" stroke="#FDE68A" strokeWidth="1.2" />
                        <circle cx="13" cy="10.5" r="4.2" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
                        <path d="M13 14.8 V20 M10.2 17.6 H15.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
                    </g>
                </g>
            );
        case 'halloween':
            return (
                <g aria-hidden="true">
                    <g transform="translate(70, 68)">
                        <ellipse cx="14" cy="15" rx="11.5" ry="9.5" fill="#EA580C" stroke="#431407" strokeWidth="1.2" />
                        <rect x="12.5" y="2.5" width="3" height="4.5" rx="1" fill="#15803D" />
                        <path d="M9 12 L11.5 14 L8.5 15 Z M19 12 L16.5 14 L19.5 15 Z M10 18 Q14 21 18 18" fill="#FEF08A" />
                    </g>
                </g>
            );
        default:
            return null;
    }
};

export const FirstPacificLogo = ({
    className = "w-10 h-10",
    variant = "premium",
    includeBackground = true,
    celebrationHoliday,
    disableSeasonalAccent = false
}: FirstPacificLogoProps) => {
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    const [globalHoliday, setGlobalHoliday] = useState<HolidayId>(() => getGlobalCelebrationLogoHoliday());

    useEffect(() => {
        setGlobalHoliday(getGlobalCelebrationLogoHoliday());
        return subscribeGlobalCelebrationLogo(setGlobalHoliday);
    }, []);

    const activeHoliday: HolidayId = disableSeasonalAccent
        ? 'none'
        : celebrationHoliday !== undefined && celebrationHoliday !== null
        ? celebrationHoliday
        : globalHoliday;

    const hasOrnament = activeHoliday !== 'none';
    const viewBox = hasOrnament ? "-8 -12 118 118" : "0 0 100 100";

    return (
        <svg viewBox={viewBox} fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} overflow-visible`}>
            <defs>
                {/* Royal Navy Blue background gradient */}
                <radialGradient id={`navyBG-${uid}`} cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                    <stop offset="0%" stopColor="#0B1528" />
                    <stop offset="70%" stopColor="#060B16" />
                    <stop offset="100%" stopColor="#03060E" />
                </radialGradient>
                
                {/* Premium Gold gradients */}
                <linearGradient id={`goldLeft-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#BE9648" />
                    <stop offset="30%" stopColor="#F3E5AB" />
                    <stop offset="70%" stopColor="#9A7A35" />
                    <stop offset="100%" stopColor="#5E481D" />
                </linearGradient>
                <linearGradient id={`goldRight-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFF4D0" />
                    <stop offset="35%" stopColor="#D4AF37" />
                    <stop offset="70%" stopColor="#AA7C11" />
                    <stop offset="100%" stopColor="#896008" />
                </linearGradient>
                <linearGradient id={`goldCore-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#AA7C11" />
                    <stop offset="50%" stopColor="#FFF4D0" />
                    <stop offset="100%" stopColor="#FFFFFF" />
                </linearGradient>
                <linearGradient id={`goldGlow-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F3E5AB" stopOpacity="0.3" />
                    <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.05" />
                    <stop offset="100%" stopColor="#040814" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`waveGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#AA7C11" stopOpacity="0.1" />
                    <stop offset="50%" stopColor="#FFF4D0" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#AA7C11" stopOpacity="0.1" />
                </linearGradient>
                <linearGradient id={`santaCap-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#EF4444" />
                    <stop offset="65%" stopColor="#DC2626" />
                    <stop offset="100%" stopColor="#991B1B" />
                </linearGradient>
            </defs>

            {/* Optional luxury navy blue circular container with gold-glowing border */}
            {includeBackground && (
                <>
                    <circle cx="50" cy="50" r="48" fill={`url(#navyBG-${uid})`} stroke={`url(#goldRight-${uid})`} strokeWidth="1.5" />
                    <circle cx="50" cy="50" r="44" stroke={`url(#goldLeft-${uid})`} strokeWidth="0.5" strokeDasharray="2 2" opacity="0.4" />
                </>
            )}

            {/* --- PREMIUM VARIANT (Prestige global navigation layout) --- */}
            {variant === 'premium' && (
                <g>
                    {/* Compass starburst axis lines */}
                    <line x1="50" y1="15" x2="50" y2="85" stroke={`url(#goldRight-${uid})`} strokeWidth="0.5" opacity="0.35" />
                    <line x1="15" y1="50" x2="85" y2="50" stroke={`url(#goldRight-${uid})`} strokeWidth="0.5" opacity="0.35" />
                    
                    {/* Concentric Pacific orbital grid circles */}
                    <circle cx="50" cy="50" r="38" stroke={`url(#goldLeft-${uid})`} strokeWidth="0.5" strokeDasharray="4 4" opacity="0.4" />
                    <circle cx="50" cy="50" r="30" stroke={`url(#goldRight-${uid})`} strokeWidth="0.75" opacity="0.25" />
                    
                    {/* Left half facet */}
                    <path d="M50 20 L22 82 L50 67 Z" fill={`url(#goldLeft-${uid})`} />
                    {/* Right half facet */}
                    <path d="M50 20 L78 82 L50 67 Z" fill={`url(#goldRight-${uid})`} />
                    
                    {/* Spine highlight keel line */}
                    <path d="M50 20 L50 67" stroke="#FFF4D0" strokeWidth="1" strokeLinecap="round" opacity="0.55" />
                    
                    {/* Starburst/apex core accent */}
                    <path d="M50 32 L53 38 L50 44 L47 38 Z" fill={`url(#goldCore-${uid})`} />
                    
                    {/* Subtle waves at the bottom (representing 'Pacific') */}
                    <path d="M28 78 Q39 74 50 78 T72 78" stroke={`url(#waveGold-${uid})`} strokeWidth="1.2" fill="none" opacity="0.5" />
                    <path d="M34 82 Q42 79 50 82 T66 82" stroke={`url(#waveGold-${uid})`} strokeWidth="0.8" fill="none" opacity="0.3" />
                </g>
            )}

            {/* --- STANDARD VARIANT (Clean 3D gold faceted chevron) --- */}
            {variant === 'standard' && (
                <g>
                    {/* Subtle backing glow */}
                    <circle cx="50" cy="50" r="28" fill={`url(#goldGlow-${uid})`} opacity="0.5" />
                    
                    {/* Simple, pristine faceted geometric design */}
                    <path d="M50 15 L20 85 L50 68 Z" fill={`url(#goldLeft-${uid})`} />
                    <path d="M50 15 L80 85 L50 68 Z" fill={`url(#goldRight-${uid})`} />
                    
                    {/* Center crease line */}
                    <line x1="50" y1="15" x2="50" y2="68" stroke="#FFEFA6" strokeWidth="1" opacity="0.4" />
                    
                    {/* Central diamond starburst */}
                    <path d="M50 30 L53.5 37 L50 44 L46.5 37 Z" fill={`url(#goldCore-${uid})`} />
                </g>
            )}

            {/* --- ULTRA-MODERN VARIANT (Sleek minimalist linear currents and waveforms) --- */}
            {variant === 'modern' && (
                <g>
                    {/* Modern geometric framing */}
                    <polygon points="50,14 83,72 50,62" stroke={`url(#goldRight-${uid})`} strokeWidth="1" opacity="0.2" fill="none" />
                    <polygon points="50,14 17,72 50,62" stroke={`url(#goldLeft-${uid})`} strokeWidth="1" opacity="0.2" fill="none" />
                    
                    {/* Tech wave lines underneath */}
                    <path d="M20 60 C30 52, 40 68, 50 60 C60 52, 70 68, 80 60" stroke={`url(#waveGold-${uid})`} strokeWidth="0.8" strokeDasharray="1 1" fill="none" opacity="0.5" />

                    {/* Minimalist modern gold chevron facets */}
                    <path d="M50 18 L24 78 L50 64 Z" fill={`url(#goldLeft-${uid})`} />
                    <path d="M50 18 L76 78 L50 64 Z" fill={`url(#goldRight-${uid})`} />
                    
                    {/* Pure vertical keel element with gold shine */}
                    <path d="M50 18 L50 64" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
                    
                    {/* Tech dot indicator in center clearance */}
                    <circle cx="50" cy="35" r="2.5" fill="#FFFFFF" />
                    <circle cx="50" cy="35" r="5" stroke="#FFF4D0" strokeWidth="0.5" opacity="0.8" />
                </g>
            )}

            {hasOrnament && renderLogoSeasonalOrnament(activeHoliday, uid)}
        </svg>
    );
};

// Alias for backward compatibility during refactor, but using new design
export const PremiumReservedBankLogo = FirstPacificLogo;

// Official Visa Brand Wordmark (Unclipped, crisp geometric paths)
export const VisaIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 60 20" className={className} xmlns="http://www.w3.org/2000/svg" fill="none" aria-label="Visa">
        <defs>
            <linearGradient id="visaBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1A1F71" />
                <stop offset="100%" stopColor="#1434CB" />
            </linearGradient>
            <linearGradient id="visaGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FAA61A" />
                <stop offset="100%" stopColor="#F79E1B" />
            </linearGradient>
        </defs>
        <path d="M23.1 2.2L19.4 17.8H15.8L19.5 2.2H23.1Z" fill="url(#visaBlueGrad)" />
        <path d="M39.9 2.6C39.2 2.3 38 2 36.6 2C33 2 30.5 3.9 30.5 6.6C30.5 8.6 32.3 9.7 33.7 10.4C35.1 11.1 35.6 11.5 35.6 12.1C35.6 13.1 34.4 13.5 33.3 13.5C31.8 13.5 31 13.3 29.7 12.7L29.2 12.5L28.7 15.8C29.6 16.2 31.3 16.6 33 16.6C36.8 16.6 39.3 14.7 39.3 11.8C39.3 10.2 38.4 9 36.3 8C35.1 7.4 34.3 7 34.3 6.3C34.3 5.8 34.9 5.2 36.3 5.2C37.5 5.2 38.4 5.4 39 5.7L39.4 5.9L39.9 2.6Z" fill="url(#visaBlueGrad)" />
        <path d="M49.1 2.2H46.3C45.4 2.2 44.8 2.5 44.4 3.4L39 16.3H42.8L43.5 14.2H48.1L48.5 16.3H51.9L49.1 2.2ZM44.6 11.4C44.9 10.6 46 7.5 46 7.5C46 7.5 46.3 6.7 46.5 6.2L46.7 7.4C46.7 7.4 47.4 10.6 47.5 11.4H44.6Z" fill="url(#visaBlueGrad)" />
        <path d="M12.9 2.2L9.4 12.8L9 10.9C8.3 8.6 6.2 6.1 3.8 4.9L7.1 17.8H10.9L16.6 2.2H12.9Z" fill="url(#visaBlueGrad)" />
        <path d="M6.1 2.2H0.3L0.2 2.5C4.7 3.7 7.7 6.5 8.9 9.8L7.6 3.5C7.4 2.6 6.8 2.2 6.1 2.2Z" fill="url(#visaGoldGrad)" />
    </svg>
);

// Official American Express Brand Emblem
export const AmexIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 40 24" className={className} xmlns="http://www.w3.org/2000/svg" aria-label="American Express">
        <defs>
            <linearGradient id="amexBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#016FD0" />
                <stop offset="100%" stopColor="#0052A3" />
            </linearGradient>
        </defs>
        <rect width="40" height="24" rx="4" fill="url(#amexBgGrad)" />
        <rect x="1.5" y="1.5" width="37" height="21" rx="2.8" fill="none" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="0.7" />
        <text
            x="20"
            y="15.2"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9.5"
            fontWeight="900"
            fontFamily="Inter, system-ui, sans-serif"
            letterSpacing="0.8"
        >
            AMEX
        </text>
    </svg>
);

// Official Mastercard Brand Emblem
export const MastercardIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 36 22" className={className} xmlns="http://www.w3.org/2000/svg" aria-label="Mastercard">
        <circle cx="13" cy="11" r="9.2" fill="#EB001B" />
        <circle cx="23" cy="11" r="9.2" fill="#F79E1B" />
        <path d="M18 3.76A9.2 9.2 0 0 0 14.3 11A9.2 9.2 0 0 0 18 18.24A9.2 9.2 0 0 0 21.7 11A9.2 9.2 0 0 0 18 3.76Z" fill="#FF5F00" />
    </svg>
);

export const AppleIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.68-.83 1.14-1.98 1.01-3.13-.98.04-2.17.65-2.87 1.48-.62.72-1.17 1.89-1.02 3.01 1.1.08 2.2-.54 2.88-1.36z" />
    </svg>
);

export const GooglePlayIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M3.61 1.814L13.793 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.335V3.149c0-.517.224-.987.61-1.335z" fill="#4285F4" />
        <path d="M17.213 8.58L13.793 12l3.42 3.42 3.86-2.194c.96-.545.96-1.907 0-2.452l-3.86-2.194z" fill="#FBBC04" />
        <path d="M3.61 22.186L13.793 12l3.42 3.42-11.902 6.764a1.72 1.72 0 0 1-1.701.002z" fill="#EA4335" />
        <path d="M3.61 1.814a1.72 1.72 0 0 1 1.701.002l11.902 6.764L13.793 12 3.61 1.814z" fill="#34A853" />
    </svg>
);

// High-Fidelity Luxurious 3D EMV Smart Chip with Golden contact lines and textured pathways
export const EmvChipIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 40 30" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
        <defs>
            <linearGradient id="chipGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFE082" />
                <stop offset="30%" stopColor="#FFD54F" />
                <stop offset="70%" stopColor="#FFC107" />
                <stop offset="100%" stopColor="#FFA000" />
            </linearGradient>
            <linearGradient id="chipPathways" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#5D4037" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#3E2723" stopOpacity="0.9" />
            </linearGradient>
        </defs>
        <rect width="40" height="30" rx="5" fill="url(#chipGoldGrad)" stroke="#C59B27" strokeWidth="0.8" />
        <rect x="1.5" y="1.5" width="37" height="27" rx="3.5" fill="none" stroke="#FFF" strokeWidth="0.5" strokeOpacity="0.3" />
        
        {/* Core circuitry lanes */}
        <rect x="6" y="5" width="28" height="20" rx="2" fill="none" stroke="url(#chipPathways)" strokeWidth="1" />
        <line x1="20" y1="5" x2="20" y2="25" stroke="url(#chipPathways)" strokeWidth="1" />
        <line x1="6" y1="15" x2="34" y2="15" stroke="url(#chipPathways)" strokeWidth="1" />
        
        <path d="M 12 5 L 12 11 L 6 11 M 12 25 L 12 19 L 6 19" stroke="url(#chipPathways)" strokeWidth="1" />
        <path d="M 28 5 L 28 11 L 34 11 M 28 25 L 28 19 L 34 19" stroke="url(#chipPathways)" strokeWidth="1" />
        
        {/* Silicon central core cap */}
        <circle cx="20" cy="15" r="4.5" fill="url(#chipGoldGrad)" stroke="url(#chipPathways)" strokeWidth="1" />
        <circle cx="16.5" cy="15" r="0.5" fill="#3D2622" />
        <circle cx="23.5" cy="15" r="0.5" fill="#3D2622" />
        <circle cx="20" cy="11.5" r="0.5" fill="#3D2622" />
        <circle cx="20" cy="18.5" r="0.5" fill="#3D2622" />
    </svg>
);

// High Realism Stacked Cards Apple Wallet Pass Icon
export const AppleWalletIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
        <defs>
            <linearGradient id="walletGoldNeon" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFE259" />
                <stop offset="100%" stopColor="#FFA751" />
            </linearGradient>
            <linearGradient id="walletBlueNeon" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00F2FE" />
                <stop offset="100%" stopColor="#4FACFE" />
            </linearGradient>
            <linearGradient id="walletCarbonDark" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#141E30" />
                <stop offset="100%" stopColor="#243B55" />
            </linearGradient>
        </defs>
        {/* Dynamic stacked structure */}
        <rect x="8" y="4" width="18" height="18" rx="2" fill="url(#walletBlueNeon)" opacity="0.6" transform="rotate(-6 17 13)" />
        <rect x="7" y="6" width="20" height="18" rx="3" fill="url(#walletGoldNeon)" opacity="0.8" transform="rotate(-3 17 15)" />
        <rect x="5" y="10" width="22" height="17" rx="3.5" fill="url(#walletCarbonDark)" stroke="#ffffff" strokeOpacity="0.2" strokeWidth="0.8" />
        
        {/* Mini details for realism */}
        <rect x="5" y="13" width="22" height="2.5" fill="#000" opacity="0.4" />
        <rect x="8" y="18" width="3.5" height="2.5" rx="0.4" fill="#FFE082" />
        <path d="M 19.5 18 A 1 1 0 0 1 19.5 19.5 M 21 16.5 A 2 2 0 0 1 21 21 M 22.5 15 A 3.2 3.2 0 0 1 22.5 22.5" stroke="#FFF" strokeWidth="0.8" strokeLinecap="round" />
    </svg>
);

export const IdentificationIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-1.294-1.54 6.721 6.721 0 01-1.294 1.54c-1.006.87-2.303 1.289-3.706 1.289h-.75v-1.15c0-1.63 1.153-3.1 2.809-3.414 1.206-.23 2.128-1.258 2.128-2.51v-.53a2.625 2.625 0 00-5.25 0v.53c0 1.252.922 2.28 2.128 2.51 1.656.314 2.809 1.785 2.809 3.414v1.15h-.75c-1.403 0-2.7-.419-3.706-1.289z" />
    </svg>
);

export const XSocialIcon = ({ className }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>;
export const LinkedInIcon = ({ className }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>;
export const InstagramIcon = ({ className }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>;

// Official FDIC Insured Medal Icon
export const FdicIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 48 48" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
        <defs>
            <linearGradient id="fdicGoldCircle" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F3E1C5" />
                <stop offset="50%" stopColor="#D5B065" />
                <stop offset="100%" stopColor="#9E7B35" />
            </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="22" fill="#0C2540" stroke="url(#fdicGoldCircle)" strokeWidth="2.5" />
        <circle cx="24" cy="24" r="19" fill="none" stroke="#FFF" strokeWidth="0.6" strokeOpacity="0.25" />
        
        {/* Federal Ribbon and Logo */}
        <path d="M 11 16 C 16 18.5 24 19 24 21 C 24 19 32 18.5 37 16" stroke="url(#fdicGoldCircle)" strokeWidth="1.5" strokeLinecap="round" />
        <text x="24" y="28" fontFamily="'Cinzel', 'Playfair Display', 'Inter', serif" fontSize="9.5" fontWeight="900" fill="url(#fdicGoldCircle)" textAnchor="middle" letterSpacing="0.6px">FDIC</text>
        <text x="24" y="35" fontFamily="'Inter', sans-serif" fontSize="3.8" fontWeight="800" fill="#FFF" textAnchor="middle" letterSpacing="1.2px" fillOpacity="0.75">INSURED</text>
    </svg>
);

// Official Equal Housing Lender Shield/Badge Icon
export const EqualHousingLenderIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 48 48" className={className} xmlns="http://www.w3.org/2000/svg" fill="none">
        <defs>
            <linearGradient id="ehlGoldBadging" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F4D388" />
                <stop offset="100%" stopColor="#A07932" />
            </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="6" fill="#0A1D33" stroke="url(#ehlGoldBadging)" strokeWidth="2.5" />
        
        {/* Physical House framing with Equal sign inside */}
        <path d="M 9 27 L 24 12 L 39 27 H 33 V 38 H 15 V 27 Z" stroke="url(#ehlGoldBadging)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="18" y1="29.5" x2="30" y2="29.5" stroke="url(#ehlGoldBadging)" strokeWidth="3" strokeLinecap="round" />
        <line x1="18" y1="34" x2="30" y2="34" stroke="url(#ehlGoldBadging)" strokeWidth="3" strokeLinecap="round" />
        <text x="24" y="44" fontFamily="'Inter', sans-serif" fontSize="4.5" fontWeight="900" fill="url(#ehlGoldBadging)" textAnchor="middle" letterSpacing="0.4px">LENDER</text>
    </svg>
);

export const AnimatedCheckCircleIcon = CheckCircle2;

// --- Realism Cryptocurrency Official Icon System ---
// Multi-tier pipeline:
// 1. High-res 128px official cryptocurrency colored PNG badge (SpotHQ CDN)
// 2. Google Favicon V2 from official cryptocurrency domain
// 3. Official photorealistic SVG coin badge with metallic rim, radial gradients, and authentic glyphs

const CRYPTO_CONFIG: Record<string, { name: string; domain: string; color: string; altDomain?: string }> = {
    btc: { name: 'Bitcoin', domain: 'bitcoin.org', color: '#F7931A' },
    eth: { name: 'Ethereum', domain: 'ethereum.org', color: '#627EEA' },
    sol: { name: 'Solana', domain: 'solana.com', color: '#14F195' },
    ada: { name: 'Cardano', domain: 'cardano.org', color: '#0033AD' },
    dot: { name: 'Polkadot', domain: 'polkadot.network', color: '#E6007A' },
    avax: { name: 'Avalanche', domain: 'avax.network', color: '#E84142' },
    link: { name: 'Chainlink', domain: 'chain.link', color: '#375BD2' },
    bnb: { name: 'BNB', domain: 'binance.com', color: '#F0B90B' },
    trx: { name: 'TRON', domain: 'tron.network', color: '#EB0029' },
    xrp: { name: 'XRP', domain: 'ripple.com', color: '#23292F' },
    usdt: { name: 'Tether', domain: 'tether.to', color: '#26A17B' },
    usdc: { name: 'USD Coin', domain: 'circle.com', color: '#2775CA' },
    doge: { name: 'Dogecoin', domain: 'dogecoin.com', color: '#C2A633' },
    twt: { name: 'Trust Wallet', domain: 'trustwallet.com', color: '#3375BB' },
};

const renderCryptoVectorFallback = (sym: string, color: string, className = 'w-full h-full') => {
    switch (sym) {
        case 'btc':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#F7931A" />
                    <circle cx="16" cy="16" r="13.2" fill="none" stroke="#FFFFFF" strokeWidth="0.8" strokeOpacity="0.4" />
                    <path fill="#FFFFFF" d="M21.2 13.5c.3-2-1.2-3.1-3.3-3.8l.7-2.7-1.7-.4-.7 2.6c-.4-.1-.9-.2-1.3-.3l.7-2.7-1.7-.4-.7 2.7c-.4-.1-.7-.2-1.1-.2l-2.3-.6-.4 1.8s1.2.3 1.2.3c.7.2.8.6.8.9l-1.9 7.4c-.1.1-.2.1-.3 0l-.4-1-2.4.6.4 1.9c.1.3-.1.9-.8.7 0 0-1.2-.3-1.2-.3l-.8 1.9 2.1.5c.4.1.8.2 1.2.3l-.7 2.8 1.7.4.7-2.8c.5.1.9.2 1.3.3l-.7 2.7 1.7.4.7-2.8c2.8.5 4.9.3 5.8-2.2.7-2 .1-3.2-1.4-4 2.6-.4 3.2-1.8 2.8-3.9zm-5.1 5.6c-.5 2-3.8.9-4.9.6l.9-3.5c1.1.3 4.5.8 4 2.9zm.5-5.8c-.4 1.8-3.2.9-4.1.7l.8-3.3c.9.2 3.8.7 3.3 2.6z" />
                </svg>
            );
        case 'eth':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#627EEA" />
                    <g fill="#FFFFFF">
                        <polygon points="16,5 9.5,15.8 16,19.2 22.5,15.8" fillOpacity="0.95" />
                        <polygon points="16,5 16,19.2 22.5,15.8" fillOpacity="0.75" />
                        <polygon points="16,20.5 9.5,17.2 16,27 22.5,17.2" fillOpacity="0.95" />
                        <polygon points="16,20.5 16,27 22.5,17.2" fillOpacity="0.75" />
                        <polygon points="9.5,15.8 16,19.2 16,13.2" fillOpacity="0.5" />
                        <polygon points="22.5,15.8 16,19.2 16,13.2" fillOpacity="0.65" />
                    </g>
                </svg>
            );
        case 'sol':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <linearGradient id="solVectorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#14F195" />
                            <stop offset="50%" stopColor="#5B21B6" />
                            <stop offset="100%" stopColor="#9945FF" />
                        </linearGradient>
                    </defs>
                    <circle cx="16" cy="16" r="15" fill="url(#solVectorGrad)" />
                    <g fill="#FFFFFF">
                        <path d="M9 10.5h14l-2.8 3H6.2z" />
                        <path d="M6.2 14.5h14l2.8 3H9z" fillOpacity="0.9" />
                        <path d="M9 18.5h14l-2.8 3H6.2z" fillOpacity="0.8" />
                    </g>
                </svg>
            );
        case 'ada':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#0033AD" />
                    <circle cx="16" cy="16" r="4.2" fill="#FFFFFF" />
                    <circle cx="16" cy="8" r="1.6" fill="#FFFFFF" />
                    <circle cx="16" cy="24" r="1.6" fill="#FFFFFF" />
                    <circle cx="8" cy="16" r="1.6" fill="#FFFFFF" />
                    <circle cx="24" cy="16" r="1.6" fill="#FFFFFF" />
                    <circle cx="10.3" cy="10.3" r="1.3" fill="#FFFFFF" fillOpacity="0.75" />
                    <circle cx="21.7" cy="10.3" r="1.3" fill="#FFFFFF" fillOpacity="0.75" />
                    <circle cx="10.3" cy="21.7" r="1.3" fill="#FFFFFF" fillOpacity="0.75" />
                    <circle cx="21.7" cy="21.7" r="1.3" fill="#FFFFFF" fillOpacity="0.75" />
                </svg>
            );
        case 'dot':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#E6007A" />
                    <circle cx="16" cy="16" r="7.2" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
                    <circle cx="16" cy="16" r="2.2" fill="#FFFFFF" />
                    <circle cx="16" cy="7.2" r="1.8" fill="#FFFFFF" />
                    <circle cx="16" cy="24.8" r="1.8" fill="#FFFFFF" />
                </svg>
            );
        case 'avax':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#E84142" />
                    <path fill="#FFFFFF" d="M16 6.8l7.8 13.5c.4.8-.1 1.7-1 1.7h-3.4l-3.4-5.9-2.1 3.7h3.1l2.4 4.2h-6.8c-.9 0-1.4-.9-1-1.7L16 6.8z" />
                </svg>
            );
        case 'link':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#375BD2" />
                    <path fill="#FFFFFF" d="M16 7.5L8.5 11.8v8.6L16 24.7l7.5-4.3v-8.6L16 7.5zm4.8 11.4L16 21.6l-4.8-2.7v-5.6l4.8-2.7 4.8 2.7v5.6z" />
                </svg>
            );
        case 'bnb':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#F0B90B" />
                    <path fill="#FFFFFF" d="M16 7.5l3.2 3.2-3.2 3.2-3.2-3.2L16 7.5zm-5.7 5.7l3.2 3.2-3.2 3.2-3.2-3.2 3.2-3.2zm11.4 0l3.2 3.2-3.2 3.2-3.2-3.2 3.2-3.2zm-5.7 5.7l3.2 3.2-3.2 3.2-3.2-3.2 3.2-3.2zm0-4.6l2.3-2.3 2.3 2.3-2.3 2.3-2.3-2.3z" />
                </svg>
            );
        case 'trx':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#EB0029" />
                    <path fill="#FFFFFF" d="M7 8l17 3.5-12 14.5L7 8zm2.4 2.2l3.4 9.8 7.8-9.4-11.2-.4zm4.8 11.2l-1.8-5 9-1.9-7.2 6.9z" />
                </svg>
            );
        case 'xrp':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#23292F" />
                    <path fill="#FFFFFF" d="M23.5 8h2.3l-5.6 5.5-1.6-1.6L23.5 8zm-15 0h2.3l4.9 4.8-1.6 1.6L8.5 8zm5 16h-2.3l5.6-5.5 1.6 1.6L13.5 24zm10 0h-2.3l-4.9-4.8 1.6-1.6 5.6 5.5v.9z" />
                </svg>
            );
        case 'usdt':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#26A17B" />
                    <path fill="#FFFFFF" d="M17.5 14.2v-1.6h5.8V9.5H8.7v3.1h5.8v1.6c-4.8.2-8.5 1.1-8.5 2.2 0 1.2 4.1 2.2 9.2 2.2s9.2-1 9.2-2.2c0-1.1-3.7-2-8.4-2.2zm0 3.8c-3.8 0-6.8-.7-6.8-1.6s3-1.6 6.8-1.6 6.8.7 6.8 1.6-3 1.6-6.8 1.6zm0 1.2c4.3 0 7.8-.8 8.4-1.8v2.1c-.9 1.1-4.2 1.8-8.4 1.8s-7.5-.7-8.4-1.8v-2.1c.6 1 4.1 1.8 8.4 1.8z" />
                </svg>
            );
        case 'usdc':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#2775CA" />
                    <circle cx="16" cy="16" r="10.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeDasharray="14 3" />
                    <text x="16" y="21" fontFamily="Inter, sans-serif" fontSize="14" fontWeight="900" fill="#FFFFFF" textAnchor="middle">$</text>
                </svg>
            );
        case 'doge':
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill="#C2A633" />
                    <circle cx="16" cy="16" r="13" fill="none" stroke="#FFFFFF" strokeWidth="0.8" strokeOpacity="0.4" />
                    <text x="16" y="22" fontFamily="'Times New Roman', serif" fontSize="18" fontWeight="bold" fill="#FFFFFF" textAnchor="middle">Ð</text>
                </svg>
            );
        default:
            return (
                <svg viewBox="0 0 32 32" className={className} xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="16" r="15" fill={color || '#6366F1'} />
                    <text x="16" y="21" fontFamily="Inter, sans-serif" fontSize="11" fontWeight="900" fill="#FFFFFF" textAnchor="middle">
                        {(sym || 'C').toUpperCase().slice(0, 3)}
                    </text>
                </svg>
            );
    }
};

export const RealismCryptoIcon: React.FC<{
    symbol: string;
    name?: string;
    className?: string;
}> = ({ symbol = 'btc', name, className = 'w-7 h-7' }) => {
    const sym = (symbol || 'btc').toLowerCase().trim();
    const config = CRYPTO_CONFIG[sym] || { name: name || sym.toUpperCase(), domain: `${sym}.org`, color: '#6366F1' };

    // Multi-tier live image pipeline:
    // 1. SpotHQ high-resolution official cryptocurrency colored PNG badge (128x128)
    // 2. Google Favicon V2 from official cryptocurrency domain
    // 3. DuckDuckGo official site icon
    const sources = useMemo(() => [
        `https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/${sym}.png`,
        `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${config.domain}&size=128`,
        `https://icons.duckduckgo.com/ip3/${config.domain}.ico`
    ], [sym, config.domain]);

    const [srcIndex, setSrcIndex] = useState(0);
    const [isLoaded, setIsLoaded] = useState(false);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        setSrcIndex(0);
        setIsLoaded(false);
        setHasError(false);
    }, [sym]);

    const handleImgError = () => {
        if (srcIndex < sources.length - 1) {
            setSrcIndex(prev => prev + 1);
        } else {
            setHasError(true);
        }
    };

    return (
        <div className={`relative flex items-center justify-center shrink-0 overflow-hidden ${className}`} title={`${config.name} (${sym.toUpperCase()}) · Official Verified Asset`}>
            {!hasError && (
                <img
                    src={sources[srcIndex]}
                    alt={`${config.name} Official Icon`}
                    className={`w-full h-full object-contain rounded-full transition-all duration-300 ${
                        isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                    }`}
                    onLoad={() => setIsLoaded(true)}
                    onError={handleImgError}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                />
            )}
            {(!isLoaded || hasError) && (
                <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${
                    isLoaded && !hasError ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}>
                    {renderCryptoVectorFallback(sym, config.color, 'w-full h-full object-contain')}
                </div>
            )}
        </div>
    );
};

// Official Realism Crypto Exports mapped across entire app
export const BtcIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="btc" name="Bitcoin" className={className} />;
export const EthIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="eth" name="Ethereum" className={className} />;
export const SolIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="sol" name="Solana" className={className} />;
export const AdaIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="ada" name="Cardano" className={className} />;
export const DotIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="dot" name="Polkadot" className={className} />;
export const AvaxIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="avax" name="Avalanche" className={className} />;
export const LinkCryptoIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="link" name="Chainlink" className={className} />;
export const BnbIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="bnb" name="BNB" className={className} />;
export const TrxIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="trx" name="TRON" className={className} />;
export const XrpIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="xrp" name="Ripple" className={className} />;
export const UsdtIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="usdt" name="Tether" className={className} />;
export const UsdcIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="usdc" name="USD Coin" className={className} />;
export const DogeIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="doge" name="Dogecoin" className={className} />;
export const TwtIcon = ({ className }: { className?: string }) => <RealismCryptoIcon symbol="twt" name="Trust Wallet" className={className} />;
export const CryptoCoinIcon = RealismCryptoIcon;

export const OnfidoIcon = ShieldCheck;
export const StarIconFilled = ({ className }: { className?: string }) => (
    <Star className={className} fill="currentColor" />
);
export const StarbucksIcon = ({ className }: { className?: string }) => (
    <BrandLogo name="Starbucks" domain="starbucks.com" fallback={CoffeeIcon} className={className} />
);
export const UberIcon = ({ className }: { className?: string }) => (
    <BrandLogo name="Uber" domain="uber.com" fallback={Truck} className={className} />
);

// --- High-Fidelity 3D Modern Vector Bank Icons ---

// Chase Bank 3D Prism Octagon Logo
export const ChaseBank3DIcon = ({ className = "w-10 h-10" }: { className?: string }) => (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <defs>
            <linearGradient id="chaseBlue3D" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#117ACA" />
                <stop offset="50%" stopColor="#0B5299" />
                <stop offset="100%" stopColor="#052F5C" />
            </linearGradient>
            <linearGradient id="chaseGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#0284C7" stopOpacity="0.2" />
            </linearGradient>
            <filter id="chaseShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.4" />
            </filter>
        </defs>
        <circle cx="50" cy="50" r="46" fill="#0B132B" stroke="url(#chaseGlow)" strokeWidth="1.5" filter="url(#chaseShadow)" />
        <g transform="translate(18, 18) scale(0.64)">
            {/* 3D Octagonal Facets of Chase Logo */}
            <path d="M 50 10 L 90 10 L 90 40 L 60 40 Z" fill="url(#chaseBlue3D)" opacity="0.95" />
            <path d="M 90 50 L 90 90 L 60 90 L 60 60 Z" fill="url(#chaseBlue3D)" opacity="0.85" />
            <path d="M 50 90 L 10 90 L 10 60 L 40 60 Z" fill="url(#chaseBlue3D)" opacity="0.9" />
            <path d="M 10 50 L 10 10 L 40 10 L 40 40 Z" fill="url(#chaseBlue3D)" opacity="1" />
            <circle cx="50" cy="50" r="8" fill="#FFFFFF" opacity="0.9" />
        </g>
    </svg>
);

// Bank of America 3D Flag Ribbon Grid Logo
export const BofA3DIcon = ({ className = "w-10 h-10" }: { className?: string }) => (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <defs>
            <linearGradient id="bofaRed" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#9F1239" />
            </linearGradient>
            <linearGradient id="bofaBlue" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E40AF" />
                <stop offset="100%" stopColor="#1E1B4B" />
            </linearGradient>
        </defs>
        <rect width="100" height="100" rx="24" fill="#030712" stroke="#334155" strokeWidth="1.5" />
        <g transform="translate(15, 25) scale(0.7)">
            <rect x="10" y="10" width="12" height="30" rx="2" fill="url(#bofaRed)" />
            <rect x="26" y="10" width="12" height="30" rx="2" fill="url(#bofaBlue)" />
            <rect x="42" y="10" width="12" height="30" rx="2" fill="url(#bofaRed)" />
            <rect x="58" y="10" width="12" height="30" rx="2" fill="url(#bofaBlue)" />
            <rect x="74" y="10" width="12" height="30" rx="2" fill="url(#bofaRed)" />
            <rect x="10" y="44" width="76" height="12" rx="2" fill="#FFFFFF" opacity="0.9" />
        </g>
    </svg>
);

// Wells Fargo 3D Gold Stagecoach Crest Logo
export const WellsFargo3DIcon = ({ className = "w-10 h-10" }: { className?: string }) => (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <defs>
            <linearGradient id="wfRed" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#7F1D1D" />
            </linearGradient>
            <linearGradient id="wfGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#CA8A04" />
                <stop offset="100%" stopColor="#854D0E" />
            </linearGradient>
        </defs>
        <rect width="100" height="100" rx="24" fill="url(#wfRed)" stroke="url(#wfGold)" strokeWidth="2" />
        <text x="50" y="58" fontFamily="Georgia, serif" fontSize="32" fontWeight="900" fill="url(#wfGold)" textAnchor="middle" letterSpacing="1">WELLS</text>
    </svg>
);

// Citibank 3D Glowing Red Umbrella Arc Logo
export const Citi3DIcon = ({ className = "w-10 h-10" }: { className?: string }) => (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <defs>
            <linearGradient id="citiBlue" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="46" fill="#030712" stroke="#0284C7" strokeWidth="1.5" />
        <path d="M 22 42 C 22 24, 78 24, 78 42" stroke="#EF4444" strokeWidth="7" strokeLinecap="round" fill="none" />
        <text x="50" y="65" fontFamily="'Inter', sans-serif" fontSize="26" fontWeight="900" fill="url(#citiBlue)" textAnchor="middle">citi</text>
    </svg>
);

// Capital One 3D Swoosh Shield Logo
export const CapitalOne3DIcon = ({ className = "w-10 h-10" }: { className?: string }) => (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <rect width="100" height="100" rx="24" fill="#0B132B" stroke="#3B82F6" strokeWidth="1.5" />
        <path d="M 15 50 C 40 25, 80 30, 85 45 C 70 65, 30 75, 15 50 Z" fill="#EF4444" opacity="0.9" />
        <text x="50" y="58" fontFamily="sans-serif" fontSize="18" fontWeight="900" fill="#FFFFFF" textAnchor="middle">Capital</text>
    </svg>
);

// FedNow 3D Instant Settlement Node
export const FedNow3DIcon = ({ className = "w-10 h-10" }: { className?: string }) => (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <defs>
            <linearGradient id="fedNowGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#06B6D4" />
                <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="46" fill="#040914" stroke="url(#fedNowGlow)" strokeWidth="2" />
        <circle cx="50" cy="50" r="38" stroke="#06B6D4" strokeWidth="0.5" strokeDasharray="4 4" />
        <path d="M 52 18 L 30 52 L 48 52 L 44 82 L 70 44 L 52 44 Z" fill="#22D3EE" filter="drop-shadow(0 0 8px #06B6D4)" />
    </svg>
);

// SWIFT Global Financial Messaging 3D Node
export const Swift3DIcon = ({ className = "w-10 h-10" }: { className?: string }) => (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        <circle cx="50" cy="50" r="46" fill="#0A0F1D" stroke="#6366F1" strokeWidth="1.5" />
        <path d="M 20 50 A 30 30 0 0 1 80 50 A 30 30 0 0 1 20 50" stroke="#818CF8" strokeWidth="1" strokeDasharray="3 3" fill="none" />
        <path d="M 50 20 A 30 30 0 0 1 50 80 A 30 30 0 0 1 50 20" stroke="#818CF8" strokeWidth="1" strokeDasharray="3 3" fill="none" />
        <text x="50" y="58" fontFamily="sans-serif" fontSize="20" fontWeight="900" fill="#EEF2FF" textAnchor="middle" letterSpacing="1">SWIFT</text>
    </svg>
);


// --- Deterministic Vector Institutional & Brand Emblem Engine ---
interface InstitutionalPalette {
    bgStart: string;
    bgEnd: string;
    stroke: string;
    accent: string;
    text: string;
}

const SOVEREIGN_PALETTES: InstitutionalPalette[] = [
    { bgStart: '#0B2545', bgEnd: '#061529', stroke: '#38BDF8', accent: '#38BDF8', text: '#F8FAFC' }, // Cobalt Navy
    { bgStart: '#063729', bgEnd: '#031F17', stroke: '#10B981', accent: '#34D399', text: '#ECFDF5' }, // Zurich Emerald
    { bgStart: '#3B0A18', bgEnd: '#1E040B', stroke: '#F43F5E', accent: '#FB7185', text: '#FFF1F2' }, // Swiss Crimson
    { bgStart: '#1E1B4B', bgEnd: '#0F0D29', stroke: '#818CF8', accent: '#A5B4FC', text: '#EEF2FF' }, // Royal Indigo
    { bgStart: '#271D0B', bgEnd: '#140E04', stroke: '#F59E0B', accent: '#FBBF24', text: '#FEF3C7' }, // Sovereign Bullion
    { bgStart: '#0F293A', bgEnd: '#071620', stroke: '#06B6D4', accent: '#22D3EE', text: '#ECFEFF' }, // Nordic Cyan
    { bgStart: '#18181B', bgEnd: '#09090B', stroke: '#D4AF37', accent: '#F59E0B', text: '#FAFAFA' }, // Obsidian Gold
    { bgStart: '#2E1065', bgEnd: '#170736', stroke: '#C084FC', accent: '#D8B4FE', text: '#FAF5FF' }, // Imperial Violet
];

const computeMonogram = (label: string): string => {
    const cleaned = (label || 'BK')
        .replace(/\(.*?\)/g, '')
        .replace(/[^A-Za-z0-9\s&*]/g, ' ')
        .trim();
    if (!cleaned) return 'BK';
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length === 1) {
        const w = words[0];
        if (w.length <= 3 && /\d/.test(w)) return w.toUpperCase();
        return w.slice(0, 2).toUpperCase();
    }
    const ignore = new Set(['THE', 'OF', 'AND', '&', 'BANK', 'GROUP', 'PRIVATE', 'NATIONAL', 'CASH', 'TREASURY', 'DIGITAL']);
    const significant = words.filter((w, idx) => idx === 0 || !ignore.has(w.toUpperCase()));
    if (significant.length >= 2) {
        return `${significant[0][0]}${significant[1][0]}`.toUpperCase();
    }
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

export const BANK_DOMAINS: Record<string, string> = {
    'Chase Bank': 'chase.com',
    'JPMorgan Chase': 'chase.com',
    'Bank of America': 'bankofamerica.com',
    'Wells Fargo': 'wellsfargo.com',
    'Citibank': 'citi.com',
    'Capital One': 'capitalone.com',
    'PNC Bank': 'pnc.com',
    'US Bank': 'usbank.com',
    'Truist': 'truist.com',
    'Goldman Sachs': 'goldmansachs.com',
    'Goldman Sachs Marcus': 'goldmansachs.com',
    'Morgan Stanley': 'morganstanley.com',
    'Morgan Stanley Private Bank': 'morganstanley.com',
    'Charles Schwab': 'schwab.com',
    'Charles Schwab Bank': 'schwab.com',
    'TD Bank': 'td.com',
    'First Republic': 'firstrepublic.com',
    'Citizens Bank': 'citizensbank.com',
    'Fifth Third Bank': '53.com',
    'KeyBank': 'key.com',
    'Ally Bank': 'ally.com',
    'Huntington Bank': 'huntington.com',
    'Huntington National Bank': 'huntington.com',
    'M&T Bank': 'mtb.com',
    'Discover Bank': 'discover.com',
    'BMO Harris': 'bmo.com',
    'Silicon Valley Bank': 'svb.com',
    'Silicon Valley Bank (SVB)': 'svb.com',
    'Union Bank': 'unionbank.com',
    'HSBC': 'hsbc.com',
    'Barclays': 'barclays.co.uk',
    'Lloyds Bank': 'lloydsbank.com',
    'NatWest': 'natwest.com',
    'Santander UK': 'santander.co.uk',
    'Santander': 'santander.com',
    'Monzo': 'monzo.com',
    'Revolut': 'revolut.com',
    'Deutsche Bank': 'db.com',
    'Commerzbank': 'commerzbank.de',
    'N26': 'n26.com',
    'BNP Paribas': 'mabanque.bnpparibas',
    'Société Générale': 'societegenerale.fr',
    'Crédit Agricole': 'credit-agricole.fr',
    'DBS Bank': 'dbs.com.sg',
    'OCBC Bank': 'ocbc.com',
    'UOB': 'uob.com.sg',
    'Mercury': 'mercury.com',
    'Brex Treasury': 'brex.com',
    'Brex': 'brex.com',
    'Ramp Treasury': 'ramp.com',
    'Ramp': 'ramp.com',
    'SoFi Bank': 'sofi.com',
    'SoFi': 'sofi.com',
    'Stripe Treasury': 'stripe.com',
    'Stripe': 'stripe.com',
    'Wise': 'wise.com',
    'Chime': 'chime.com',
    'Fidelity Cash Management': 'fidelity.com',
    'Fidelity': 'fidelity.com',
    'Vanguard Cash Plus': 'vanguard.com',
    'Vanguard': 'vanguard.com',
    'Interactive Brokers Cash': 'interactivebrokers.com',
    'Interactive Brokers': 'interactivebrokers.com',
    'LendingClub Bank': 'lendingclub.com',
    'Northern Trust': 'northerntrust.com',
    'OneUnited Bank': 'oneunited.com',
    'Quontic Bank': 'quontic.com',
    'First Citizens Bank': 'firstcitizens.com',
    'E*TRADE Private Bank': 'etrade.com',
    'Upgrade Money': 'upgrade.com',
    'Varo Bank': 'varomoney.com',
    'Wealthfront Cash': 'wealthfront.com',
    'Xapo Private Bank': 'xapo.com',
    'Airwallex UK': 'airwallex.com',
    'Bunq': 'bunq.com',
    'Macquarie Bank': 'macquarie.com',
    'Nubank': 'nubank.com.br',
    'OakNorth Bank': 'oaknorth.co.uk',
    'Qonto': 'qonto.com',
    'Starling Bank': 'starlingbank.com',
    'Yuh Digital Banking': 'yuh.com',
    'Zopa Bank': 'zopa.com',
    'Coutts & Co': 'coutts.com',
    'Credit Suisse': 'credit-suisse.com',
    'Julius Baer': 'juliusbaer.com',
    'Lombard Odier': 'lombardodier.com',
    'Pictet Group': 'group.pictet',
    'Standard Chartered': 'sc.com',
    'State Street': 'statestreet.com',
    'Vontobel': 'vontobel.com',
    'Zurich Cantonal Bank': 'zkb.ch',
    'First Pacific Enclave': 'lawrenceconsultantsorg.org'
};

export const KNOWN_BRAND_DOMAINS: Record<string, string> = {
    'Google': 'google.com',
    'Google Pay': 'pay.google.com',
    'Google Play': 'play.google.com',
    'Google Workspace': 'workspace.google.com',
    'Apple': 'apple.com',
    'Apple Pay': 'apple.com',
    'App Store': 'apple.com',
    'PayPal': 'paypal.com',
    'Alipay': 'alipay.com',
    'WeChat': 'wechat.com',
    'WeChat Pay': 'pay.weixin.qq.com',
    'Visa': 'visa.com',
    'Visa Plus': 'visa.com',
    'Mastercard': 'mastercard.com',
    'Cirrus': 'mastercard.com',
    'American Express': 'americanexpress.com',
    'Amex': 'americanexpress.com',
    'Cash App': 'cash.app',
    'CashApp': 'cash.app',
    'Venmo': 'venmo.com',
    'Zelle': 'zellepay.com',
    'Western Union': 'westernunion.com',
    'MoneyGram': 'moneygram.com',
    'Payoneer': 'payoneer.com',
    'Skrill': 'skrill.com',
    'FedNow': 'frbservices.org',
    'SWIFT': 'swift.com',
    'ACH Direct Debit': 'nacha.org',
    'Microsoft': 'microsoft.com',
    'Amazon': 'amazon.com',
    'Netflix': 'netflix.com',
    'Spotify': 'spotify.com',
    'Disney+': 'disneyplus.com',
    'Steam': 'steampowered.com',
    'Steam Wallet': 'steampowered.com',
    'PlayStation': 'playstation.com',
    'PlayStation Store': 'playstation.com',
    'Xbox': 'xbox.com',
    'Xbox Live': 'xbox.com',
    'Roblox': 'roblox.com',
    'Roblox Robux': 'roblox.com',
    'Nike': 'nike.com',
    'Uber': 'uber.com',
    'Starbucks': 'starbucks.com',
    'Airbnb': 'airbnb.com',
    'Coinbase': 'coinbase.com',
    'Kraken': 'kraken.com',
    'Binance': 'binance.com',
    'Trust Wallet': 'trustwallet.com',
    'MetaMask': 'metamask.io',
    'Ledger': 'ledger.com',
    'Onfido': 'onfido.com',
    'Twilio': 'twilio.com',
    'Resend': 'resend.com',
    'SendGrid': 'sendgrid.com',
    'SendGrid / Resend': 'resend.com',
    'Paystack': 'paystack.com',
    'Flutterwave': 'flutterwave.com',
    'Quickteller': 'quickteller.com',
    'MTN': 'mtn.com',
    'Airtel': 'airtel.com',
    'AT&T': 'att.com',
    'Verizon': 'verizon.com',
    'T-Mobile': 't-mobile.com',
    'ConEd': 'coned.com',
    'Comcast': 'xfinity.com',
    'Xfinity': 'xfinity.com',
};

export const getBankDomain = (bankName: string, explicitDomain?: string): string => {
    if (explicitDomain && explicitDomain.includes('.')) {
        return explicitDomain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();
    }
    const clean = (bankName || '').trim();
    if (!clean) return '';
    if (BANK_DOMAINS[clean]) return BANK_DOMAINS[clean];
    if (KNOWN_BRAND_DOMAINS[clean]) return KNOWN_BRAND_DOMAINS[clean];

    const lowerName = clean.toLowerCase();
    for (const [label, dom] of Object.entries(KNOWN_BRAND_DOMAINS)) {
        if (label.toLowerCase() === lowerName) return dom;
    }

    if (typeof BANKS_BY_COUNTRY !== 'undefined') {
        for (const country in BANKS_BY_COUNTRY) {
            const list = BANKS_BY_COUNTRY[country];
            if (Array.isArray(list)) {
                for (const b of list) {
                    if (b.name && (b.name.toLowerCase() === lowerName || lowerName.includes(b.name.toLowerCase()))) {
                        return b.domain;
                    }
                }
            }
        }
    }

    return `${clean.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
};

const renderFallbackSvg = (
    key: string,
    name: string,
    domain: string,
    Fallback?: React.ComponentType<{ className?: string }>,
    className = 'w-full h-full'
) => {

    // 1. JPMorgan Chase / Chase
    if (key.includes('chase') || key.includes('jpmorgan')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#0A2E5C" stroke="#38BDF8" strokeWidth="2.5" strokeOpacity="0.55" />
                <g transform="translate(20, 20) scale(0.6)">
                    <path d="M 34 4 L 68 4 L 94 30 L 34 30 Z" fill="#1D78D8" />
                    <path d="M 96 34 L 96 68 L 70 94 L 70 34 Z" fill="#1161B8" />
                    <path d="M 66 96 L 32 96 L 6 70 L 66 70 Z" fill="#1D78D8" />
                    <path d="M 4 66 L 4 32 L 30 6 L 30 66 Z" fill="#3898EC" />
                </g>
            </svg>
        );
    }

    // 2. Bank of America
    if (key.includes('bank of america') || key.includes('bankofamerica') || key.includes('bofa')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#012169" stroke="#60A5FA" strokeWidth="2.5" strokeOpacity="0.5" />
                <path d="M 18 38 L 46 26 L 54 33 L 26 45 Z" fill="#3B82F6" />
                <path d="M 30 50 L 58 38 L 66 45 L 38 57 Z" fill="#60A5FA" />
                <path d="M 44 30 L 78 18 L 84 26 L 50 38 Z" fill="#E31837" />
                <path d="M 42 62 L 76 50 L 82 58 L 48 70 Z" fill="#E31837" />
                <path d="M 24 72 L 68 58 L 74 66 L 30 80 Z" fill="#EF4444" />
            </svg>
        );
    }

    // 3. Wells Fargo
    if (key.includes('wells fargo') || key.includes('wellsfargo')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#B91C1C" stroke="#FBBF24" strokeWidth="3" />
                <rect x="16" y="70" width="68" height="5" rx="2" fill="#FBBF24" />
                <text x="50" y="60" fontFamily="Georgia, serif" fontSize="34" fontWeight="900" fill="#FDE047" textAnchor="middle" letterSpacing="-1">
                    WF
                </text>
            </svg>
        );
    }

    // 4. Citibank / Citi
    if (key.includes('citi')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#003B70" stroke="#38BDF8" strokeWidth="2.5" strokeOpacity="0.5" />
                <path d="M 38 38 A 19 15 0 0 1 76 38" stroke="#E31B23" strokeWidth="7" strokeLinecap="round" fill="none" />
                <text x="50" y="68" fontFamily="Inter, sans-serif" fontSize="34" fontWeight="900" fill="#FFFFFF" textAnchor="middle" letterSpacing="-1">
                    citi
                </text>
            </svg>
        );
    }

    // 5. Goldman Sachs / Marcus
    if (key.includes('goldman') || key.includes('marcus')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#0A2240" stroke="#7399C6" strokeWidth="3" />
                <rect x="12" y="12" width="76" height="76" rx="16" stroke="#7399C6" strokeWidth="1" strokeOpacity="0.4" />
                <text x="50" y="62" fontFamily="Georgia, serif" fontSize="36" fontWeight="800" fill="#93C5FD" textAnchor="middle" letterSpacing="-1.5">
                    GS
                </text>
            </svg>
        );
    }

    // 6. Morgan Stanley
    if (key.includes('morgan stanley') || key.includes('morganstanley')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#002B51" stroke="#38BDF8" strokeWidth="2.5" strokeOpacity="0.5" />
                <text x="50" y="62" fontFamily="Inter, sans-serif" fontSize="34" fontWeight="900" fill="#FFFFFF" textAnchor="middle" letterSpacing="-1">
                    MS
                </text>
                <rect x="24" y="72" width="52" height="4" rx="2" fill="#38BDF8" />
            </svg>
        );
    }

    // 7. Charles Schwab
    if (key.includes('schwab')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#0078B8" stroke="#7DD3FC" strokeWidth="2.5" />
                <path d="M 18 66 Q 48 44 82 28" stroke="#BAE6FD" strokeWidth="4.5" strokeLinecap="round" opacity="0.6" />
                <text x="50" y="63" fontFamily="Georgia, serif" fontSize="34" fontWeight="900" fill="#FFFFFF" textAnchor="middle">
                    CS
                </text>
            </svg>
        );
    }

    // 8. Fidelity
    if (key.includes('fidelity')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#14532D" stroke="#4ADE80" strokeWidth="2.5" />
                <path d="M 50 20 L 78 72 H 22 Z" fill="#22C55E" fillOpacity="0.28" stroke="#86EFAC" strokeWidth="2.5" />
                <circle cx="50" cy="48" r="8" fill="#FDE047" />
            </svg>
        );
    }

    // 9. American Express
    if (key.includes('american express') || key.includes('amex')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#006FCF" stroke="#93C5FD" strokeWidth="2.5" />
                <rect x="14" y="34" width="72" height="32" rx="6" fill="#004B93" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.5" />
                <text x="50" y="57" fontFamily="Inter, sans-serif" fontSize="21" fontWeight="900" fill="#FFFFFF" textAnchor="middle" letterSpacing="1">
                    AMEX
                </text>
            </svg>
        );
    }

    // 10. Capital One
    if (key.includes('capital one') || key.includes('capitalone')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#003A63" stroke="#60A5FA" strokeWidth="2.5" strokeOpacity="0.5" />
                <path d="M 22 34 Q 76 22 78 44 Q 78 62 24 74 Q 58 54 58 44 Q 58 36 22 34 Z" fill="#E11D48" />
                <text x="44" y="64" fontFamily="Inter, sans-serif" fontSize="30" fontWeight="900" fill="#FFFFFF" textAnchor="middle">
                    C1
                </text>
            </svg>
        );
    }

    // 11. HSBC
    if (key.includes('hsbc')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#111827" stroke="#EF4444" strokeWidth="2.5" strokeOpacity="0.6" />
                <rect x="30" y="30" width="40" height="40" fill="#FFFFFF" />
                <polygon points="30,30 50,50 30,70" fill="#DB0011" />
                <polygon points="70,30 50,50 70,70" fill="#DB0011" />
                <polygon points="30,30 70,30 50,50" fill="#DB0011" />
                <polygon points="30,70 70,70 50,50" fill="#DB0011" />
                <polygon points="12,50 30,30 30,70" fill="#DB0011" />
                <polygon points="88,50 70,30 70,70" fill="#DB0011" />
            </svg>
        );
    }

    // 12. Barclays
    if (key.includes('barclays')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#002945" stroke="#00AEEF" strokeWidth="2.5" />
                <path d="M 50 24 C 62 24 74 34 84 28 C 78 44 68 50 58 50 L 64 74 L 50 64 L 36 74 L 42 50 C 32 50 22 44 16 28 C 26 34 38 24 50 24 Z" fill="#00AEEF" />
            </svg>
        );
    }

    // 13. UBS
    if (key.includes('ubs')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#18181B" stroke="#E60000" strokeWidth="2.8" />
                <path d="M 32 24 L 68 46 M 68 24 L 32 46 M 50 18 L 50 50" stroke="#D4AF37" strokeWidth="3.5" strokeLinecap="round" />
                <text x="50" y="76" fontFamily="Georgia, serif" fontSize="25" fontWeight="900" fill="#FFFFFF" textAnchor="middle" letterSpacing="1.5">
                    UBS
                </text>
            </svg>
        );
    }

    // 14. Wise
    if (key.includes('wise')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#163300" stroke="#9FE870" strokeWidth="2.8" />
                <path d="M 30 26 L 44 46 L 26 64 H 66 L 52 80 M 66 26 L 48 80" stroke="#9FE870" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        );
    }

    // 15. Revolut
    if (key.includes('revolut')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#09090B" stroke="#60A5FA" strokeWidth="2.5" />
                <path d="M 32 76 V 24 H 56 C 68 24 72 31 72 40 C 72 49 66 55 56 56 L 72 76 H 57 L 43 56 H 44 V 76 Z" fill="#FFFFFF" />
                <circle cx="48" cy="40" r="6" fill="#09090B" />
            </svg>
        );
    }

    // 16. Stripe / Stripe Treasury
    if (key.includes('stripe')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#635BFF" stroke="#A5B4FC" strokeWidth="2.5" />
                <text x="50" y="68" fontFamily="Inter, sans-serif" fontSize="54" fontWeight="900" fill="#FFFFFF" textAnchor="middle">
                    S
                </text>
            </svg>
        );
    }

    // 17. Mercury
    if (key.includes('mercury')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#111827" stroke="#818CF8" strokeWidth="2.5" />
                <circle cx="50" cy="50" r="22" stroke="#E2E8F0" strokeWidth="5.5" />
                <ellipse cx="50" cy="50" rx="32" ry="11" transform="rotate(-28 50 50)" stroke="#818CF8" strokeWidth="4" />
            </svg>
        );
    }

    // 18. SoFi
    if (key.includes('sofi')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#002B49" stroke="#00A2C7" strokeWidth="2.5" />
                {[30, 50, 70].map((cx) =>
                    [30, 50, 70].map((cy) => (
                        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="6.5" fill="#22D3EE" />
                    ))
                )}
            </svg>
        );
    }

    // 19. Chime
    if (key.includes('chime')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#064E3B" stroke="#25C974" strokeWidth="2.5" />
                <path d="M 66 34 A 22 22 0 1 0 66 66" stroke="#25C974" strokeWidth="10" strokeLinecap="round" fill="none" />
            </svg>
        );
    }

    // 20. Ally Bank
    if (key.includes('ally')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#4A044E" stroke="#D946EF" strokeWidth="2.5" />
                <text x="50" y="64" fontFamily="Inter, sans-serif" fontSize="34" fontWeight="900" fill="#F5D0FE" textAnchor="middle" letterSpacing="-1">
                    ally
                </text>
            </svg>
        );
    }

    // 21. Santander
    if (key.includes('santander')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#991B1B" stroke="#F87171" strokeWidth="2.5" />
                <path d="M 50 20 C 64 36 42 46 54 62 C 62 50 68 58 60 72 C 38 76 30 62 42 46 C 48 38 44 28 50 20 Z" fill="#FFFFFF" />
            </svg>
        );
    }

    // 22. Deutsche Bank
    if (key.includes('deutsche')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#0018A8" stroke="#60A5FA" strokeWidth="2.5" />
                <rect x="22" y="22" width="56" height="56" stroke="#FFFFFF" strokeWidth="7" />
                <line x1="34" y1="68" x2="66" y2="32" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
            </svg>
        );
    }

    // 23. BNP Paribas
    if (key.includes('bnp')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#007A4D" stroke="#34D399" strokeWidth="2.5" />
                <circle cx="34" cy="64" r="6" fill="#FFFFFF" />
                <circle cx="48" cy="48" r="7.5" fill="#FFFFFF" />
                <circle cx="66" cy="34" r="9" fill="#FFFFFF" />
            </svg>
        );
    }

    // 24. DBS Bank
    if (key.includes('dbs')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#111827" stroke="#EF4444" strokeWidth="2.5" />
                <path d="M 50 18 L 58 42 L 82 50 L 58 58 L 50 82 L 42 58 L 18 50 L 42 42 Z" fill="#E31837" />
                <circle cx="50" cy="50" r="6" fill="#FFFFFF" />
            </svg>
        );
    }

    // 25. Steam
    if (key.includes('steam')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#171A21" stroke="#66C0F4" strokeWidth="2.5" />
                <circle cx="62" cy="38" r="14" stroke="#66C0F4" strokeWidth="6" />
                <circle cx="62" cy="38" r="5" fill="#FFFFFF" />
                <path d="M 22 66 L 46 56 L 56 44" stroke="#66C0F4" strokeWidth="8" strokeLinecap="round" />
                <circle cx="38" cy="64" r="9" fill="#FFFFFF" />
            </svg>
        );
    }

    // 26. Amazon
    if (key.includes('amazon')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#131921" stroke="#FF9900" strokeWidth="2.5" />
                <text x="50" y="58" fontFamily="Inter, sans-serif" fontSize="42" fontWeight="900" fill="#FFFFFF" textAnchor="middle">
                    a
                </text>
                <path d="M 26 70 Q 50 84 74 68" stroke="#FF9900" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                <path d="M 68 65 L 76 68 L 71 75" stroke="#FF9900" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
        );
    }

    // 27. Starbucks
    if (key.includes('starbucks')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#00704A" stroke="#34D399" strokeWidth="2.5" />
                <circle cx="50" cy="50" r="28" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="4 3" />
                <path d="M 38 42 L 44 30 L 50 38 L 56 30 L 62 42 Z" fill="#FDE047" />
                <circle cx="50" cy="55" r="9" fill="#FFFFFF" />
            </svg>
        );
    }

    // 28. Uber
    if (key.includes('uber')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#09090B" stroke="#71717A" strokeWidth="2.5" />
                <text x="50" y="60" fontFamily="Inter, sans-serif" fontSize="28" fontWeight="900" fill="#FFFFFF" textAnchor="middle" letterSpacing="-0.5">
                    Uber
                </text>
            </svg>
        );
    }

    // 29. PayPal
    if (key.includes('paypal')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="4" y="4" width="92" height="92" rx="22" fill="#001C64" stroke="#38BDF8" strokeWidth="2.5" />
                <path d="M 34 74 L 40 26 H 60 C 70 26 74 32 72 42 C 70 52 62 56 50 56 H 44 L 41 74 Z" fill="#0070E0" />
                <path d="M 42 78 L 47 36 H 64 C 72 36 76 41 74 50 C 72 58 65 62 54 62 H 49 L 47 78 Z" fill="#38BDF8" fillOpacity="0.88" />
            </svg>
        );
    }

    // 30. FedNow / SWIFT / Global Payment Networks
    if (key.includes('fednow')) {
        return <FedNow3DIcon className={className} />;
    }
    if (key.includes('swift')) {
        return <Swift3DIcon className={className} />;
    }
    if (key.includes('google pay') || key.includes('pay.google') || key.includes('google')) {
        return <GoogleIcon className={className} />;
    }
    if (key.includes('apple pay') || key.includes('apple.com')) {
        return <AppleIcon className={className} />;
    }
    if (key.includes('visa')) {
        return <VisaIcon className={className} />;
    }
    if (key.includes('mastercard') || key.includes('cirrus')) {
        return <MastercardIcon className={className} />;
    }
    if (key.includes('alipay')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="6" y="6" width="88" height="88" rx="22" fill="#1677FF" />
                <path d="M28 34h44M50 22v12M24 48h52M67 48c-5 17-16 28-31 32-3 .8-6-1-5.5-4 .5-3 3.5-5 7.5-6.2 14-4 27 5 42 11" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        );
    }
    if (key.includes('wechat') || key.includes('weixin')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="6" y="6" width="88" height="88" rx="22" fill="#07C160" />
                <ellipse cx="42" cy="44" rx="24" ry="19" fill="#FFFFFF" />
                <ellipse cx="64" cy="60" rx="19" ry="15" fill="#FFFFFF" stroke="#07C160" strokeWidth="3" />
                <circle cx="34" cy="41" r="3" fill="#07C160" />
                <circle cx="49" cy="41" r="3" fill="#07C160" />
                <circle cx="58" cy="58" r="2.5" fill="#07C160" />
                <circle cx="70" cy="58" r="2.5" fill="#07C160" />
            </svg>
        );
    }
    if (key.includes('zelle')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="6" y="6" width="88" height="88" rx="22" fill="#6D1ED4" />
                <path d="M50 18v8M50 74v8M32 32h36L32 68h36" stroke="#FFFFFF" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        );
    }
    if (key.includes('cashapp') || key.includes('cash.app') || key.includes('cash app')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="6" y="6" width="88" height="88" rx="22" fill="#00D632" />
                <text x="50" y="70" fontFamily="Inter, sans-serif" fontSize="58" fontWeight="900" fill="#FFFFFF" textAnchor="middle">$</text>
            </svg>
        );
    }
    if (key.includes('venmo')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="6" y="6" width="88" height="88" rx="22" fill="#008CFF" />
                <path d="M68 24c2.2 3.6 3.2 7.4 3.2 12.1 0 15.1-12.9 34.7-23.4 48.5H27.2L19 28.4l18-1.7 4.4 35.1c4.1-6.7 9.2-17.2 9.2-24.4 0-4.4-.8-7.4-2-9.9L68 24z" fill="#FFFFFF" />
            </svg>
        );
    }
    if (key.includes('western union') || key.includes('westernunion')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="6" y="6" width="88" height="88" rx="22" fill="#FFDD00" />
                <text x="50" y="62" fontFamily="Inter, sans-serif" fontSize="34" fontWeight="900" fill="#000000" textAnchor="middle">WU</text>
            </svg>
        );
    }
    if (key.includes('moneygram')) {
        return (
            <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
                <rect x="6" y="6" width="88" height="88" rx="22" fill="#FF4B00" />
                <circle cx="50" cy="50" r="26" stroke="#FFFFFF" strokeWidth="6" />
                <path d="M50 32v36M38 44l12-12 12 12" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        );
    }

    // 31. Deterministic High-Precision Institutional Crest for all other Global & Modern Banks
    let hash = 0;
    const seed = name || domain || 'Bank';
    for (let i = 0; i < seed.length; i++) {
        hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    const palette = SOVEREIGN_PALETTES[hash % SOVEREIGN_PALETTES.length];
    const monogram = computeMonogram(name || domain || 'BK');
    const gradId = `inst-grad-${hash % 99991}`;

    return (
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
            <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={palette.bgStart} />
                    <stop offset="100%" stopColor={palette.bgEnd} />
                </linearGradient>
            </defs>
            <rect
                x="4"
                y="4"
                width="92"
                height="92"
                rx="22"
                fill={`url(#${gradId})`}
                stroke={palette.stroke}
                strokeWidth="2.6"
                strokeOpacity="0.65"
            />
            <rect
                x="12"
                y="12"
                width="76"
                height="76"
                rx="16"
                stroke={palette.accent}
                strokeWidth="1"
                strokeOpacity="0.28"
            />
            {/* Top Architectural Keyline */}
            <line x1="30" y1="22" x2="70" y2="22" stroke={palette.accent} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.55" />
            {/* Crisp Centered Institutional Monogram */}
            <text
                x="50"
                y="62"
                fontFamily="Inter, Georgia, sans-serif"
                fontSize={monogram.length > 2 ? '26' : '33'}
                fontWeight="900"
                fill={palette.text}
                textAnchor="middle"
                letterSpacing="-0.8"
            >
                {monogram}
            </text>
            {/* Bottom Institutional Verification Bar */}
            <rect x="36" y="74" width="28" height="3.5" rx="1.75" fill={palette.accent} fillOpacity="0.85" />
        </svg>
    );
};

export const BrandLogo: React.FC<{
    domain?: string;
    name: string;
    fallback?: React.ComponentType<{ className?: string }>;
    className?: string;
}> = ({
    domain,
    name,
    fallback: Fallback,
    className = 'w-8 h-8',
}) => {
    const cleanDomain = getBankDomain(name, domain);
    const key = `${name || ''} ${cleanDomain || ''}`.toLowerCase();

    // Multi-tier official real-time logo pipeline:
    // 1. Google Favicon V2 (Fetches 128px official real corporate icon from the live bank website)
    // 2. Unavatar (Aggregates live official site assets, SVG vectors, and brand CDN)
    // 3. DuckDuckGo Global Live Icon API
    const logoSources = useMemo(() => {
        if (!cleanDomain || !cleanDomain.includes('.')) return [];
        return [
            `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${cleanDomain}&size=128`,
            `https://www.google.com/s2/favicons?domain=${cleanDomain}&sz=128`,
            `https://unavatar.io/${cleanDomain}?fallback=false`,
            `https://icons.duckduckgo.com/ip3/${cleanDomain}.ico`
        ];
    }, [cleanDomain]);

    const [srcIndex, setSrcIndex] = useState<number>(0);
    const [isLoaded, setIsLoaded] = useState<boolean>(false);
    const [hasError, setHasError] = useState<boolean>(false);

    useEffect(() => {
        setSrcIndex(0);
        setIsLoaded(false);
        setHasError(false);
    }, [cleanDomain, name]);

    const handleImgError = () => {
        if (srcIndex < logoSources.length - 1) {
            setSrcIndex((prev) => prev + 1);
        } else {
            setHasError(true);
        }
    };

    const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
        const img = e.currentTarget;
        // Skip generic 16x16 default globes returned by favicon services when high-res official emblem is missing
        if (img.naturalWidth > 0 && img.naturalWidth < 20) {
            handleImgError();
            return;
        }
        setIsLoaded(true);
    };

    return (
        <div
            className={`relative flex items-center justify-center shrink-0 overflow-hidden ${className}`}
            title={`${name || 'Institution'} · Official Verified Real-Time Node (${cleanDomain})`}
        >
            {/* Real-time Official Bank & Partner Logo from Official Website / Google Favicon V2 CDN */}
            {!hasError && logoSources.length > 0 && (
                <img
                    src={logoSources[srcIndex]}
                    alt={`${name || 'Brand'} Official Logo`}
                    className={`w-full h-full object-contain p-0.5 rounded-lg transition-all duration-300 ${
                        isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                    }`}
                    onLoad={handleImgLoad}
                    onError={handleImgError}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                />
            )}

            {/* Seamless Fallback Vector / Monogram Crest (instantaneous display while loading or if offline) */}
            {(!isLoaded || hasError || logoSources.length === 0) && (
                <div
                    className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${
                        isLoaded && !hasError ? 'opacity-0 pointer-events-none' : 'opacity-100'
                    }`}
                >
                    {renderFallbackSvg(key, name, cleanDomain, Fallback, 'w-full h-full object-contain')}
                </div>
            )}
        </div>
    );
};

const SERVICE_DOMAINS: Record<string, string> = {
    'PayPal': 'paypal.com',
    'CashApp': 'cash.app',
    'Cash App': 'cash.app',
    'Venmo': 'venmo.com',
    'Wise': 'wise.com',
    'Revolut': 'revolut.com',
    'Western Union': 'westernunion.com',
    'MoneyGram': 'moneygram.com',
    'Zelle': 'zellepay.com',
    'Payoneer': 'payoneer.com',
    'Skrill': 'skrill.com',
    'FedNow': 'frbservices.org',
    'SWIFT': 'swift.com',
    'ACH Direct Debit': 'nacha.org',
    'Apple Pay': 'apple.com',
    'Google Pay': 'pay.google.com',
    'Alipay': 'alipay.com',
    'WeChat Pay': 'pay.weixin.qq.com',
    'Visa': 'visa.com',
    'Mastercard': 'mastercard.com',
    'American Express': 'americanexpress.com',
    'Stripe': 'stripe.com'
};

export const getBankIcon = (bankName: string) => {
    return ({ className }: { className?: string }) => {
        const domain = BANK_DOMAINS[bankName] || `${bankName.toLowerCase().replace(/\s/g, '')}.com`;
        return <BrandLogo domain={domain} name={bankName} fallback={Landmark} className={className} />;
    };
};

export const getServiceIcon = (serviceName: string) => {
    return ({ className }: { className?: string }) => {
        const domain = SERVICE_DOMAINS[serviceName] || `${serviceName.toLowerCase().replace(/\s/g, '')}.com`;
        return <BrandLogo domain={domain} name={serviceName} fallback={Globe} className={className} />;
    };
};

export const getUtilityBillerIcon = (billerName: string) => {
    return ({ className }: { className?: string }) => {
        const domain = `${billerName.toLowerCase().replace(/\s/g, '')}.com`;
        return <BrandLogo domain={domain} name={billerName} fallback={Zap} className={className} />;
    };
};

export const getAirtimeProviderIcon = (providerName: string) => {
    return ({ className }: { className?: string }) => {
        const domain = `${providerName.toLowerCase().replace(/\s/g, '')}.com`;
        return <BrandLogo domain={domain} name={providerName} fallback={Phone} className={className} />;
    };
};


// --- Helper Components ---
export const StatusBadge = ({ status, theme = 'light' }: { status: string; theme?: 'light' | 'dark' }) => (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
        status === 'Funds Arrived' || status === 'Completed' || status === 'Active'
        ? (theme === 'dark' ? 'bg-green-900 text-green-400' : 'bg-green-100 text-green-800')
        : (theme === 'dark' ? 'bg-yellow-900 text-yellow-400' : 'bg-yellow-100 text-yellow-800')
    }`}>
        {status === 'Funds Arrived' || status === 'Completed' || status === 'Active' 
            ? <CheckCircle2 className="w-3 h-3 mr-1"/> 
            : <Clock className="w-3 h-3 mr-1"/>
        }
        {status}
    </span>
);

export const SendIcon = ({ className }: { className?: string }) => <ArrowRight className={className} />;

export const BarcodeIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 100 30" preserveAspectRatio="none" className={className}>
        <path d="M2 0h2v30H2zm4 0h1v30H6zm3 0h3v30H9zm5 0h1v30h-1zm3 0h2v30h-2zm4 0h1v30h-1zm3 0h3v30h-3zm5 0h1v30h-1zm3 0h2v30h-2zm4 0h1v30h-1zm3 0h3v30h-3zm5 0h1v30h-1zm3 0h2v30h-2zm4 0h1v30h-1zm3 0h3v30h-3zm5 0h1v30h-1zm3 0h2v30h-2zm4 0h1v30h-1zm3 0h3v30h-3z" />
    </svg>
);

