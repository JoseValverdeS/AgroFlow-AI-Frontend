export type IrrigationStatus = 'scheduled' | 'running' | 'completed' | 'cancelled';

export interface IrrigationWindow {
  startsAt: string;
  durationMinutes: number;
  liters: number;
}

export interface IrrigationPlan {
  id: string;
  zoneId: string;
  status: IrrigationStatus;
  windows: IrrigationWindow[];
  createdBy: string;
  createdAt: string;
}
