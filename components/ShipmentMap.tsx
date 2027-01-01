import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Navigation, 
  MapPin, 
  Layers, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Minimize2, 
  LocateFixed, 
  ShieldCheck, 
  Radio, 
  Clock, 
  Check,
  Plane,
  Truck
} from 'lucide-react';
import { Shipment } from '../types';

interface ShipmentMapProps {
  shipment: Shipment;
  className?: string;
}

export const ShipmentMap: React.FC<ShipmentMapProps> = ({ shipment, className = '' }) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [mapStyle, setMapStyle] = useState<'obsidian' | 'satellite'>('obsidian');
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);

  // Mouse & Touch Pan Handling
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - pan.x,
        y: e.touches[0].clientY - pan.y
      });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    setPan({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y
    });
  };

  const handleTouchEnd = () => setIsDragging(false);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.35, 3.0));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.35, 0.65));
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedEvent(null);
  };

  const svgWidth = 800;
  const svgHeight = 400;

  // Waypoints from shipment events
  const points = useMemo(() => {
    const defaultCoords = [
      { x: 180, y: 220, label: 'Origin Vault', status: 'Dispatched', isCurrent: false },
      { x: 380, y: 160, label: 'Customs Air Corridor', status: 'In Transit', isCurrent: false },
      { x: 520, y: 210, label: 'Regional Sorting Facility', status: 'Processed', isCurrent: false },
      { x: 680, y: 190, label: `${shipment.recipientAddress.city || 'NYC'} Destination`, status: 'Target Terminal', isCurrent: true },
    ];
    return defaultCoords;
  }, [shipment]);

  return (
    <div 
      className={`relative w-full h-80 md:h-96 rounded-3xl overflow-hidden select-none border border-slate-200 dark:border-slate-800 transition-all duration-300 ${className}`}
    >
      {/* Background Map Surface */}
      <div 
        className={`absolute inset-0 transition-colors duration-500 cursor-grab active:cursor-grabbing ${
          mapStyle === 'obsidian' ? 'bg-slate-950 text-slate-100' : 'bg-[#0b1329] text-slate-100'
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Subtle Map Grid */}
        <div 
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.25) 1px, transparent 0)`,
            backgroundSize: '24px 24px'
          }}
        />

        {/* Interactive SVG Projection */}
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-full pointer-events-auto"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        >
          <defs>
            <radialGradient id="shipmentGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.8" />
              <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
            
            <linearGradient id="shipmentRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.5" />
              <stop offset="50%" stopColor="#6366f1" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <g className="stroke-slate-800/80 stroke-1 stroke-dasharray-[4,8] pointer-events-none">
            <line x1="0" y1="100" x2={svgWidth} y2="100" />
            <line x1="0" y1="200" x2={svgWidth} y2="200" />
            <line x1="0" y1="300" x2={svgWidth} y2="300" />
            <line x1="200" y1="0" x2="200" y2={svgHeight} />
            <line x1="400" y1="0" x2="400" y2={svgHeight} />
            <line x1="600" y1="0" x2="600" y2={svgHeight} />
          </g>

          {/* Route path */}
          <path
            d={points.map((pt, idx) => (idx === 0 ? `M ${pt.x} ${pt.y}` : `L ${pt.x} ${pt.y}`)).join(' ')}
            fill="none"
            stroke="url(#shipmentRouteGrad)"
            strokeWidth="3"
            strokeDasharray="6 6"
          />

          {/* Nodes */}
          {points.map((pt, idx) => {
            const isLast = idx === points.length - 1;
            return (
              <g 
                key={idx} 
                className="cursor-pointer group"
                onClick={() => setSelectedEvent(pt)}
              >
                {isLast && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="24"
                    fill="url(#shipmentGlow)"
                    className="animate-ping opacity-60"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isLast ? "9" : "6"}
                  fill={isLast ? "#6366f1" : "#10b981"}
                  stroke="#ffffff"
                  strokeWidth="2"
                  className="transition-transform group-hover:scale-125"
                />
                <text
                  x={pt.x}
                  y={pt.y - 12}
                  textAnchor="middle"
                  className="text-[10px] font-bold fill-slate-200 uppercase drop-shadow-md select-none"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Top Overlay Controls */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center pointer-events-none z-20">
        <div className="pointer-events-auto flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/10 shadow-xl">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <p className="text-[10px] font-mono font-bold text-white leading-none">
            TRACKING: {shipment.trackingId}
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 bg-slate-900/90 backdrop-blur-md p-1 rounded-2xl border border-white/10 shadow-xl">
          <button
            onClick={handleZoomIn}
            className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleReset}
            className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Reset Map"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Telemetry HUD */}
      <div className="absolute bottom-4 left-4 right-4 pointer-events-none z-20 flex justify-between items-end">
        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 text-white space-y-0.5">
          <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">
            {shipment.serviceType || 'Global Priority Rail'}
          </p>
          <p className="text-xs font-bold text-slate-200">
            ETA: {shipment.estimatedDate} ({shipment.estimatedTime})
          </p>
        </div>

        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 text-right text-white">
          <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest flex items-center justify-end gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" /> Tamper Seal
          </p>
          <p className="text-xs font-mono font-bold text-slate-200">
            {shipment.sealNumber || 'BRK-990-SEC'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ShipmentMap;
