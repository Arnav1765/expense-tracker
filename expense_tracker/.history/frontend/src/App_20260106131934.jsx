import { useEffect, useState } from "react";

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
   ACK STORAGE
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
  /* ===== Core data ===== */
  const [expenses, setExpenses] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState({});
  const [monthlyTotals, setMonthlyTotals] = useState({});
  const [editingId, setEditingId] = useState(null);

  /* ===== Acknowledgements ===== */
  const [acknowledged, setAcknowledged] = useState(loadAcknowledgements());

  useEffect(() => {
    saveAcknowledgements(acknowledged);
  }, [acknowledged]);

  /* ===== Month selection ===== */
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  const MONTHS = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];

  const currentYear = new Date().getFullYear();
  const YEARS = Array.from({ length: 5 }, (_, i) => currentYear - 3 + i);

  /* ===== Month workflow (HOOK) ===== */
  const EXPECTED_MONTHLY_CATEGORIES = ["rent", "internet"];

  const {
    currentMonth,
    monthState,
    activeAlerts,
    monthStatus,
    canReviewMonth,
    unreviewNotice,
    markMonthReviewed,
    autoUnreviewMonthIfNeeded,
  } = useMonthWorkflow({
    expenses,
    monthlyTotals,
    acknowledged,
    expectedCategories: EXPECTED_MONTHLY_CATEGORIES,
    selectedMonth,
    selectedYear,
  });

  /* ===== Aliases for UI ===== */
  const monthlyExpenses = monthState.expenses;
  const monthlyTotal = monthState.totals.overall;
  const expenseCount = monthlyExpenses.length;
  const activeAlertCount = activeAlerts.length;

  /* ===== Expense form ===== */
  const [form, setForm] = useState({
    amount: "",
    category: "",
    description: "",
    date: "",
  });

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

  /* ===== Fetching ===== */
  const fetchExpenses = () => {
    fetch("http://127.0.0.1:8000/expenses")
      .then((res) => res.json())
      .then(setExpenses)
      .catch(console.error);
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

  const handleDelete = (id) => {
    fetch(`http://127.0.0.1:8000/expenses/${id}`, {
      method: "DELETE",
    }).then(() => {
      autoUnreviewMonthIfNeeded(currentMonth);
      fetchExpenses();
      fetchAnalytics();
    });
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const url = editingId
      ? `http://127.0.0.1:8000/expenses/${editingId}`
      : "http://127.0.0.1:8000/expenses";

    const method = editingId ? "PUT" : "POST";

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

  /* ===== Charts ===== */
  const CATEGORY_COLORS = [
    "#2563eb","#16a34a","#dc2626",
    "#f59e0b","#7c3aed","#0d9488",
  ];

  const categoryChartData = {
    labels: Object.keys(categoryTotals),
    datasets: [
      {
        data: Object.values(categoryTotals),
        backgroundColor: Object.keys(categoryTotals).map(
          (_, i) => CATEGORY_COLORS[i % CATEGORY_COLORS.length]
        ),
      },
    ],
  };

  const monthlyChartData = {
    labels: Object.keys(monthlyTotals),
    datasets: [{ data: Object.values(monthlyTotals) }],
  };

  /* ===== UI styles ===== */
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

  const dangerButton = {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    padding: "6px 10px",
    borderRadius: "6px",
    cursor: "pointer",
  };

  /* ===== RENDER ===== */
  return (
    <div style={{ padding: "2rem", background: "#f5f6f8" }}>
      <h1>Expense Tracker</h1>

      {/* Month selector */}
      <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))}>
        {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
      </select>

      <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))}>
        {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
      </select>

      <p>Status: <strong>{monthStatus}</strong></p>

      {monthStatus !== "reviewed" && (
        <button onClick={markMonthReviewed} disabled={!canReviewMonth}>
          Mark as reviewed
        </button>
      )}

      {unreviewNotice && <p>{unreviewNotice}</p>}

      <p>
        Total: ${monthlyTotal} · Expenses: {expenseCount} · Alerts: {activeAlertCount}
      </p>

      {/* Expenses */}
      <table>
        <tbody>
          {monthlyExpenses.map((e) => (
            <tr key={e.id}>
              <td>{e.date}</td>
              <td>{e.category}</td>
              <td>${e.amount}</td>
              <td>
                <button onClick={() => handleEdit(e)}>Edit</button>
                <button onClick={() => handleDelete(e.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Charts */}
      <Pie data={categoryChartData} />
      <Line data={monthlyChartData} />
    </div>
  );
}

export default App;
