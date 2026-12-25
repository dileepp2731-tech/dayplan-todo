export interface SimpleTask {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  /** HH:mm (24h) */
  startTime: string;
  /** HH:mm (24h) */
  endTime: string;
  completed: boolean;
}
