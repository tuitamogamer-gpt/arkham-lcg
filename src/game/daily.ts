import { PLAYABLE_INVESTIGATORS } from "./data";

// Every client rotates through the entire roster on the same UTC calendar.
// The case identity is assigned separately, so retries never overwrite a save.
export function dailyCase(now = new Date()) {
  const day = Math.floor(now.getTime() / 86400000);
  const count = PLAYABLE_INVESTIGATORS.length;
  return {
    date: now.toISOString().slice(0, 10),
    investigator: PLAYABLE_INVESTIGATORS[((day % count) + count) % count],
    seed: Math.imul(day + 1, 2654435761) >>> 0 || 1,
    difficulty: "standard" as const,
  };
}
export type DailyCase = ReturnType<typeof dailyCase>;

export function validDailyDate(value: unknown) {
  if (value === undefined) return true;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
