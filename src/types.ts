export type Day = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export interface StudentEntry {
  id: string;
  name: string;
  subject: string;
  color?: string;
}

export interface ScheduleEntry {
  id?: string;
  day: Day;
  timeSlot: string;
  students: StudentEntry[];
  userId: string;
}
