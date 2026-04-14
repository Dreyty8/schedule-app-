import { Day } from "./types";

export const DAYS: Day[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const TIME_SLOTS = [
  "6:00 am - 8:00 am",
  "8:00 am - 10:00 am",
  "10:00 am - 12:00 pm",
  "12:00 pm - 3:00 pm",
  "3:00 pm - 6:00 pm",
  "6:00 pm - 8:00 pm",
  "8:00 pm - 10:00 pm",
];

export const SUBJECTS = ["Math", "Art", "Science", "History", "English", "Physical Education", "Music", "Other"];

export const SUBJECT_COLORS: Record<string, string> = {
  Math: "bg-cyan-50 text-cyan-700 border-cyan-200 border-l-cyan-500 hover:bg-cyan-100",
  Art: "bg-sky-50 text-sky-700 border-sky-200 border-l-sky-500 hover:bg-sky-100",
  Science: "bg-blue-50 text-blue-700 border-blue-200 border-l-blue-500 hover:bg-blue-100",
  History: "bg-teal-50 text-teal-700 border-teal-200 border-l-teal-500 hover:bg-teal-100",
  English: "bg-indigo-50 text-indigo-700 border-indigo-200 border-l-indigo-500 hover:bg-indigo-100",
  "Physical Education": "bg-blue-100 text-blue-800 border-blue-300 border-l-blue-600 hover:bg-blue-200",
  Music: "bg-cyan-100 text-cyan-800 border-cyan-300 border-l-cyan-600 hover:bg-cyan-200",
  Default: "bg-slate-50 text-slate-700 border-slate-200 border-l-slate-500 hover:bg-slate-100",
};
