/**
 * Price Tracking & Target Rate Alert Service for Currency Converter
 * Handles persistent storage, real-time rate monitoring, and automated notifications
 * when currency pairs cross target exchange rate thresholds.
 */

import { EXCHANGE_RATES } from '../components/constants';

export type RateCondition = 'ABOVE' | 'BELOW';

export interface PriceTrackingAlert {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  targetRate: number;
  condition: RateCondition;
  createdRate: number;
  createdAt: string;
  isActive: boolean;
  isTriggered: boolean;
  triggeredAt?: string;
  triggeredRate?: number;
  notifyInApp: boolean;
  notifyBrowser: boolean;
  notifySound: boolean;
  notes?: string;
}

const STORAGE_KEY = 'fpb_currency_swap_rate_alerts';

class PriceTrackerService {
  private listeners: Set<(alerts: PriceTrackingAlert[]) => void> = new Set();
  private lastTriggeredAlerts: Set<string> = new Set();

  /**
   * Retrieves all saved price alerts from localStorage
   */
  public getAlerts(): PriceTrackingAlert[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('[PriceTrackerService] Failed to load alerts:', e);
    }

    // Default initial alerts
    const initialAlerts: PriceTrackingAlert[] = [
      {
        id: 'alert_eur_usd_default',
        fromCurrency: 'EUR',
        toCurrency: 'USD',
        targetRate: 1.0950,
        condition: 'ABOVE',
        createdRate: 1.0870,
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        isActive: true,
        isTriggered: false,
        notifyInApp: true,
        notifyBrowser: true,
        notifySound: true,
        notes: 'Target rate for portfolio euro rebalancing'
      },
      {
        id: 'alert_btc_usd_default',
        fromCurrency: 'BTC',
        toCurrency: 'USD',
        targetRate: 67500.00,
        condition: 'ABOVE',
        createdRate: 64230.00,
        createdAt: new Date(Date.now() - 7200000).toISOString(),
        isActive: true,
        isTriggered: false,
        notifyInApp: true,
        notifyBrowser: true,
        notifySound: true,
        notes: 'BTC resistance break alert'
      }
    ];

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialAlerts));
    } catch (e) {
      console.warn('[PriceTrackerService] Failed to seed default alerts:', e);
    }

    return initialAlerts;
  }

  /**
   * Retrieves all active (untriggered and enabled) alerts
   */
  public getActiveAlerts(): PriceTrackingAlert[] {
    return this.getAlerts().filter(a => a.isActive && !a.isTriggered);
  }

  /**
   * Persists alerts to localStorage and notifies listeners
   */
  public saveAlerts(alerts: PriceTrackingAlert[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
      this.notifyListeners(alerts);
      window.dispatchEvent(new CustomEvent('fpb_price_alerts_updated', { detail: alerts }));
    } catch (e) {
      console.warn('[PriceTrackerService] Failed to save alerts:', e);
    }
  }

  /**
   * Adds a new price tracking alert
   */
  public addAlert(alertData: Omit<PriceTrackingAlert, 'id' | 'createdAt' | 'isActive' | 'isTriggered'>): PriceTrackingAlert {
    const alerts = this.getAlerts();
    const newAlert: PriceTrackingAlert = {
      ...alertData,
      id: `alert_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      isActive: true,
      isTriggered: false
    };

    const updated = [newAlert, ...alerts];
    this.saveAlerts(updated);
    return newAlert;
  }

  /**
   * Finds alerts for a specific currency pair
   */
  public getAlertsForPair(from: string, to: string): PriceTrackingAlert[] {
    const alerts = this.getAlerts();
    return alerts.filter(
      a => a.fromCurrency.toUpperCase() === from.toUpperCase() && 
           a.toCurrency.toUpperCase() === to.toUpperCase()
    );
  }

  /**
   * Updates an alert by ID
   */
  public updateAlert(id: string, updates: Partial<PriceTrackingAlert>): void {
    const alerts = this.getAlerts();
    const updated = alerts.map(a => a.id === id ? { ...a, ...updates } : a);
    this.saveAlerts(updated);
  }

  /**
   * Toggles an alert active/inactive
   */
  public toggleAlert(id: string): boolean {
    const alerts = this.getAlerts();
    let newState = false;
    const updated = alerts.map(a => {
      if (a.id === id) {
        newState = !a.isActive;
        return { ...a, isActive: newState, isTriggered: newState ? false : a.isTriggered };
      }
      return a;
    });
    this.saveAlerts(updated);
    return newState;
  }

  /**
   * Deletes an alert by ID
   */
  public deleteAlert(id: string): void {
    const alerts = this.getAlerts();
    const updated = alerts.filter(a => a.id !== id);
    this.saveAlerts(updated);
  }

  /**
   * Computes exchange rate between two currencies given current rates dictionary
   */
  public calculateRate(from: string, to: string, ratesMap: Record<string, number> = {}): number {
    let fromUSD = 1;
    let toUSD = 1;

    // Crypto handling
    if (from === 'BTC') fromUSD = 1 / (ratesMap['BTC'] || 0.000015);
    else if (from === 'ETH') fromUSD = 1 / (ratesMap['ETH'] || 0.00029);
    else if (from === 'SOL') fromUSD = 145.80;
    else if (from === 'XRP') fromUSD = 0.58;
    else {
      const r = ratesMap[from] || EXCHANGE_RATES[from] || 1;
      fromUSD = 1 / r;
    }

    if (to === 'BTC') toUSD = 1 / (ratesMap['BTC'] || 0.000015);
    else if (to === 'ETH') toUSD = 1 / (ratesMap['ETH'] || 0.00029);
    else if (to === 'SOL') toUSD = 145.80;
    else if (to === 'XRP') toUSD = 0.58;
    else {
      const r = ratesMap[to] || EXCHANGE_RATES[to] || 1;
      toUSD = 1 / r;
    }

    const calculated = fromUSD / toUSD;
    return Math.max(0.000001, calculated);
  }

  /**
   * Evaluates all active alerts against current exchange rates
   * Triggers callback and notifications for any reached targets
   */
  public checkAlerts(
    ratesMap: Record<string, number>,
    onTrigger?: (alert: PriceTrackingAlert, currentRate: number) => void
  ): PriceTrackingAlert[] {
    const alerts = this.getAlerts();
    const triggeredList: PriceTrackingAlert[] = [];
    let stateChanged = false;

    const updatedAlerts = alerts.map(alert => {
      if (!alert.isActive || alert.isTriggered) {
        return alert;
      }

      const currentRate = this.calculateRate(alert.fromCurrency, alert.toCurrency, ratesMap);
      const isBreached =
        alert.condition === 'ABOVE'
          ? currentRate >= alert.targetRate
          : currentRate <= alert.targetRate;

      if (isBreached) {
        stateChanged = true;
        const triggeredAlert: PriceTrackingAlert = {
          ...alert,
          isTriggered: true,
          triggeredAt: new Date().toISOString(),
          triggeredRate: currentRate
        };

        triggeredList.push(triggeredAlert);

        // Play audio chime if configured
        if (alert.notifySound) {
          this.playAlertChime();
        }

        // Browser push if configured
        if (alert.notifyBrowser) {
          this.dispatchBrowserNotification(triggeredAlert, currentRate);
        }

        if (onTrigger) {
          onTrigger(triggeredAlert, currentRate);
        }

        return triggeredAlert;
      }

      return alert;
    });

    if (stateChanged) {
      this.saveAlerts(updatedAlerts);
    }

    return triggeredList;
  }

  /**
   * Simulates immediate trigger of an alert for testing and demonstration
   */
  public simulateAlertTrigger(
    alertId: string,
    onTrigger?: (alert: PriceTrackingAlert, currentRate: number) => void
  ): PriceTrackingAlert | null {
    const alerts = this.getAlerts();
    const alert = alerts.find(a => a.id === alertId);
    if (!alert) return null;

    const simulatedRate =
      alert.condition === 'ABOVE'
        ? alert.targetRate * 1.0025
        : alert.targetRate * 0.9975;

    const updatedAlert: PriceTrackingAlert = {
      ...alert,
      isTriggered: true,
      triggeredAt: new Date().toISOString(),
      triggeredRate: simulatedRate
    };

    this.updateAlert(alertId, {
      isTriggered: true,
      triggeredAt: new Date().toISOString(),
      triggeredRate: simulatedRate
    });

    if (alert.notifySound) {
      this.playAlertChime();
    }

    if (alert.notifyBrowser) {
      this.dispatchBrowserNotification(updatedAlert, simulatedRate);
    }

    if (onTrigger) {
      onTrigger(updatedAlert, simulatedRate);
    }

    return updatedAlert;
  }

  /**
   * Synthesizes audio harmonic chime for triggered alerts
   */
  public playAlertChime(): void {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const playTone = (freq: number, start: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(0, now + start);
        gain.gain.linearRampToValueAtTime(0.2, now + start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur);
      };

      // Play chime sequence: A5 -> C#6 -> E6
      playTone(880, 0, 0.35);
      playTone(1108.73, 0.12, 0.35);
      playTone(1318.51, 0.24, 0.55);
    } catch (e) {
      console.warn('[PriceTrackerService] Audio chime unavailable:', e);
    }
  }

  /**
   * Sends desktop browser notification if permitted
   */
  public dispatchBrowserNotification(alert: PriceTrackingAlert, currentRate: number): void {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    try {
      const decimals = currentRate > 100 ? 2 : 4;
      const formattedRate = currentRate.toFixed(decimals);
      const conditionSymbol = alert.condition === 'ABOVE' ? '≥' : '≤';

      new Notification(`🎯 Price Target Hit: ${alert.fromCurrency}/${alert.toCurrency}`, {
        body: `Exchange rate is now ${formattedRate} (Target: ${conditionSymbol} ${alert.targetRate.toFixed(decimals)}). Ready for execution.`,
        icon: '/favicon.ico',
        tag: `price-alert-${alert.id}-${Date.now()}`
      });
    } catch (e) {
      console.warn('[PriceTrackerService] Browser notification failed:', e);
    }
  }

  /**
   * Subscription for components to react to alert list updates
   */
  public subscribe(listener: (alerts: PriceTrackingAlert[]) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(alerts: PriceTrackingAlert[]): void {
    this.listeners.forEach(fn => {
      try {
        fn(alerts);
      } catch (e) {
        console.error('[PriceTrackerService] Listener error:', e);
      }
    });
  }
}

export const priceTrackerService = new PriceTrackerService();
