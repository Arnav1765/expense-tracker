import { isWeekday } from "../utils/dateUtils";

export function missingWeekdaySpend({ month, expenses }, minDays = 5) {
  const byDay = {};
  for (const e of expenses) {
    byDay[e.date] = (byDay[e.date] || 0) + e.amount;
  }

  const days = Object.keys(byDay).sort();

  // Count weekdays with spend
  const weekdaySpendDays = days.filter(
    d => isWeekday(d) && byDay[d] > 0
  );

  // If user doesn’t have enough history, skip
  if (weekdaySpendDays.length < minDays) return [];

  const missingDays = days.filter(
    d => isWeekday(d) && !byDay[d]
  );

  return missingDays.map(date => ({
    ruleId: "missing-weekday-spend",
    severity: "warning",
    message: `No spending recorded on weekday ${date}`,
    evidence: { date },
    month,
  }));
}
