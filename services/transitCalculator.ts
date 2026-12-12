import { ATMCardShipment, CardShipmentStage, StatusHealth } from '../types';

export interface CarrierTransitProfile {
  name: string;
  code: string;
  category: 'Air Priority' | 'Diplomatic Courier' | 'Armored Ground' | 'Global Express' | 'Standard Freight';
  nominalTransitHours: number;
  speedRatingMph: number;
  reliabilityScorePercent: number;
  escortSecurityLevel: 'Level 5 Armed Diplomatic' | 'Level 4 Dual-Custody Armored' | 'Level 3 Priority Air Escort' | 'Level 2 Tracked Freight';
  hubInspectionMinutes: number;
  weekendTransit: boolean;
}

export const CARRIER_PROFILES: Record<string, CarrierTransitProfile> = {
  'Brink’s Sovereign Global Air Express': {
    name: 'Brink’s Sovereign Global Air Express',
    code: 'BRK-AIR-SOV',
    category: 'Air Priority',
    nominalTransitHours: 24,
    speedRatingMph: 550,
    reliabilityScorePercent: 99.8,
    escortSecurityLevel: 'Level 5 Armed Diplomatic',
    hubInspectionMinutes: 45,
    weekendTransit: true,
  },
  'FedEx Priority Overnight': {
    name: 'FedEx Priority Overnight',
    code: 'FDX-PRI-OVN',
    category: 'Global Express',
    nominalTransitHours: 18,
    speedRatingMph: 480,
    reliabilityScorePercent: 99.2,
    escortSecurityLevel: 'Level 3 Priority Air Escort',
    hubInspectionMinutes: 30,
    weekendTransit: false,
  },
  'DHL Express Diplomatic Vault': {
    name: 'DHL Express Diplomatic Vault',
    code: 'DHL-DIP-VLT',
    category: 'Diplomatic Courier',
    nominalTransitHours: 36,
    speedRatingMph: 520,
    reliabilityScorePercent: 99.6,
    escortSecurityLevel: 'Level 5 Armed Diplomatic',
    hubInspectionMinutes: 60,
    weekendTransit: true,
  },
  'Singapore Post Diplomatic Air Priority': {
    name: 'Singapore Post Diplomatic Air Priority',
    code: 'SGP-DIP-AIR',
    category: 'Diplomatic Courier',
    nominalTransitHours: 42,
    speedRatingMph: 560,
    reliabilityScorePercent: 99.5,
    escortSecurityLevel: 'Level 4 Dual-Custody Armored',
    hubInspectionMinutes: 50,
    weekendTransit: true,
  },
  'Sovereign Armored Ground Courier': {
    name: 'Sovereign Armored Ground Courier',
    code: 'SOV-ARM-GRD',
    category: 'Armored Ground',
    nominalTransitHours: 12,
    speedRatingMph: 55,
    reliabilityScorePercent: 99.9,
    escortSecurityLevel: 'Level 4 Dual-Custody Armored',
    hubInspectionMinutes: 20,
    weekendTransit: true,
  }
};

export interface CalculatedTransitETA {
  carrier: CarrierTransitProfile;
  origin: string;
  destination: string;
  stageProgressPercent: number;
  nominalHoursTotal: number;
  elapsedHours: number;
  remainingHours: number;
  remainingMinutes: number;
  formattedEstimatedArrival: string;
  estimatedArrivalDate: Date;
  formattedDateOnly: string;
  formattedTimeOnly: string;
  relativeTimeLabel: string;
  healthAdjustmentHours: number;
  healthStatus: StatusHealth;
  confidenceScore: number;
  transitDistanceEstimatedKm: number;
  weatherDelayRisk: 'Minimal' | 'Moderate' | 'None';
  securityClearanceStatus: 'Cleared & Sealed' | 'In-Flight Escort' | 'Final Hand-Off' | 'Verified Handover';
  breakdown: {
    baseTransitHours: number;
    customsInspectionHours: number;
    securityScanningHours: number;
    lastMileDeliveryHours: number;
    varianceOffsetHours: number;
  };
}

/**
 * Parses GPS coordinates or location names to estimate transit distance in KM
 */
export function estimateRouteDistanceKm(origin: string, destination: string): number {
  const originLower = origin.toLowerCase();
  const destLower = destination.toLowerCase();

  if ((originLower.includes('geneva') || originLower.includes('ch')) && (destLower.includes('new york') || destLower.includes('ny'))) {
    return 6250;
  }
  if ((originLower.includes('london') || originLower.includes('uk')) && (destLower.includes('new york') || destLower.includes('ny'))) {
    return 5570;
  }
  if ((originLower.includes('singapore') || originLower.includes('sg')) && (destLower.includes('new york') || destLower.includes('ny'))) {
    return 15340;
  }
  if (originLower.includes('production') || originLower.includes('manhattan') || originLower.includes('facility')) {
    return 35; // Local armored ground
  }
  return 1200; // Default domestic/regional
}

/**
 * Calculates real-time estimated arrival date and transit matrix
 */
export function calculateEstimatedArrival(
  shipment: ATMCardShipment,
  customCarrierOverride?: string,
  includeWeekendRule: boolean = true
): CalculatedTransitETA {
  // 1. Resolve carrier profile
  const matchedCarrierKey = Object.keys(CARRIER_PROFILES).find(key => 
    shipment.carrier.toLowerCase().includes(key.toLowerCase()) || 
    key.toLowerCase().includes(shipment.carrier.toLowerCase())
  ) || 'Brink’s Sovereign Global Air Express';

  const carrier = customCarrierOverride && CARRIER_PROFILES[customCarrierOverride]
    ? CARRIER_PROFILES[customCarrierOverride]
    : CARRIER_PROFILES[matchedCarrierKey] || CARRIER_PROFILES['Brink’s Sovereign Global Air Express'];

  const origin = shipment.originFacility || 'Primary Mint Vault';
  const destination = `${shipment.destinationAddress.city}, ${shipment.destinationAddress.state}, ${shipment.destinationAddress.country}`;
  const distanceKm = estimateRouteDistanceKm(origin, destination);

  // 2. Stage Progress Weights
  const stageWeights: Record<CardShipmentStage, number> = {
    processing: 0.1,
    shipped: 0.35,
    in_transit: 0.7,
    out_for_delivery: 0.92,
    delivered: 1.0
  };

  const currentWeight = stageWeights[shipment.currentStage] || 0.1;
  const stageProgressPercent = Math.round(currentWeight * 100);

  // 3. Base Transit Duration calculation
  let baseHours = carrier.nominalTransitHours;
  if (distanceKm > 10000) {
    baseHours = Math.max(baseHours, 38);
  } else if (distanceKm > 4000) {
    baseHours = Math.max(baseHours, 24);
  } else if (distanceKm < 100) {
    baseHours = Math.min(baseHours, 8);
  }

  // 4. Health adjustments (weather / customs / traffic)
  let healthAdjustmentHours = 0;
  let weatherDelayRisk: 'Minimal' | 'Moderate' | 'None' = 'None';

  if (shipment.statusHealth === 'delayed') {
    healthAdjustmentHours = 12;
    weatherDelayRisk = 'Moderate';
  } else if (shipment.statusHealth === 'early') {
    healthAdjustmentHours = -4;
    weatherDelayRisk = 'None';
  } else {
    weatherDelayRisk = 'Minimal';
  }

  const customsInspectionHours = carrier.hubInspectionMinutes / 60;
  const securityScanningHours = 0.75;
  const lastMileDeliveryHours = 2.5;

  const totalTransitHours = Math.max(4, baseHours + customsInspectionHours + securityScanningHours + lastMileDeliveryHours + healthAdjustmentHours);
  const elapsedHours = totalTransitHours * currentWeight;
  const remainingHoursRaw = shipment.currentStage === 'delivered' ? 0 : Math.max(0.5, totalTransitHours - elapsedHours);
  const remainingHours = Math.floor(remainingHoursRaw);
  const remainingMinutes = Math.round((remainingHoursRaw - remainingHours) * 60);

  // 5. Dynamic Arrival Date calculation
  const now = new Date();
  const arrivalDate = new Date(now.getTime() + remainingHoursRaw * 60 * 60 * 1000);

  // Business day adjustment if carrier doesn't support weekend priority
  if (!carrier.weekendTransit && !includeWeekendRule) {
    const dayOfWeek = arrivalDate.getDay();
    if (dayOfWeek === 0) { // Sunday -> push to Monday
      arrivalDate.setDate(arrivalDate.getDate() + 1);
    } else if (dayOfWeek === 6) { // Saturday -> push to Monday
      arrivalDate.setDate(arrivalDate.getDate() + 2);
    }
  }

  // Formatting strings
  const dateOptions: Intl.DateTimeFormatOptions = { 
    weekday: 'long', 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  };
  const timeOptions: Intl.DateTimeFormatOptions = { 
    hour: '2-digit', 
    minute: '2-digit',
    timeZoneName: 'short'
  };

  const formattedDateOnly = arrivalDate.toLocaleDateString('en-US', dateOptions);
  const formattedTimeOnly = arrivalDate.toLocaleTimeString('en-US', timeOptions);
  const formattedEstimatedArrival = shipment.currentStage === 'delivered' 
    ? `Delivered on ${shipment.estimatedDeliveryDate} (${shipment.estimatedDeliveryTime})`
    : `${formattedDateOnly} by ${formattedTimeOnly}`;

  // Relative label
  let relativeTimeLabel = '';
  if (shipment.currentStage === 'delivered') {
    relativeTimeLabel = 'Delivery Completed';
  } else if (remainingHours < 2) {
    relativeTimeLabel = `Arriving in ${remainingHours * 60 + remainingMinutes} mins`;
  } else if (remainingHours < 24) {
    relativeTimeLabel = `Arriving Today in ~${remainingHours}h ${remainingMinutes}m`;
  } else if (remainingHours < 48) {
    relativeTimeLabel = `Arriving Tomorrow (${remainingHours}h remaining)`;
  } else {
    const days = Math.ceil(remainingHours / 24);
    relativeTimeLabel = `Arriving in ${days} Business Days`;
  }

  // Security Clearance Status based on stage
  let securityClearanceStatus: 'Cleared & Sealed' | 'In-Flight Escort' | 'Final Hand-Off' | 'Verified Handover' = 'Cleared & Sealed';
  if (shipment.currentStage === 'delivered') {
    securityClearanceStatus = 'Verified Handover';
  } else if (shipment.currentStage === 'out_for_delivery') {
    securityClearanceStatus = 'Final Hand-Off';
  } else if (shipment.currentStage === 'in_transit') {
    securityClearanceStatus = 'In-Flight Escort';
  }

  return {
    carrier,
    origin,
    destination,
    stageProgressPercent,
    nominalHoursTotal: Math.round(totalTransitHours * 10) / 10,
    elapsedHours: Math.round(elapsedHours * 10) / 10,
    remainingHours,
    remainingMinutes,
    formattedEstimatedArrival,
    estimatedArrivalDate: arrivalDate,
    formattedDateOnly,
    formattedTimeOnly,
    relativeTimeLabel,
    healthAdjustmentHours,
    healthStatus: shipment.statusHealth,
    confidenceScore: carrier.reliabilityScorePercent,
    transitDistanceEstimatedKm: distanceKm,
    weatherDelayRisk,
    securityClearanceStatus,
    breakdown: {
      baseTransitHours: baseHours,
      customsInspectionHours: Math.round(customsInspectionHours * 10) / 10,
      securityScanningHours,
      lastMileDeliveryHours,
      varianceOffsetHours: healthAdjustmentHours
    }
  };
}
