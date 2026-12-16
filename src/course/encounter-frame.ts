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
  title: string;
  actions: Action[];
  lines?: string[];
  progress?: string;
  phase?: number;
  message?: string;
  guidance?: string;
  order?: number[];
  failed?: boolean;
}
