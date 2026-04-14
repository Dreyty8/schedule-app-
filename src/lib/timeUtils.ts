/**
 * Parses a time string like "6:30 am" into minutes from midnight.
 */
export function parseTimeToMinutes(timeStr: string): number {
  const match = timeStr.toLowerCase().match(/(\d+):(\d+)\s*(am|pm)/);
  if (!match) return 0;

  let [_, hours, minutes, period] = match;
  let h = parseInt(hours, 10);
  const m = parseInt(minutes, 10);

  if (period === "pm" && h !== 12) h += 12;
  if (period === "am" && h === 12) h = 0;

  return h * 60 + m;
}

/**
 * Parses a time slot string like "6:30 am - 8:00 am" and returns the start time in minutes.
 */
export function getStartTimeFromSlot(slot: string): number {
  const startTimeStr = slot.split("-")[0].trim();
  return parseTimeToMinutes(startTimeStr);
}

/**
 * Sorts an array of time slot strings chronologically.
 */
export function sortTimeSlots(slots: string[]): string[] {
  return [...slots].sort((a, b) => getStartTimeFromSlot(a) - getStartTimeFromSlot(b));
}
