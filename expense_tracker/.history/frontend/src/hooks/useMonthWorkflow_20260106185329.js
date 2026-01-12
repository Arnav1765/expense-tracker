import { useMemo, useEffect, useState } from "react";
import { categoryShareExceeded } from "../rules/categoryShareExceeded";
import { categoryMonthOverMonthSpike } from "../rules/categoryMonthOverMonthSpike";
import { missingExpectedCategory } from "../rules/missingExpectedCategory";
import { daySpendSpike } from "../rules/daySpendSpike";
import { missingWeekdaySpend } from "../rules/missingWeekdaySpend";


const REVIEW_STORAGE_KEY = "reviewedMonths";
const loadReviewedMonths = () => {
  try {
    return JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
};

const saveReviewedMonths = (data) => {
  localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(data));
};

const deriveMonthStatus = (month, activeAlerts, reviewedMonths) => {
  const hasCritical = activeAlerts.some(
    (a) => a.severity === "critical"
  );

  if (hasCritical) return "blocked";

  const hasWarning = activeAlerts.some(
    (a) => a.severity === "warning"
  );

  if (hasWarning) return "warning";

  if (reviewedMonths[month]) return "reviewed";

  return "clean";
};

export function useMonthWorkflow({
  expenses,
  monthlyTotals,
  acknowledged,
  expectedCategories,
  selectedMonth,
  selectedYear,
}) {
  const today = new Date();

  const currentMonth = `${selectedYear}-${String(
    selectedMonth + 1
  ).padStart(2, "0")}`;

  const [reviewedMonths, setReviewedMonths] = useState(
    loadReviewedMonths()
  );
  const [unreviewNotice, setUnreviewNotice] = useState(null);

  useEffect(() => {
    saveReviewedMonths(reviewedMonths);
  }, [reviewedMonths]);

  useEffect(() => {
    setUnreviewNotice(null);
  }, [currentMonth]);

  const getPreviousMonthKey = (month) => {
    const [year, m] = month.split("-").map(Number);
    const date = new Date(year, m - 1);
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().slice(0, 7);
  };

  const previousMonthKey = getPreviousMonthKey(currentMonth);
  const previousMonthTotals =
    monthlyTotals[previousMonthKey] || null;

  const monthState = useMemo(() => {
    const monthlyExpenses = expenses.filter((e) =>
      e.date.startsWith(currentMonth)
    );

    const overall = monthlyExpenses.reduce(
      (sum, e) => sum + e.amount,
      0
    );

    const byCategory = {};
    for (const e of monthlyExpenses) {
      byCategory[e.category] =
        (byCategory[e.category] || 0) + e.amount;
    }

    const rules = [
      ...categoryShareExceeded(
        {
          month: currentMonth,
          expenses: monthlyExpenses,
          totals: { overall, byCategory },
        },
        40
      ),
      ...categoryMonthOverMonthSpike(
        {
          month: currentMonth,
          totals: { byCategory },
        },
        previousMonthTotals,
        50,
        500
      ),
      ...missingExpectedCategory(
        {
          totals: { byCategory },
        },
        expectedCategories
      ),
      ...daySpendSpike({ month: currentMonth, expenses: monthlyExpenses },
        500),
        ...missingWeekdaySpend(
            { month: currentMonth, expenses: monthlyExpenses },
            5
          ),
    ];

    return {
      month: currentMonth,
      expenses: monthlyExpenses,
      totals: { overall, byCategory },
      rules,
    };
  }, [expenses, currentMonth, previousMonthTotals, expectedCategories]);
  

  const activeAlerts = monthState.rules.filter((rule) => {
    const key = `${monthState.month}|${rule.ruleId}|${
      rule.evidence?.category || "global"
    }`;
    return !acknowledged[key];
  });
  

  const hasCriticalAlerts = activeAlerts.some(
    (a) => a.severity === "critical"
  );

  const canReviewMonth = !hasCriticalAlerts;

  const monthStatus = deriveMonthStatus(
    monthState.month,
    activeAlerts,
    reviewedMonths
  );

  const markMonthReviewed = () => {
    setReviewedMonths((prev) => ({
      ...prev,
      [currentMonth]: true,
    }));
    setUnreviewNotice(null);
  };

  const autoUnreviewMonthIfNeeded = (month) => {
    setReviewedMonths((prev) => {
      if (!prev[month]) return prev;
      const next = { ...prev };
      delete next[month];
      return next;
    });

    setUnreviewNotice(
      "This month was unmarked as reviewed because expenses were modified."
    );
  };
  const confidenceScore = useMemo(() => {
    let score = 100;
  
    for (const alert of activeAlerts) {
      if (alert.severity === "critical") score -= 30;
      if (alert.severity === "warning") score -= 10;
    }
  
    if (!reviewedMonths[currentMonth]) {
      score -= 10;
    }
  
    return Math.max(0, score);
  }, [activeAlerts, reviewedMonths, currentMonth]);
  const confidenceByMonth = useMemo(() => {
    const result = {};
  
    for (const month of Object.keys(monthlyTotals)) {
      // Skip months without expenses
      if (!monthlyTotals[month]) continue;
  
      // Recompute alerts for that month (same logic, different input)
      const monthExpenses = expenses.filter(e =>
        e.date.startsWith(month)
      );
  
      if (monthExpenses.length === 0) continue;
  
      let score = 100;
  
      // Very conservative: use totals only for now
      // (rules already validated on current month)
      score -= 10; // baseline uncertainty
  
      result[month] = Math.max(0, score);
    }
  
    return result;
  }, [monthlyTotals, expenses]);
  
  

  return {
    currentMonth,
    monthState,
    activeAlerts,
    monthStatus,
    canReviewMonth,
    reviewedMonths,
    unreviewNotice,
    confidenceScore,
    confidenceByMonth,
    markMonthReviewed,
    autoUnreviewMonthIfNeeded,
  };
}
