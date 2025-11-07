type UpdateStreakArgs = {
  streak: string[];
  highestStreak: number;
  setStreak: (next: string[]) => void;
  setHighestStreak: (next: number) => void;
  activityDate?: Date;
};

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function normalizeToLocalMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function formatYMD(date: Date): string {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}-${m}-${d}`;
}

function parseYMD(key: string): Date {
  const [y, m, d] = key.split("-").map((v) => parseInt(v, 10));
  // Months in JS Date are 0-based
  return new Date(y, (m || 1) - 1, d || 1);
}

function diffDays(a: Date, b: Date): number {
  const aMid = normalizeToLocalMidnight(a).getTime();
  const bMid = normalizeToLocalMidnight(b).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((bMid - aMid) / msPerDay);
}

export function updateStreak(args: UpdateStreakArgs): void {
  const {
    streak: existingStreak,
    highestStreak,
    setStreak,
    setHighestStreak,
    activityDate = new Date(),
  } = args;

  const todayKey = formatYMD(activityDate);
  const safeStreak = Array.isArray(existingStreak) ? [...existingStreak] : [];

  if (safeStreak.length === 0) {
    const next = [todayKey];
    setStreak(next);
    if ((highestStreak || 0) < 1) setHighestStreak(1);
    return;
  }

  const lastKey = safeStreak[safeStreak.length - 1];
  if (lastKey === todayKey) {
    // Already counted today
    return;
  }

  const lastDate = parseYMD(lastKey);
  const todayDate = normalizeToLocalMidnight(activityDate);
  const delta = diffDays(lastDate, todayDate);

  if (delta === 1) {
    const next = [...safeStreak, todayKey];
    setStreak(next);
    if (next.length > (highestStreak || 0)) setHighestStreak(next.length);
    return;
  }

  if (delta > 1) {
    // Streak broken; start a new streak from today
    const next = [todayKey];
    setStreak(next);
    if (next.length > (highestStreak || 0)) setHighestStreak(next.length);
    return;
  }

  // delta < 0 (activity date before last recorded day) – ignore to keep monotonic sequence
}

export function getCurrentStreakLength(streak: string[]): number {
  return Array.isArray(streak) ? streak.length : 0;
}

export function getHighestStreak(highestStreak: number): number {
  return typeof highestStreak === "number" ? highestStreak : 0;
}

export function isLastStreakToday(streak: string[], now: Date = new Date()): boolean {
  if (!Array.isArray(streak) || streak.length === 0) return false;
  const lastKey = streak[streak.length - 1];
  return lastKey === formatYMD(now);
}


