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
  today.toISOString().slice(0, 7) // "YYYY-MM"
  );
  const monthlyExpenses = expenses.filter((e) =>
  e.date.startsWith(currentMonth)
  );

  const monthlyTotal = monthlyExpenses.reduce(
    (sum, e) => sum + e.amount,
    0
  );
  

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

  const thStyle = {
    textAlign: "left",
    padding: "8px",
    borderBottom: "1px solid #ccc"
  };
  
  const tdStyle = {
    padding: "8px",
    borderBottom: "1px solid #eee"
  };

  
  const buttonStyle = {
    backgroundColor: "#3b82f6",
    color: "#fff",
    border: "none",
    padding: "6px 12px",
    borderRadius: "6px",
    cursor: "pointer",
  };
  
  const dangerButtonStyle = {
    ...buttonStyle,
    backgroundColor: "#ef4444",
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

      <div style={{ marginBottom: "1.5rem" }}>
      <label style={{ marginRight: "0.5rem" }}>Month:</label>
      <input
        type="month"
        value={currentMonth}
        onChange={(e) => setCurrentMonth(e.target.value)}
      />
    </div>

  
      {/* TOP SECTION */}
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
          <h2 style={{ marginBottom: "0.5rem" }}>
          Total this month: ₹{monthlyTotal}
        </h2>
          <h2 style={{ marginBottom: "1rem" }}>Expenses</h2>
  
          <table style={{ width: "100%", borderCollapse: "collapse", 
          tableLayout: "fixed"}}>
            <thead>
              <tr style={{ textAlign: "left", color: "#555" }}>
              <th style={{ width: "110px" }}>Date</th>
              <th style={{ width: "120px" }}>Category</th>
              <th>Description</th>
              <th style={{ width: "90px", textAlign: "right" }}>Amount</th>
              <th style={{ width: "120px" }} />
              </tr>
            </thead>
            <tbody>
              {monthlyExpenses.map((e) => (
                <tr
                  key={e.id}
                  style={{ borderTop: "1px solid #eee" }}
                >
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
          <div style={{ height: "220px", position: "relative" }}>
            <h3>By Category</h3>
            <Pie
            data={categoryChartData}
            options={{
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: "bottom",
                },
              },
            }}
          />
          </div>
  
          <div style={{ height: "220px", position: "relative" }}>
            <h3>Monthly</h3>
            <Line
            data={monthlyChartData}
            options={{
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  position: "bottom",
                },
              },
            }}
          />

          </div>
        </div>
      </div>
    </div>
  </div>
  );
  
  
}

export default App;
