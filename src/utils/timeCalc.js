/**
 * Pure JavaScript relationship time & monthsary calculation utilities.
 */

export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return new Date(2025, 5, 14, 0, 0, 0);
  }
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date(2025, 5, 14, 0, 0, 0);
  }
  const [year, month, day] = parts;
  return new Date(year, month - 1, day, 0, 0, 0);
}

export function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function addMonthsClamped(baseDate, monthsToAdd) {
  const targetYear = baseDate.getFullYear();
  const targetMonth = baseDate.getMonth() + monthsToAdd;
  const normalized = new Date(targetYear, targetMonth, 1, baseDate.getHours(), baseDate.getMinutes(), baseDate.getSeconds());
  const maxDay = getDaysInMonth(normalized.getFullYear(), normalized.getMonth());
  normalized.setDate(Math.min(baseDate.getDate(), maxDay));
  return normalized;
}

export function calculateRelationshipDuration(startDateStr, now = new Date()) {
  const start = parseLocalDate(startDateStr);

  if (now.getTime() < start.getTime()) {
    return {
      isFuture: true,
      years: 0,
      months: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMonths: 0,
      totalDays: 0,
      totalHours: 0,
      nextMonthsaryDate: start,
      nextMonthsaryNumber: 1,
      isMonthsaryToday: false,
      countdown: { days: 0, hours: 0, minutes: 0, seconds: 0 },
      cycleProgress: 0,
    };
  }

  // Exact calendar breakdown (years, months, days, hours, minutes, seconds)
  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();
  let hours = now.getHours() - start.getHours();
  let minutes = now.getMinutes() - start.getMinutes();
  let seconds = now.getSeconds() - start.getSeconds();

  if (seconds < 0) {
    seconds += 60;
    minutes -= 1;
  }
  if (minutes < 0) {
    minutes += 60;
    hours -= 1;
  }
  if (hours < 0) {
    hours += 24;
    days -= 1;
  }
  if (days < 0) {
    const prevMonthLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const totalMonths = years * 12 + months;
  const diffMs = now.getTime() - start.getTime();
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));

  // Next monthsary calculation
  const isMonthsaryToday =
    now.getDate() === Math.min(start.getDate(), getDaysInMonth(now.getFullYear(), now.getMonth())) &&
    totalMonths >= 0;

  let nextMonthsaryNumber = totalMonths + 1;
  let prevAnchor = addMonthsClamped(start, totalMonths);
  let nextAnchor = addMonthsClamped(start, nextMonthsaryNumber);

  // Guard edge case if now >= nextAnchor due to clamping
  while (now.getTime() >= nextAnchor.getTime()) {
    nextMonthsaryNumber += 1;
    prevAnchor = nextAnchor;
    nextAnchor = addMonthsClamped(start, nextMonthsaryNumber);
  }

  const remainingMs = Math.max(0, nextAnchor.getTime() - now.getTime());
  const cDays = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
  const cHours = Math.floor((remainingMs / (1000 * 60 * 60)) % 24);
  const cMinutes = Math.floor((remainingMs / (1000 * 60)) % 60);
  const cSeconds = Math.floor((remainingMs / 1000) % 60);

  const cycleSpanMs = Math.max(1, nextAnchor.getTime() - prevAnchor.getTime());
  const elapsedInCycleMs = Math.max(0, now.getTime() - prevAnchor.getTime());
  const cycleProgress = Math.min(100, Math.max(0, (elapsedInCycleMs / cycleSpanMs) * 100));

  return {
    isFuture: false,
    years,
    months,
    days,
    hours,
    minutes,
    seconds,
    totalMonths,
    totalDays,
    totalHours,
    nextMonthsaryDate: nextAnchor,
    nextMonthsaryNumber,
    isMonthsaryToday,
    countdown: {
      days: cDays,
      hours: cHours,
      minutes: cMinutes,
      seconds: cSeconds,
    },
    cycleProgress,
  };
}

export function formatReadableDate(dateInput) {
  const date = typeof dateInput === 'string' ? parseLocalDate(dateInput) : dateInput;
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function padTwo(num) {
  return String(num).padStart(2, '0');
}
