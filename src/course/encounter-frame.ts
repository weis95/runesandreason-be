import type { Mission } from './incident.js';
interface Action {
  label: string;
  moves: number[];
  submit?: boolean;
  control?: 'utility' | 'confirm';
  active?: boolean;
  position?: number;
  disabled?: boolean;
}
export interface Frame {
  mission?: Mission;
  title: string;
  actions: Action[];
  lines?: string[];
  progress?: string;
  phase?: number;
  message?: string;
  guidance?: string;
  danger?: boolean;
  workshop?: boolean;
  furnaces?: { rate: number; fuel: number }[];
  trials?: { alarms: number[]; misses: number[]; penalty: number };
  instrument?: 'forge' | 'vault' | 'trail' | 'watch' | 'spire' | 'tribunal' | 'gate';
  gauges?: { label: string; value: number; target: number; limit?: boolean }[];
  slots?: number;
  attack?: string;
  hint?: string;
  failed?: boolean;
}
