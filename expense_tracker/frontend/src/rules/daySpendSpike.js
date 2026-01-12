export function daySpendSpike({ month, expenses }, threshold) {
    const byDay = {};
  
    for (const e of expenses) {
      if (!byDay[e.date]) byDay[e.date] = 0;
      byDay[e.date] += e.amount;
    }
  
    return Object.entries(byDay)
      .filter(([, total]) => total >= threshold)
      .map(([date, total]) => ({
        ruleId: "day-spend-spike",
        severity: "warning",
        message: `High spending on ${date}: $${total}`,
        evidence: { date, total },
        month,
      }));
  }
  