export function isWeekday(dateStr) {
    const day = new Date(dateStr).getDay();
    return day !== 0 && day !== 6; // Mon–Fri
  }
  