interface Action {
  label: string;
  moves: number[];
  submit?: boolean;
  active?: boolean;
  disabled?: boolean;
}
export interface Frame {
  title: string;
  actions: Action[];
  lines?: string[];
  phase?: number;
  message?: string;
  guidance?: string;
  order?: number[];
  failed?: boolean;
}
