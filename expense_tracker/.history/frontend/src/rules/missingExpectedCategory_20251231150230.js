export function missingExpectedCategory(
    monthState,
    expectedCategories
  ) {
    const results = [];
  
    const presentCategories = new Set(
      Object.keys(monthState.totals.byCategory)
    );
  
    for (const category of expectedCategories) {
      if (!presentCategories.has(category)) {
        results.push({
          ruleId: "MISSING_EXPECTED_CATEGORY",
          severity: "critical",
          message: `No ${category} expense recorded for this month`,
          evidence: {
            category,
          },
        });
      }
    }
  
    return results;
  }
  