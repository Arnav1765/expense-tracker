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
import { useMonthWorkflow } from "./hooks/useMonthWorkflow";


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
   ACK STORAGE (FIXED)
   ========================= */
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

function App() {
  const [expenses, setExpenses] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState({});
  const [monthlyTotals, setMonthlyTotals] = useState({});
  const [editingId, setEditingId] = useState(null);
  

  /* ===== Acknowledgements ===== */
  const [reviewedMonths, setReviewedMonths] = useState(loadReviewedMonths());

useEffect(() => {
  saveReviewedMonths(reviewedMonths);
}, [reviewedMonths]);

  const [acknowledged, setAcknowledged] = useState(loadAcknowledgements());

  useEffect(() => {
    saveAcknowledgements(acknowledged);
  }, [acknowledged]);

  const getAlertKey = (month, rule) => {
    const category = rule.evidence?.category || "global";
    return `${month}|${rule.ruleId}|${category}`;
  };

  const EXPECTED_MONTHLY_CATEGORIES = [
    "rent",
    "internet",
  ];

  const [unreviewNotice, setUnreviewNotice] = useState(null);

  const getPreviousMonthKey = (month) => {
    const [year, m] = month.split("-").map(Number);
    const date = new Date(year, m - 1);
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().slice(0, 7);
  };
  const STATUS_META = {
    blocked: { label: "Blocked", color: "#dc2626" },
    warning: { label: "Warning", color: "#f59e0b" },
    reviewed: { label: "Reviewed", color: "#16a34a" },
    clean: { label: "Clean", color: "#9ca3af" },
  };
  

  const today = new Date();
  
  

  const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  
  const currentYear = new Date().getFullYear();
  
  const YEARS = Array.from(
    { length: 5 },
    (_, i) => currentYear - 3 + i
  );
  
  const [selectedMonth, setSelectedMonth] = useState(
    today.getMonth()
  );
  const [selectedYear, setSelectedYear] = useState(
    today.getFullYear()
  );
  const currentMonth = `${selectedYear}-${String(
    selectedMonth + 1
  ).padStart(2, "0")}`;
  
  useEffect(() => {
    setUnreviewNotice(null);
  }, [currentMonth]);
  

  const previousMonthKey = getPreviousMonthKey(currentMonth);
  const previousMonthTotals =
    monthlyTotals[previousMonthKey] || null;

  /* =========================
     MONTH STATE (CORE)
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

  /* ===== ACTIVE ALERTS (NEW) ===== */
  const activeAlerts = monthState.rules.filter((rule) => {
    const key = getAlertKey(monthState.month, rule);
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
 
  

  /* ===== Aliases to preserve existing UI usage ===== */
  const monthlyExpenses = monthState.expenses;
  const monthlyTotal = monthState.totals.overall;
  const expenseCount = monthlyExpenses.length;
  const activeAlertCount = activeAlerts.length;

  const normalizeCategory = (category) =>
    category.trim().toLowerCase();

  const handleEdit = (expense) => {
    setForm({
      amount: expense.amount,
      category: expense.category,
      description: expense.description || "",
      date: expense.date,
    });
    setEditingId(expense.id);
  };

  const [form, setForm] = useState({
    amount: "",
    category: "",
    description: "",
    date: "",
  });

  const fetchExpenses = () => {
    fetch("http://127.0.0.1:8000/expenses")
      .then((res) => res.json())
      .then(setExpenses)
      .catch(console.error);
  };

  const handleDelete = (id) => {
    fetch(`http://127.0.0.1:8000/expenses/${id}`, {
      method: "DELETE",
    }).then(() => {
      autoUnreviewMonthIfNeeded(currentMonth);
      fetchExpenses();
      fetchAnalytics();
    });
  };

  const fetchAnalytics = () => {
    fetch("http://127.0.0.1:8000/analytics/categories")
      .then((res) => res.json())
      .then(setCategoryTotals)
      .catch(console.error);

    fetch("http://127.0.0.1:8000/analytics/monthly")
      .then((res) => res.json())
      .then(setMonthlyTotals)
      .catch(console.error);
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

    const url = editingId
      ? `http://127.0.0.1:8000/expenses/${editingId}`
      : "http://127.0.0.1:8000/expenses";

    const method = editingId ? "PUT" : "POST";

    

    const selectedDate = new Date(form.date);
    if (selectedDate > new Date()) {
      alert("Future dates are not allowed.");
      return;
    }

    if (Number(form.amount) <= 0) {
      alert("Amount must be greater than zero.");
      return;
    }

    fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        category: normalizeCategory(form.category),
        amount: Number(form.amount),
      }),
    }).then(() => {
      autoUnreviewMonthIfNeeded(currentMonth);
      setForm({ amount: "", category: "", description: "", date: "" });
      setEditingId(null);
      fetchExpenses();
      fetchAnalytics();
    });
  };

  const CATEGORY_COLORS = [
    "#2563eb",
    "#16a34a",
    "#dc2626",
    "#f59e0b",
    "#7c3aed",
    "#0d9488",
  ];

  const categoryChartData = {
    labels: Object.keys(categoryTotals),
    datasets: [
      {
        label: "Expenses by Category",
        data: Object.values(categoryTotals),
        backgroundColor: Object.keys(categoryTotals).map(
          (_, index) => CATEGORY_COLORS[index % CATEGORY_COLORS.length]
        ),
        borderWidth: 1,
      },
    ],
  };

  const monthlyChartData = {
    labels: Object.keys(monthlyTotals),
    datasets: [
      {
        label: "Monthly Expenses",
        data: Object.values(monthlyTotals),
      },
    ],
  };

  const inputStyle = {
    width: "100%",
    padding: "8px 10px",
    marginBottom: "0.75rem",
    borderRadius: "6px",
    border: "1px solid #ccc",
  };

  const primaryButton = {
    background: "#2563eb",
    color: "#fff",
    border: "none",
    padding: "8px 14px",
    borderRadius: "6px",
    cursor: "pointer",
  };

  const secondaryButton = {
    marginRight: "0.5rem",
    background: "#e5e7eb",
    border: "none",
    padding: "6px 10px",
    borderRadius: "6px",
    cursor: "pointer",
  };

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
  
  

  const dangerButton = {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    padding: "6px 10px",
    borderRadius: "6px",
    cursor: "pointer",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f5f6f8",
        padding: "2rem",
        fontFamily: "system-ui, Arial, sans-serif",
        color: "#111",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "min(1400px, 95vw)",
          margin: "0 auto",
        }}
      >
        <h1 style={{ marginBottom: "2rem" }}>Expense Tracker</h1>

        <div
        style={{
          display: "flex",
          gap: "0.75rem",
          alignItems: "center",
          marginBottom: "0.5rem",
        }}
      >
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(Number(e.target.value))}
          style={inputStyle}
        >
          {MONTHS.map((m, idx) => (
            <option key={m} value={idx}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          style={inputStyle}
        >
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          marginBottom: "1.5rem",
        }}
      >
        <span
          style={{
            width: "10px",
            height: "10px",
            borderRadius: "50%",
            backgroundColor: STATUS_META[monthStatus].color,
            display: "inline-block",
          }}
        />
        <span style={{ fontWeight: 500 }}>
          {STATUS_META[monthStatus].label}
        </span>

        {monthStatus !== "reviewed" && (
          <button
            onClick={markMonthReviewed}
            disabled={!canReviewMonth}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              background: canReviewMonth ? "#f9fafb" : "#e5e7eb",
              cursor: canReviewMonth ? "pointer" : "not-allowed",
            }}
          >
            Mark as reviewed
          </button>
        )}
      </div>
      {unreviewNotice && (
      <div
        style={{
          marginBottom: "1.5rem",
          fontSize: "0.85rem",
          color: "#6b7280",
        }}
        >
          {unreviewNotice}
        </div>
      )}



        {/* ===== ALERTS (ACKNOWLEDGEABLE) ===== */}
        {activeAlerts.length > 0 && (
          <div
            style={{
              background: "#fff7ed",
              border: "1px solid #fed7aa",
              padding: "1rem",
              borderRadius: "6px",
              marginBottom: "1.5rem",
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

        {/* ===== TOP SECTION ===== */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "360px 1fr",
            gap: "2rem",
            marginBottom: "2rem",
          }}
        >
          {/* ADD / EDIT FORM */}
          <div
            style={{
              background: "#fff",
              borderRadius: "8px",
              padding: "1.5rem",
              boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
            }}
          >
            <h2 style={{ marginBottom: "1rem" }}>
              {editingId ? "Edit Expense" : "Add Expense"}
            </h2>

            <form onSubmit={handleSubmit}>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
                style={inputStyle}
              />

              <input
                type="text"
                name="category"
                placeholder="Category"
                value={form.category}
                onChange={handleChange}
                required
                style={inputStyle}
              />

              <input
                type="text"
                name="description"
                placeholder="Description"
                value={form.description}
                onChange={handleChange}
                style={inputStyle}
              />

              <input
                type="number"
                name="amount"
                placeholder="Amount"
                value={form.amount}
                onChange={handleChange}
                required
                style={inputStyle}
              />

              <button type="submit" style={primaryButton}>
                {editingId ? "Update" : "Add"}
              </button>
            </form>
          </div>

          {/* EXPENSES TABLE */}
          <div
            style={{
              background: "#fff",
              borderRadius: "8px",
              padding: "1.5rem",
              boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
            }}
          >
            <h2 style={{ marginBottom: "0.75rem" }}>
              Expenses — ${monthlyTotal}
            </h2>

              <div
                style={{
                  background: "#f9fafb",
                  border: "1px solid #e5e7eb",
                  borderRadius: "6px",
                  padding: "0.75rem 1rem",
                  marginBottom: "1rem",
                  display: "flex",
                  gap: "1.5rem",
                  fontSize: "0.9rem",
                }}
              >
                <div>
                  <strong>Total:</strong> ${monthlyTotal}
                </div>
                <div>
                  <strong>Expenses:</strong> {expenseCount}
                </div>
                <div>
                  <strong>Active alerts:</strong> {activeAlertCount}
                </div>
              </div>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>

              <tbody>
                {monthlyExpenses.map((e) => (
                  <tr key={e.id}>
                    <td>{e.date}</td>
                    <td>{e.category}</td>
                    <td>{e.description}</td>
                    <td>${e.amount}</td>
                    <td>
                      <button
                        onClick={() => handleEdit(e)}
                        style={secondaryButton}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(e.id)}
                        style={dangerButton}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ANALYTICS */}
        <div
          style={{
            background: "#fff",
            borderRadius: "8px",
            padding: "1.5rem",
            boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
          }}
        >
          <h2 style={{ marginBottom: "1rem" }}>Analytics</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "2rem",
            }}
          >
            <div style={{ height: "240px" }}>
              <h3>By Category</h3>
              <Pie
                data={categoryChartData}
                options={{ maintainAspectRatio: false }}
              />
            </div>

            <div style={{ height: "240px" }}>
              <h3>Monthly</h3>
              <Line
                data={monthlyChartData}
                options={{ maintainAspectRatio: false }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
