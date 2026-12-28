import type { Work } from './puzzle.js';
export type Field =
  | Work
  | { device: 'loom'; capacities?: number[]; from: string[]; to: string[]; pulse: string[] }
  | {
      device: 'wake' | 'lens';
      press?: boolean;
      sites: [string, string][];
      slots: number;
      alarm?: [number, string];
    }
  | {
      device: 'dial';
      axes: [string, string];
      marks: [string[], string[]];
      units: [string, string];
      readings: [number, number][];
      goals: [number, number];
      style: 'slope' | 'race' | 'scale' | 'tower';
      legend: string;
    };
export interface Crisis {
  guild: string;
  people: [string, string];
  count: [number, number];
  speaker: string;
  news: string;
  debt?: string;
  urgent?: number;
}
export type Instrument =
  | { kind: 'field'; field: Field }
  | { kind: 'sort'; items: string[]; bins: string[] }
  | { kind: 'sequence'; items: string[]; slots: number }
  | { kind: 'carve'; items: string[]; slots: number; target: string }
  | { kind: 'evidence'; items: string[]; notes: string[]; slots: number }
  | { kind: 'mask'; items: string[]; slots: number }
  | {
      kind: 'experiment';
      axes: [string, string];
      settings: [string[], string[]];
      metrics: [string, string];
      readings: [number, number][];
      limits: [number, number];
      minimize: [boolean, boolean];
    }
  | { kind: 'dispatch'; jobs: [name: string, work: number, due: number][]; workers: number }
  | { kind: 'hearing'; cases: [person: string, score: number, danger: boolean][]; penalty: number }
  | { kind: 'ward'; items: string[]; cases: [name: string, tests: number[], permit: boolean][] }
  | {
      kind: 'compare';
      items: string[];
      units: [string, string];
      readings: [number, number][];
      limit: number;
      maximize: boolean;
    };
export type Incident = Instrument & {
  title: string;
  task: string;
  hint: string;
  lead?: string;
  effect: string;
  live?: number;
  reactions?: string[];
  forecast?: [string, string, string, string];
  prospects?: [string, string];
  interruption?: { at: number; job: number; text: string };
  demonstration?:
    | { kind: 'urn'; symbols: string[] }
    | { kind: 'mix'; keys: string[]; values: number[]; weights: number[][] }
    | { kind: 'timeline'; stages: string[]; times: number[][] }
    | { kind: 'voices'; total: number }
    | { kind: 'recall'; relevant: number[]; top: number }
    | { kind: 'prefix'; next: string[] }
    | { kind: 'scroll'; positions: number[] }
    | { kind: 'flags'; colors: string[]; directions: string[] }
    | { kind: 'speaker'; captains: string[]; line: string };
};
export interface Mission {
  board: Incident;
  prefix: number[];
  index: number;
  total: number;
  previous?: string;
  lead?: string;
  scout?: string;
  history?: string;
  crisis?: Crisis;
  alternative?: Incident;
  strike?: string;
  consequence?: string;
  round?: number;
}
export function schedule(jobs: [string, number, number][], workers: number, order: number[]) {
  const ends = Array<number>(workers).fill(0);
  return order.map((i) => {
    const [name, work, due] = jobs[i];
    const worker = ends.indexOf(Math.min(...ends));
    const start = ends[worker];
    ends[worker] += work;
    return { name, start, finish: ends[worker], due, worker };
  });
}
export function hearing(cases: [string, number, boolean][], penalty: number, threshold: number) {
  const missed = cases.filter(([, score, danger]) => danger && score < threshold).length;
  const falseAlarms = cases.filter(([, score, danger]) => !danger && score >= threshold).length;
  return { missed, falseAlarms, loss: missed * penalty + falseAlarms };
}
