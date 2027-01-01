import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Footprints,
  Hand,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { BankHallCanvas, NavMode, SelectionEvent } from './bankHall/BankHallCanvas';
import { BANK_ZONES, ZoneId } from './bankHall/bankHallArchitecture';
import { CHARACTER_SPECS, RoleId } from './bankHall/bankHallHumans';

const BankHallFallback2D: React.FC<{ isDark: boolean; isPlaying: boolean; activeRole: RoleId }> = ({
  isDark,
  isPlaying,
  activeRole,
}) => (
  <div
    className={`relative w-full h-full overflow-hidden flex items-center justify-center ${
      isDark
        ? 'bg-gradient-to-b from-[#0b1220] via-[#132038] to-[#0b1220]'
        : 'bg-gradient-to-b from-[#f1f5f9] via-[#ffffff] to-[#e8edf3]'
    }`}
  >
    <style>{`
      @keyframes fpbHallWalkA {
        0% { transform: translate(-18%, 2%) scale(0.76); opacity: 0; }
        18% { opacity: 1; }
        55% { transform: translate(16%, 10%) scale(0.95); opacity: 1; }
        85% { opacity: 0.85; }
        100% { transform: translate(56%, 18%) scale(0.98); opacity: 0; }
      }
      @keyframes fpbHallWalkB {
        0% { transform: translate(48%, -2%) scale(0.84); opacity: 0; }
        18% { opacity: 1; }
        55% { transform: translate(6%, 8%) scale(0.96); opacity: 1; }
        85% { opacity: 0.85; }
        100% { transform: translate(-44%, 10%) scale(0.9); opacity: 0; }
      }
    `}</style>
    <svg viewBox="0 0 420 185" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
      <polygon
        points="0,185 420,185 335,76 85,76"
        fill={isDark ? '#1a263b' : '#f8f7f3'}
      />
      <rect x="148" y="18" width="124" height="58" rx="3" fill={isDark ? '#1e3a8a' : '#dbeafe'} opacity="0.65" />
      <line x1="210" y1="18" x2="210" y2="76" stroke="#c8a951" strokeWidth="1.5" />
      <rect x="292" y="96" width="96" height="28" rx="4" fill={isDark ? '#0f172a' : '#012169'} />
      <rect x="292" y="94" width="96" height="4" rx="2" fill="#c8a951" />
      {CHARACTER_SPECS.filter((s) => activeRole === 'all' || activeRole === s.id).map((s, idx) => (
        <g
          key={s.id}
          style={{
            animation: `${idx % 2 === 0 ? 'fpbHallWalkA' : 'fpbHallWalkB'} ${8 + idx * 1.4}s ease-in-out ${-idx * 2.1}s infinite`,
            animationPlayState: isPlaying ? 'running' : 'paused',
          }}
        >
          <ellipse cx="180" cy="128" rx="11" ry="3.5" fill="rgba(15,23,42,0.2)" />
          <circle cx="180" cy="88" r="7" fill={s.id === 'parent' ? '#d6dbe0' : '#d29c7c'} />
          <rect x="172" y="96" width="16" height="22" rx="6" fill={s.roleColor} />
          <rect x="174" y="116" width="5" height="12" rx="2" fill="#1e293b" />
          <rect x="181" y="116" width="5" height="12" rx="2" fill="#1e293b" />
        </g>
      ))}
    </svg>
  </div>
);

interface BankHall3DSceneProps {
  className?: string;
}

export const BankHall3DScene: React.FC<BankHall3DSceneProps> = ({ className = '' }) => {
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEvening, setIsEvening] = useState(isDark);
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeRole, setActiveRole] = useState<RoleId>('all');
  const [navMode, setNavMode] = useState<NavMode>('hand');
  const [targetZone, setTargetZone] = useState<ZoneId>('overview');
  const [zoneTrigger, setZoneTrigger] = useState(0);
  const [resetSeed, setResetSeed] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);
  const [liveCaption, setLiveCaption] = useState('Private Banking Hall · Live');
  const [selection, setSelection] = useState<SelectionEvent | null>(null);
  const [showHint, setShowHint] = useState(true);
  const [mounted, setMounted] = useState(false);
  const hintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync lighting with global theme when user toggles Dark/Light mode
  useEffect(() => {
    setIsEvening(isDark);
  }, [isDark]);

  // Lock page scroll & allow Esc to smoothly fade out fullscreen hall
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelection(null);
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

  const openFullscreen = useCallback(() => {
    setIsFullscreen(true);
    setShowHint(true);
    setSelection(null);
    setNavMode('hand');
    setTargetZone('overview');
    setZoneTrigger((n) => n + 1);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setShowHint(false), 5500);
  }, []);

  const closeFullscreen = useCallback(() => {
    setSelection(null);
    setIsFullscreen(false);
  }, []);

  const handleZoneClick = useCallback((zoneId: ZoneId) => {
    setTargetZone(zoneId);
    setZoneTrigger((n) => n + 1);
    setSelection(zoneId === 'overview' ? null : { type: 'zone', id: zoneId });
    setShowHint(false);
  }, []);

  const handleSelect = useCallback((sel: SelectionEvent) => {
    setSelection(sel);
    if (sel.type === 'person') {
      setActiveRole(sel.id as RoleId);
    } else if (sel.type === 'zone') {
      setTargetZone(sel.id as ZoneId);
    }
    setShowHint(false);
  }, []);

  const handleNavigateRoute = useCallback(
    (route: string) => {
      setSelection(null);
      setIsFullscreen(false);
      window.setTimeout(() => navigate(route), 180);
    },
    [navigate]
  );

  const handleReplay = useCallback(() => {
    setResetSeed((s) => s + 1);
    setIsPlaying(true);
    setTargetZone('overview');
    setZoneTrigger((n) => n + 1);
    setSelection(null);
  }, []);

  const selectedZoneSpec = useMemo(
    () =>
      selection?.type === 'zone'
        ? BANK_ZONES.find((z) => z.id === selection.id) ?? null
        : null,
    [selection]
  );

  const selectedPersonSpec = useMemo(
    () =>
      selection?.type === 'person'
        ? CHARACTER_SPECS.find((p) => p.id === selection.id) ?? null
        : null,
    [selection]
  );

  const roleChips = useMemo(
    () => [
      { id: 'all' as RoleId, label: 'All' },
      ...CHARACTER_SPECS.map((s) => ({ id: s.id as RoleId, label: s.label })),
    ],
    []
  );

  const fadeMaskStyle: React.CSSProperties = {
    WebkitMaskImage:
      'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%), linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
    WebkitMaskComposite: 'source-in',
    maskImage:
      'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%), linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
    maskComposite: 'intersect',
  };

  return (
    <>
      {/* ── Frameless Inline Live 3D Preview (fade-in/out edges, zero border/frame) ── */}
      <motion.div
        role="button"
        tabIndex={0}
        aria-label="Open full-screen interactive 3D Private Bank Hall"
        onClick={openFullscreen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFullscreen();
          }
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.75, ease: 'easeOut' }}
        className={`group relative w-full h-[185px] sm:h-[205px] overflow-hidden cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#012169]/40 dark:focus-visible:ring-[#2563EB]/50 rounded-2xl ${className}`}
      >
        <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.025]" style={fadeMaskStyle}>
          {webglFailed ? (
            <BankHallFallback2D isDark={isEvening} isPlaying={isPlaying} activeRole={activeRole} />
          ) : (
            <BankHallCanvas
              mode="inline"
              isEvening={isEvening}
              isPlaying={isPlaying}
              activeRole={activeRole}
              navMode="hand"
              targetZone="overview"
              zoneTrigger={0}
              resetSeed={resetSeed}
              onStatusChange={setLiveCaption}
              onWebglError={() => setWebglFailed(true)}
            />
          )}
        </div>

        {/* Soft fade-in interactive cue on hover / focus */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/55 backdrop-blur-md text-white text-xs font-medium tracking-wide shadow-lg">
            <Hand className="w-3.5 h-3.5" />
            <span>Click to enter full 3D hall</span>
          </span>
        </div>

        {/* Whisper-light edge caption (no solid frame) */}
        <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center justify-between text-[10.5px] font-medium text-[#111827]/75 dark:text-white/75 transition-opacity duration-300 group-hover:opacity-0">
          <span className="inline-flex items-center gap-1.5 drop-shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>3D Private Bank Hall</span>
          </span>
          <span className="inline-flex items-center gap-1 opacity-80">
            <Hand className="w-3 h-3" />
            <span>Explore</span>
          </span>
        </div>
      </motion.div>

      {/* ── Full-Page Frameless Interactive 3D Banking Hall (Portal, Fade In/Out) ── */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {isFullscreen && (
              <motion.div
                key="bank-hall-fullscreen"
                role="dialog"
                aria-modal="true"
                aria-label="First Pacific 3D Private Banking Hall"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="fixed inset-0 z-[320] w-screen h-screen overflow-hidden bg-[#eef2f6] dark:bg-[#0b1220]"
              >
                {/* 100% Full-Bleed Frameless 3D Viewport */}
                <motion.div
                  initial={{ scale: 1.03, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.985, opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 w-full h-full"
                >
                  {webglFailed ? (
                    <BankHallFallback2D
                      isDark={isEvening}
                      isPlaying={isPlaying}
                      activeRole={activeRole}
                    />
                  ) : (
                    <BankHallCanvas
                      mode="fullscreen"
                      isEvening={isEvening}
                      isPlaying={isPlaying}
                      activeRole={activeRole}
                      navMode={navMode}
                      targetZone={targetZone}
                      zoneTrigger={zoneTrigger}
                      resetSeed={resetSeed}
                      onStatusChange={setLiveCaption}
                      onSelect={handleSelect}
                      onUserInteract={() => setShowHint(false)}
                      onWebglError={() => setWebglFailed(true)}
                    />
                  )}
                </motion.div>

                {/* Ultra-Subtle Top-Left Floating Identity */}
                <div className="pointer-events-none absolute top-4 left-4 sm:top-6 sm:left-6 z-20 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-white/65 dark:bg-[#0b1220]/55 backdrop-blur-md text-[#111827] dark:text-white shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <div className="leading-tight">
                    <p className="text-xs font-semibold tracking-tight">
                      First Pacific Banking Hall
                    </p>
                    <p className="text-[10px] opacity-70 truncate max-w-[200px] sm:max-w-[300px]">
                      {liveCaption}
                    </p>
                  </div>
                </div>

                {/* Minimal Top-Right Floating Controls */}
                <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsEvening((v) => !v)}
                    aria-label={isEvening ? 'Switch to daylight lighting' : 'Switch to evening lighting'}
                    title={isEvening ? 'Daylight' : 'Evening'}
                    className="w-9 h-9 rounded-full bg-white/65 dark:bg-[#0b1220]/55 backdrop-blur-md text-[#111827] dark:text-white hover:bg-white/90 dark:hover:bg-[#0b1220]/80 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                  >
                    {isEvening ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Pause visitors' : 'Play visitors'}
                    title={isPlaying ? 'Pause' : 'Play'}
                    className="w-9 h-9 rounded-full bg-white/65 dark:bg-[#0b1220]/55 backdrop-blur-md text-[#111827] dark:text-white hover:bg-white/90 dark:hover:bg-[#0b1220]/80 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleReplay}
                    aria-label="Reset camera and replay"
                    title="Reset & replay"
                    className="w-9 h-9 rounded-full bg-white/65 dark:bg-[#0b1220]/55 backdrop-blur-md text-[#111827] dark:text-white hover:bg-white/90 dark:hover:bg-[#0b1220]/80 flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={closeFullscreen}
                    aria-label="Close 3D banking hall"
                    title="Close (Esc)"
                    className="h-9 px-3.5 rounded-full bg-[#012169]/90 hover:bg-[#012169] dark:bg-white/90 dark:hover:bg-white text-white dark:text-[#0b1220] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Exit</span>
                  </button>
                </div>

                {/* Gentle Fade-Out Navigation Hint */}
                <AnimatePresence>
                  {showHint && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.35 }}
                      className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-black/55 backdrop-blur-md text-white text-[11px] font-medium whitespace-nowrap shadow-md"
                    >
                      Drag with hand to move freely · Scroll to zoom · Click floor, desk, or visitor
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Contextual Floating Inspector Card (When clicking ANY station or person) */}
                <AnimatePresence>
                  {(selectedZoneSpec || selectedPersonSpec) && (
                    <motion.div
                      key={selectedZoneSpec?.id ?? selectedPersonSpec?.id}
                      initial={{ opacity: 0, y: 14, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.97 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-4 sm:right-6 bottom-28 sm:bottom-24 z-30 w-[min(320px,calc(100vw-2rem))] rounded-2xl bg-white/80 dark:bg-[#0f172a]/80 backdrop-blur-xl p-4 text-[#111827] dark:text-white shadow-2xl"
                    >
                      <button
                        type="button"
                        onClick={() => setSelection(null)}
                        aria-label="Dismiss card"
                        className="absolute top-3 right-3 w-7 h-7 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>

                      {selectedZoneSpec && (
                        <>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#012169] dark:text-[#60A5FA]">
                            {selectedZoneSpec.subtitle}
                          </p>
                          <h4 className="text-sm font-bold mt-0.5 pr-6">
                            {selectedZoneSpec.title}
                          </h4>
                          <p className="text-xs opacity-80 mt-1.5 leading-relaxed">
                            {selectedZoneSpec.description}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {selectedZoneSpec.actions.map((act) => (
                              <button
                                key={act.route}
                                type="button"
                                onClick={() => handleNavigateRoute(act.route)}
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                                  act.primary
                                    ? 'bg-[#012169] hover:bg-[#001a54] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white'
                                    : 'bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 text-[#111827] dark:text-white'
                                }`}
                              >
                                <span>{act.label}</span>
                                {act.primary && <ArrowRight className="w-3 h-3" />}
                              </button>
                            ))}
                          </div>
                        </>
                      )}

                      {selectedPersonSpec && (
                        <>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#012169] dark:text-[#60A5FA]">
                            {selectedPersonSpec.label}
                          </p>
                          <h4 className="text-sm font-bold mt-0.5 pr-6">
                            {selectedPersonSpec.name}
                          </h4>
                          <p className="text-xs opacity-80 mt-1.5 leading-relaxed">
                            {selectedPersonSpec.description}
                          </p>
                          <div className="flex items-center gap-2 mt-3">
                            <button
                              type="button"
                              onClick={() => handleNavigateRoute(selectedPersonSpec.actionRoute)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#012169] hover:bg-[#001a54] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              <span>{selectedPersonSpec.actionLabel}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveRole('all');
                                setSelection(null);
                              }}
                              className="px-3 py-1.5 rounded-full bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 text-[11px] font-medium transition-colors cursor-pointer"
                            >
                              Show all
                            </button>
                          </div>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Frameless Floating Bottom Dock (Mode + Zones + Visitors) */}
                <div className="absolute inset-x-3 bottom-4 sm:bottom-5 z-20 flex flex-col items-center gap-2 pointer-events-none">
                  {/* Navigation Mode & Visitor Filter Row */}
                  <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-center max-w-full">
                    <div className="inline-flex items-center gap-0.5 p-1 rounded-full bg-white/70 dark:bg-[#0b1220]/65 backdrop-blur-md shadow-sm">
                      {[
                        { id: 'hand' as NavMode, label: 'Hand', icon: Hand },
                        { id: 'orbit' as NavMode, label: 'Orbit', icon: Compass },
                        { id: 'walk' as NavMode, label: 'Walk', icon: Footprints },
                      ].map((m) => {
                        const Icon = m.icon;
                        const active = navMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setNavMode(m.id);
                              setShowHint(false);
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#012169] dark:bg-[#2563EB] text-white'
                                : 'text-[#111827]/80 dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/10'
                            }`}
                          >
                            <Icon className="w-3 h-3" />
                            <span>{m.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="hidden md:inline-flex items-center gap-0.5 p-1 rounded-full bg-white/65 dark:bg-[#0b1220]/60 backdrop-blur-md shadow-sm">
                      {roleChips.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            setActiveRole(r.id);
                            setSelection(r.id === 'all' ? null : { type: 'person', id: r.id });
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold transition-colors cursor-pointer ${
                            activeRole === r.id
                              ? 'bg-[#012169]/90 dark:bg-white text-white dark:text-[#0b1220]'
                              : 'text-[#111827]/75 dark:text-white/75 hover:bg-black/5 dark:hover:bg-white/10'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Smooth Camera Zone Jump Strip */}
                  <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-full bg-white/65 dark:bg-[#0b1220]/60 backdrop-blur-md shadow-sm max-w-full overflow-x-auto">
                    {BANK_ZONES.map((z) => {
                      const active = targetZone === z.id;
                      return (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() => handleZoneClick(z.id)}
                          className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#111827] dark:bg-white text-white dark:text-[#0b1220]'
                              : 'text-[#111827]/80 dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/10'
                          }`}
                        >
                          {z.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};

export default BankHall3DScene;
