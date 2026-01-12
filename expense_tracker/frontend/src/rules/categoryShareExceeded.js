export function categoryShareExceeded(monthState, thresholdPercent = 40) {
    const results = [];
  
    const total = monthState.totals.overall;
    if (total === 0) return results;
  
    for (const [category, amount] of Object.entries(
      monthState.totals.byCategory
    )) {
      const percentage = (amount / total) * 100;
  
      if (percentage > thresholdPercent) {
        results.push({
          ruleId: "CATEGORY_SHARE_EXCEEDED",
          severity: "warning",
          message: `${category} accounts for ${percentage.toFixed(
            1
          )}% of this month's spending`,
          evidence: {
            category,
            amount,
            percentage,
          },
        });
      }
    }
  
    return results;
  }
  