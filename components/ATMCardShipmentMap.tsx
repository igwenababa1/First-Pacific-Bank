import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Navigation, 
  MapPin, 
  Layers, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Minimize2, 
  RotateCcw, 
  ShieldCheck, 
  Radio, 
  Cpu, 
  Compass, 
  Plane, 
  Truck, 
  Package, 
  Info,
  Clock,
  Sparkles,
  LocateFixed,
  Crosshair
} from 'lucide-react';
import { ATMCardShipment } from '../types';

interface ATMCardShipmentMapProps {
  shipment: ATMCardShipment;
  className?: string;
  isCompact?: boolean;
}

interface CoordinatePoint {
  lat: number;
  lng: number;
  label: string;
  type: 'origin' | 'waypoint' | 'flight' | 'current' | 'destination';
  timestamp?: string;
  status?: string;
}

/**
 * Helper to parse diverse GPS coordinate formats
 * e.g. "40.7128° N, 74.0060° W" -> { lat: 40.7128, lng: -74.0060 }
 */
export function parseCoordinates(coordStr?: string): { lat: number; lng: number } {
  if (!coordStr) return { lat: 40.7128, lng: -74.0060 }; // Default to New York

  // Check if standard degree format
  const latMatch = coordStr.match(/([\d.]+)\s*°?\s*([NS])/i);
  const lngMatch = coordStr.match(/([\d.]+)\s*°?\s*([EW])/i);

  if (latMatch && lngMatch) {
    let lat = parseFloat(latMatch[1]);
    if (latMatch[2].toUpperCase() === 'S') lat = -lat;

    let lng = parseFloat(lngMatch[1]);
    if (lngMatch[2].toUpperCase() === 'W') lng = -lng;

    return { lat, lng };
  }

  // Check comma-separated float values
  const parts = coordStr.split(',').map(s => parseFloat(s.trim()));
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    return { lat: parts[0], lng: parts[1] };
  }

  return { lat: 40.7128, lng: -74.0060 };
}

export const ATMCardShipmentMap: React.FC<ATMCardShipmentMapProps> = ({
  shipment,
  className = '',
  isCompact = false
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedPoint, setSelectedPoint] = useState<CoordinatePoint | null>(null);
  const [mapStyle, setMapStyle] = useState<'obsidian' | 'satellite' | 'tactical'>('obsidian');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [pingPulse, setPingPulse] = useState<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse Live GPS coordinates
  const currentCoords = useMemo(() => {
    return parseCoordinates(shipment.telemetry?.gpsCoordinates);
  }, [shipment.telemetry?.gpsCoordinates]);

  // Periodic GPS beacon sweep animation counter
  useEffect(() => {
    const interval = setInterval(() => {
      setPingPulse(prev => (prev + 1) % 100);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Determine Origin and Destination coordinates based on shipment data
  const routePoints: CoordinatePoint[] = useMemo(() => {
    const points: CoordinatePoint[] = [];

    // Origin resolution
    let originCoord = { lat: 46.2044, lng: 6.1432, label: shipment.originFacility || 'Geneva Precious Mint' };
    if (shipment.originFacility.toLowerCase().includes('london') || shipment.originFacility.toLowerCase().includes('uk')) {
      originCoord = { lat: 51.5074, lng: -0.1278, label: shipment.originFacility };
    } else if (shipment.originFacility.toLowerCase().includes('singapore') || shipment.originFacility.toLowerCase().includes('sg')) {
      originCoord = { lat: 1.3521, lng: 103.8198, label: shipment.originFacility };
    } else if (shipment.originFacility.toLowerCase().includes('manhattan') || shipment.originFacility.toLowerCase().includes('production')) {
      originCoord = { lat: 40.7306, lng: -73.9352, label: shipment.originFacility };
    }

    points.push({
      lat: originCoord.lat,
      lng: originCoord.lng,
      label: originCoord.label,
      type: 'origin',
      status: 'Dispatched & Vault Cleared',
      timestamp: shipment.events[0]?.timestamp || 'Origin Scan'
    });

    // Transit Corridor / Waypoint
    if (shipment.currentStage !== 'processing' && shipment.currentStage !== 'delivered') {
      const midLat = (originCoord.lat + 40.7128) / 2 + 3.5;
      const midLng = (originCoord.lng + -74.0060) / 2;
      points.push({
        lat: midLat,
        lng: midLng,
        label: 'Airspace Diplomatic Corridor N-41',
        type: 'flight',
        status: 'In-Flight Escort Handshake Active',
        timestamp: 'En Route Satellite Telemetry'
      });
    }

    // Live Current Position
    points.push({
      lat: currentCoords.lat,
      lng: currentCoords.lng,
      label: `Current Location: ${shipment.telemetry?.transitMethod || 'In Custody'}`,
      type: 'current',
      status: `${shipment.telemetry?.speedMph || 0} MPH • ${shipment.statusHealth.toUpperCase()}`,
      timestamp: 'Live GPS Beacon Ping'
    });

    // Destination
    points.push({
      lat: 40.7128,
      lng: -74.0060,
      label: `${shipment.destinationAddress.street}, ${shipment.destinationAddress.city}`,
      type: 'destination',
      status: 'Final Handover Target Terminal',
      timestamp: `${shipment.estimatedDeliveryDate} • ${shipment.estimatedDeliveryTime}`
    });

    return points;
  }, [shipment, currentCoords]);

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

  // Zoom controls
  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.35, 3.0));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.35, 0.65));
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedPoint(null);
  };

  // Convert GPS Coordinates (lat/lng) to SVG Canvas (X, Y) Coordinates (Equirectangular Projection)
  const latLngToXY = (lat: number, lng: number, width: number = 800, height: number = 460) => {
    // Center around North Atlantic / Global route corridor
    const x = ((lng + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    return { x, y };
  };

  // SVG dimensions
  const svgWidth = 900;
  const svgHeight = 480;

  const currentXY = latLngToXY(currentCoords.lat, currentCoords.lng, svgWidth, svgHeight);

  return (
    <div 
      id={`atm-shipment-map-container-${shipment.id}`}
      className={`relative w-full rounded-3xl overflow-hidden select-none border border-slate-200 dark:border-slate-800 transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : isCompact ? 'h-72 md:h-80' : 'h-96 md:h-[460px]'
      } ${className}`}
      ref={containerRef}
    >
      {/* Background Map Canvas Styling */}
      <div 
        className={`absolute inset-0 transition-colors duration-500 cursor-grab active:cursor-grabbing ${
          mapStyle === 'obsidian'
            ? 'bg-slate-950 text-slate-100'
            : mapStyle === 'satellite'
            ? 'bg-[#0b1329] text-slate-100'
            : 'bg-slate-900 text-slate-100'
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Vector Background Graphic Grid */}
        <div 
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.25) 1px, transparent 0)`,
            backgroundSize: '24px 24px'
          }}
        />

        {/* Satellite Imagery / Topography layer overlay */}
        {mapStyle === 'satellite' && (
          <div 
            className="absolute inset-0 bg-cover bg-center opacity-25 grayscale brightness-90 mix-blend-luminosity pointer-events-none"
            style={{ backgroundImage: "url('https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=1600&auto=format&fit=crop')" }}
          />
        )}

        {/* Interactive SVG Projection Surface */}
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
            {/* Pulsing Beacon Gradient */}
            <radialGradient id="beaconGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.8" />
              <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
            
            {/* Linear Route Gradient */}
            <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#6366f1" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.9" />
            </linearGradient>

            {/* Glowing Drop Shadows */}
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Continents / World Landmass Representation Path */}
          <g className="opacity-20 fill-slate-700 stroke-slate-600 stroke-1 pointer-events-none">
            {/* North America */}
            <path d="M 120,90 Q 180,70 260,110 T 320,190 T 260,280 T 180,240 T 130,160 Z" />
            {/* Europe */}
            <path d="M 440,90 Q 520,70 560,120 T 520,180 T 460,170 T 430,120 Z" />
            {/* Asia & Pacific */}
            <path d="M 570,100 Q 680,80 780,140 T 790,260 T 680,270 T 580,200 Z" />
            {/* Africa */}
            <path d="M 450,190 Q 520,200 540,280 T 490,360 T 440,300 T 430,220 Z" />
          </g>

          {/* Latitude & Longitude Reference Grid Lines */}
          <g className="stroke-slate-800/80 stroke-1 stroke-dasharray-[4,8] pointer-events-none">
            <line x1="0" y1="120" x2={svgWidth} y2="120" />
            <line x1="0" y1="240" x2={svgWidth} y2="240" />
            <line x1="0" y1="360" x2={svgWidth} y2="360" />
            <line x1="225" y1="0" x2="225" y2={svgHeight} />
            <line x1="450" y1="0" x2="450" y2={svgHeight} />
            <line x1="675" y1="0" x2="675" y2={svgHeight} />
          </g>

          {/* Connecting Transit Polyline & Bezier Curve */}
          {routePoints.length >= 2 && (
            <g>
              {/* Glowing Outline */}
              <path
                d={routePoints.map((pt, idx) => {
                  const { x, y } = latLngToXY(pt.lat, pt.lng, svgWidth, svgHeight);
                  return idx === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
                }).join(' ')}
                fill="none"
                stroke="#6366f1"
                strokeWidth="5"
                strokeOpacity="0.25"
                filter="url(#glow)"
              />

              {/* Animated Dash Path */}
              <path
                d={routePoints.map((pt, idx) => {
                  const { x, y } = latLngToXY(pt.lat, pt.lng, svgWidth, svgHeight);
                  return idx === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
                }).join(' ')}
                fill="none"
                stroke="url(#routeGradient)"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                className="animate-[dash_20s_linear_infinite]"
              />
            </g>
          )}

          {/* Checkpoint Nodes along the route */}
          {routePoints.map((point, index) => {
            const { x, y } = latLngToXY(point.lat, point.lng, svgWidth, svgHeight);
            const isCurrent = point.type === 'current';
            const isDestination = point.type === 'destination';
            const isOrigin = point.type === 'origin';

            return (
              <g 
                key={`point-${index}`}
                className="cursor-pointer group"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPoint(point);
                }}
              >
                {/* Pulsing Radar Ring for Current Location */}
                {isCurrent && (
                  <>
                    <circle
                      cx={x}
                      cy={y}
                      r="28"
                      fill="url(#beaconGlow)"
                      className="animate-ping opacity-60"
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r="16"
                      fill="#6366f1"
                      fillOpacity="0.3"
                    />
                  </>
                )}

                {/* Outer Marker Ring */}
                <circle
                  cx={x}
                  cy={y}
                  r={isCurrent ? "10" : "7"}
                  fill={isCurrent ? "#6366f1" : isDestination ? "#10b981" : isOrigin ? "#38bdf8" : "#94a3b8"}
                  stroke="#ffffff"
                  strokeWidth="2"
                  className="transition-all duration-300 group-hover:scale-125"
                />

                {/* Inner Core */}
                <circle
                  cx={x}
                  cy={y}
                  r={isCurrent ? "4" : "3"}
                  fill="#ffffff"
                />

                {/* Node Label Text */}
                <text
                  x={x}
                  y={y - 14}
                  textAnchor="middle"
                  className={`text-[10px] font-bold fill-slate-200 uppercase tracking-wider drop-shadow-md select-none transition-all group-hover:fill-white ${
                    isCurrent ? 'fill-indigo-400 font-black' : ''
                  }`}
                >
                  {isCurrent ? 'LIVE CARRIER' : isOrigin ? 'ORIGIN VAULT' : isDestination ? 'DESTINATION' : 'WAYPOINT'}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Real-Time Radar Sweep Line Effect */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
          <div className="w-[200%] h-1 bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent -translate-x-1/2 animate-[pulse_3s_ease-in-out_infinite]" />
        </div>
      </div>

      {/* TOP BAR OVERLAY: Live Status, Mode Selector, Map Controls */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center pointer-events-none z-20">
        
        {/* Live GPS Lock Indicator Badge */}
        <div className="pointer-events-auto flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/10 shadow-xl">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <div className="space-y-0.5">
            <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest leading-none">
              GPS SATELLITE LOCK ACTIVE
            </p>
            <p className="text-[10px] font-mono font-bold text-white leading-none">
              {shipment.telemetry?.gpsCoordinates || '40.7128° N, 74.0060° W'}
            </p>
          </div>
        </div>

        {/* Map Layer Mode & Controls Toolbar */}
        <div className="pointer-events-auto flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1 rounded-2xl border border-white/10 shadow-xl">
          
          <button
            onClick={() => setMapStyle(prev => prev === 'obsidian' ? 'satellite' : prev === 'satellite' ? 'tactical' : 'obsidian')}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title={`Switch View (Current: ${mapStyle.toUpperCase()})`}
          >
            <Layers className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-white/10 my-auto" />

          <button
            onClick={handleZoomIn}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            onClick={handleZoomOut}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <button
            onClick={handleReset}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Center & Reset View"
          >
            <LocateFixed className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsFullscreen(prev => !prev)}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Map'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* BOTTOM HUD OVERLAY: Live Telemetry Metrics */}
      <div className="absolute bottom-4 left-4 right-4 pointer-events-none z-20 flex flex-col sm:flex-row justify-between items-end gap-3">
        
        {/* Left Telemetry HUD */}
        <div className="pointer-events-auto bg-slate-900/95 backdrop-blur-md p-3 rounded-2xl border border-white/10 shadow-2xl flex items-center gap-4 text-white">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            {shipment.telemetry?.transitMethod?.toLowerCase().includes('flight') ? (
              <Plane className="w-5 h-5" />
            ) : shipment.telemetry?.transitMethod?.toLowerCase().includes('truck') || shipment.telemetry?.transitMethod?.toLowerCase().includes('armored') ? (
              <Truck className="w-5 h-5" />
            ) : (
              <Navigation className="w-5 h-5 animate-pulse" />
            )}
          </div>
          <div className="space-y-0.5">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
              Live Transit Telemetry
            </p>
            <p className="text-xs font-bold text-white">
              {shipment.carrier}
            </p>
            <p className="text-[10px] font-mono text-indigo-300">
              Velocity: {shipment.telemetry?.speedMph || 0} MPH • Climate: {shipment.telemetry?.tempC || 21}°C
            </p>
          </div>
        </div>

        {/* Right Audit & ETA Mini-Badge */}
        <div className="pointer-events-auto bg-slate-900/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 shadow-2xl text-right text-white">
          <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mb-0.5 flex items-center justify-end gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" /> Tamper Lock Intact
          </p>
          <p className="text-xs font-mono font-bold text-slate-200">
            Seal: {shipment.securitySealNumber}
          </p>
        </div>

      </div>

      {/* Selected Waypoint Interactive Inspector Popup Modal */}
      <AnimatePresence>
        {selectedPoint && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            className="absolute top-20 left-4 right-4 sm:left-auto sm:right-6 sm:w-80 bg-slate-900/95 backdrop-blur-xl border border-white/20 p-5 rounded-3xl shadow-2xl text-white z-30 space-y-3"
          >
            <div className="flex justify-between items-start">
              <div className="space-y-0.5">
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {selectedPoint.type.toUpperCase()} POINT
                </span>
                <h5 className="text-sm font-bold text-white pt-1">
                  {selectedPoint.label}
                </h5>
              </div>
              <button
                onClick={() => setSelectedPoint(null)}
                className="p-1 text-slate-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-black/40 border border-white/5 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Coordinates:</span>
                <span className="font-mono text-white">{selectedPoint.lat.toFixed(4)}°, {selectedPoint.lng.toFixed(4)}°</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Status:</span>
                <span className="text-emerald-400 font-semibold">{selectedPoint.status || 'Active'}</span>
              </div>
              {selectedPoint.timestamp && (
                <div className="flex justify-between text-slate-400">
                  <span>Timestamp:</span>
                  <span className="font-mono text-slate-300">{selectedPoint.timestamp}</span>
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedPoint(null)}
              className="w-full py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              Dismiss Inspector
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default ATMCardShipmentMap;
