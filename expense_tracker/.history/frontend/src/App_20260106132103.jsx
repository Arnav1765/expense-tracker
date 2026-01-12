import { useEffect, useState, useMemo } from "react";

/* ===== Chart.js setup ===== */
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";

import { Pie, Line } from "react-chartjs-2";
import { categoryShareExceeded } from "./rules/categoryShareExceeded";
import { categoryMonthOverMonthSpike } from "./rules/categoryMonthOverMonthSpike";
import { missingExpectedCategory } from "./rules/missingExpectedCategory";

ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend
);

/* =========================
   STORAGE
   ========================= */
const REVIEW_STORAGE_KEY = "reviewedMonths";
const ACK_STORAGE_KEY = "acknowledgedAlerts";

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

const loadAcknowledgements = () => {
  try {
    return JSON.parse(localStorage.getItem(ACK_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
};

const saveAcknowledgements = (acks) => {
  localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(acks));
};

const deriveMonthStatus = (month, activeAlerts, reviewedMonths) => {
  const hasCritical = activeAlerts.some(a => a.severity === "critical");
  if (hasCritical) return "blocked";

  const hasWarning = activeAlerts.some(a => a.severity === "warning");
  if (hasWarning) return "warning";

  if (reviewedMonths[month]) return "reviewed";
  return "clean";
};

function App() {
  const [expenses, setExpenses] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState({});
  const [monthlyTotals, setMonthlyTotals] = useState({});
  const [editingId, setEditingId] = useState(null);

  /* ===== Acknowledgements ===== */
  const [reviewedMonths, setReviewedMonths] = useState(loadReviewedMonths());
  const [acknowledged, setAcknowledged] = useState(loadAcknowledgements());
  const [unreviewNotice, setUnreviewNotice] = useState(null);

  useEffect(() => {
    saveReviewedMonths(reviewedMonths);
  }, [reviewedMonths]);

  useEffect(() => {
    saveAcknowledgements(acknowledged);
  }, [acknowledged]);

  /* ===== Month selection ===== */
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  const currentMonth = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}`;

  useEffect(() => {
    setUnreviewNotice(null);
  }, [currentMonth]);

  const MONTHS = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];

  const YEARS = Array.from({ length: 5 }, (_, i) => today.getFullYear() - 3 + i);

  const EXPECTED_MONTHLY_CATEGORIES = ["rent", "internet"];

  const getPreviousMonthKey = (month) => {
    const [year, m] = month.split("-").map(Number);
    const date = new Date(year, m - 1);
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().slice(0, 7);
  };

  const previousMonthTotals =
    monthlyTotals[getPreviousMonthKey(currentMonth)] || null;

  /* ===== MONTH STATE ===== */
  const monthState = useMemo(() => {
    const monthlyExpenses = expenses.filter(e =>
      e.date.startsWith(currentMonth)
    );

    const overall = monthlyExpenses.reduce((s, e) => s + e.amount, 0);

    const byCategory = {};
    for (const e of monthlyExpenses) {
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
    }

    const rules = [
      ...categoryShareExceeded(
        { month: currentMonth, expenses: monthlyExpenses, totals: { overall, byCategory } },
        40
      ),
      ...categoryMonthOverMonthSpike(
        { month: currentMonth, totals: { byCategory } },
        previousMonthTotals,
        50,
        500
      ),
      ...missingExpectedCategory(
        { totals: { byCategory } },
        EXPECTED_MONTHLY_CATEGORIES
      ),
    ];

    return { month: currentMonth, expenses: monthlyExpenses, totals: { overall, byCategory }, rules };
  }, [expenses, currentMonth, previousMonthTotals]);

  const getAlertKey = (month, rule) =>
    `${month}|${rule.ruleId}|${rule.evidence?.category || "global"}`;

  const activeAlerts = monthState.rules.filter(
    r => !acknowledged[getAlertKey(monthState.month, r)]
  );

  const monthStatus = deriveMonthStatus(
    monthState.month,
    activeAlerts,
    reviewedMonths
  );

  const canReviewMonth = !activeAlerts.some(a => a.severity === "critical");

  const markMonthReviewed = () => {
    setReviewedMonths(prev => ({ ...prev, [currentMonth]: true }));
    setUnreviewNotice(null);
  };

  const autoUnreviewMonthIfNeeded = () => {
    if (!reviewedMonths[currentMonth]) return;
    const next = { ...reviewedMonths };
    delete next[currentMonth];
    setReviewedMonths(next);
    setUnreviewNotice("This month was unmarked as reviewed because expenses were modified.");
  };

  /* ===== Fetching ===== */
  const fetchExpenses = () => {
    fetch("http://127.0.0.1:8000/expenses")
      .then(r => r.json())
      .then(setExpenses);
  };

  const fetchAnalytics = () => {
    fetch("http://127.0.0.1:8000/analytics/categories")
      .then(r => r.json())
      .then(setCategoryTotals);

    fetch("http://127.0.0.1:8000/analytics/monthly")
      .then(r => r.json())
      .then(setMonthlyTotals);
  };

  useEffect(() => {
    fetchExpenses();
    fetchAnalytics();
  }, []);

  /* ===== UI ===== */
  const monthlyExpenses = monthState.expenses;
  const monthlyTotal = monthState.totals.overall;

  return (
    <div style={{ padding: "2rem" }}>
      <h1>Expense Tracker</h1>

      <select value={selectedMonth} onChange={e => setSelectedMonth(+e.target.value)}>
        {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
      </select>

      <select value={selectedYear} onChange={e => setSelectedYear(+e.target.value)}>
        {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
      </select>

      <p>Status: {monthStatus}</p>

      {monthStatus !== "reviewed" && (
        <button disabled={!canReviewMonth} onClick={markMonthReviewed}>
          Mark as reviewed
        </button>
      )}

      {unreviewNotice && <p>{unreviewNotice}</p>}

      <h3>Total: ${monthlyTotal}</h3>

      <ul>
        {monthlyExpenses.map(e => (
          <li key={e.id}>{e.date} — {e.category} — ${e.amount}</li>
        ))}
      </ul>

      <Pie data={{ labels: Object.keys(categoryTotals), datasets: [{ data: Object.values(categoryTotals) }] }} />
      <Line data={{ labels: Object.keys(monthlyTotals), datasets: [{ data: Object.values(monthlyTotals) }] }} />
    </div>
  );
}

export default App;
