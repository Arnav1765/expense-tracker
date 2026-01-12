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
   ACKNOWLEDGEMENT STORAGE
   ========================= */
const ACK_STORAGE_KEY = "acknowledgedAlerts";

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

function App() {
  const [expenses, setExpenses] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState({});
  const [monthlyTotals, setMonthlyTotals] = useState({});
  const [editingId, setEditingId] = useState(null);

  /* ===== Acknowledgement State ===== */
  const [acknowledged, setAcknowledged] = useState(loadAcknowledgements());

  useEffect(() => {
    saveAcknowledgements(acknowledged);
  }, [acknowledged]);

  const getAlertKey = (month, rule) => {
    const category = rule.evidence?.category || "global";
    return `${month}|${rule.ruleId}|${category}`;
  };

  const EXPECTED_MONTHLY_CATEGORIES = ["rent", "internet"];

  const getPreviousMonthKey = (month) => {
    const [year, m] = month.split("-").map(Number);
    const date = new Date(year, m - 1);
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().slice(0, 7);
  };

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(
    today.toISOString().slice(0, 7)
  );

  const previousMonthKey = getPreviousMonthKey(currentMonth);
  const previousMonthTotals = monthlyTotals[previousMonthKey] || null;

  /* =========================
     MONTH STATE
     ========================= */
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

    return {
      month: currentMonth,
      expenses: monthlyExpenses,
      totals: { overall, byCategory },
      rules,
    };
  }, [expenses, currentMonth, previousMonthTotals]);

  const activeAlerts = monthState.rules.filter((rule) => {
    const key = getAlertKey(monthState.month, rule);
    return !acknowledged[key];
  });

  const monthlyExpenses = monthState.expenses;
  const monthlyTotal = monthState.totals.overall;

  const normalizeCategory = (category) =>
    category.trim().toLowerCase();

  const [form, setForm] = useState({
    amount: "",
    category: "",
    description: "",
    date: "",
  });

  const fetchExpenses = () => {
    fetch("http://127.0.0.1:8000/expenses")
      .then((res) => res.json())
      .then(setExpenses);
  };

  const fetchAnalytics = () => {
    fetch("http://127.0.0.1:8000/analytics/categories")
      .then((res) => res.json())
      .then(setCategoryTotals);

    fetch("http://127.0.0.1:8000/analytics/monthly")
      .then((res) => res.json())
      .then(setMonthlyTotals);
  };

  useEffect(() => {
    fetchExpenses();
    fetchAnalytics();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    fetch("http://127.0.0.1:8000/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        category: normalizeCategory(form.category),
        amount: Number(form.amount),
      }),
    }).then(() => {
      setForm({ amount: "", category: "", description: "", date: "" });
      fetchExpenses();
      fetchAnalytics();
    });
  };

  return (
    <div style={{ padding: "2rem", background: "#f5f6f8", minHeight: "100vh" }}>
      <h1>Expense Tracker</h1>

      <input
        type="month"
        value={currentMonth}
        onChange={(e) => setCurrentMonth(e.target.value)}
      />

      {activeAlerts.length > 0 && (
        <div
          style={{
            background: "#fff7ed",
            border: "1px solid #fed7aa",
            padding: "1rem",
            borderRadius: "6px",
            margin: "1rem 0",
          }}
        >
          <h3>Alerts</h3>
          <ul>
            {activeAlerts.map((r, i) => {
              const key = getAlertKey(monthState.month, r);
              return (
                <li key={i}>
                  {r.message}
                  <button
                    style={{ marginLeft: "1rem" }}
                    onClick={() =>
                      setAcknowledged((prev) => ({
                        ...prev,
                        [key]: true,
                      }))
                    }
                  >
                    Acknowledge
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <h2>Total this month: ${monthlyTotal}</h2>
    </div>
  );
}

export default App;
