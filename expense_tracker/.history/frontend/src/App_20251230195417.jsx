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

ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend
);

function App() {
  const [expenses, setExpenses] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState({});
  const [monthlyTotals, setMonthlyTotals] = useState({});
  const [editingId, setEditingId] = useState(null);

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(
    today.toISOString().slice(0, 7) // YYYY-MM
  );

  /* =========================
     Month State (CORE OBJECT)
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

    const rules = categoryShareExceeded(
      {
        month: currentMonth,
        expenses: monthlyExpenses,
        totals: {
          overall,
          byCategory,
        },
      },
      40
    );

    return {
      month: currentMonth,
      expenses: monthlyExpenses,
      totals: {
        overall,
        byCategory,
      },
      rules,
    };
  }, [expenses, currentMonth]);

  const normalizeCategory = (category) =>
    category.trim().toLowerCase();

  const [form, setForm] = useState({
    amount: "",
    category: "",
    description: "",
    date: "",
  });

  const handleEdit = (expense) => {
    setForm({
      amount: expense.amount,
      category: expense.category,
      description: expense.description || "",
      date: expense.date,
    });
    setEditingId(expense.id);
  };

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

  return (
    <div style={{ padding: "2rem", background: "#f5f6f8", minHeight: "100vh" }}>
      <h1>Expense Tracker</h1>

      <div style={{ marginBottom: "1rem" }}>
        <label>Month: </label>
        <input
          type="month"
          value={currentMonth}
          onChange={(e) => setCurrentMonth(e.target.value)}
        />
      </div>

      {monthState.rules.length > 0 && (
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
            {monthState.rules.map((r, i) => (
              <li key={i}>{r.message}</li>
            ))}
          </ul>
        </div>
      )}

      <h2>Total this month: ₹{monthState.totals.overall}</h2>

      <table width="100%">
        <thead>
          <tr>
            <th>Date</th>
            <th>Category</th>
            <th>Description</th>
            <th>Amount</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {monthState.expenses.map((e) => (
            <tr key={e.id}>
              <td>{e.date}</td>
              <td>{e.category}</td>
              <td>{e.description}</td>
              <td>₹{e.amount}</td>
              <td>
                <button onClick={() => handleEdit(e)}>Edit</button>
                <button onClick={() => handleDelete(e.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem", marginTop: "2rem" }}>
        <Pie data={categoryChartData} />
        <Line data={monthlyChartData} />
      </div>
    </div>
  );
}

export default App;
