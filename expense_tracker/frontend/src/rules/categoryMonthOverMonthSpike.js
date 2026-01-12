export function categoryMonthOverMonthSpike(
    currentMonthState,
    previousMonthTotals,
    thresholdPercent = 50,
    minBaseAmount = 500
  ) {
    const results = [];
  
    if (!previousMonthTotals) return results;
  
    const currentCategories = currentMonthState.totals.byCategory;
  
    for (const [category, currentAmount] of Object.entries(currentCategories)) {
      const previousAmount = previousMonthTotals[category];
  
      if (!previousAmount) continue;
      if (previousAmount < minBaseAmount) continue;
  
      const percentageIncrease =
        ((currentAmount - previousAmount) / previousAmount) * 100;
  
      if (percentageIncrease > thresholdPercent) {
        results.push({
          ruleId: "CATEGORY_MOM_SPIKE",
          severity: "warning",
          message: `${category} spending increased by ${percentageIncrease.toFixed(
            1
          )}% compared to last month`,
          evidence: {
            category,
            previousAmount,
            currentAmount,
            percentageIncrease,
          },
        });
      }
    }
  
    return results;
  }
  