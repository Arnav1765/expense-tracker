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
  
    fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        amount: Number(form.amount),
      }),
    }).then(() => {
      setForm({ amount: "", category: "", description: "", date: "" });
      setEditingId(null);
      fetchExpenses();
      fetchAnalytics();
    });
  };
  

  const categoryChartData = {
    labels: Object.keys(categoryTotals),
    datasets: [
      {
        label: "Expenses by Category",
        data: Object.values(categoryTotals),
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

  const pageStyle = {
    backgroundColor: "#121212",
    color: "#eaeaea",
    minHeight: "100vh",
  };
  
  const cardStyle = {
    backgroundColor: "#1e1e1e",
    borderRadius: "8px",
    padding: "1.25rem",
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
  
  

  return (
    <div style={pageStyle}>
      <div
        style={{
          width: "100%",
          padding: "2rem 3rem",
          fontFamily: "system-ui, Arial, sans-serif",
        }}
      >
        <h1 style={{ marginBottom: "1.5rem" }}>Expense Tracker</h1>
  
        {/* ===== TOP SECTION: FORM + TABLE ===== */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 2fr",
            gap: "1.5rem",
            marginBottom: "2rem",
          }}
        >
          {/* ADD / EDIT EXPENSE */}
          <div style={cardStyle}>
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
                style={{ width: "100%", marginBottom: "0.5rem" }}
              />
  
              <input
                type="text"
                name="category"
                placeholder="Category"
                value={form.category}
                onChange={handleChange}
                required
                style={{ width: "100%", marginBottom: "0.5rem" }}
              />
  
              <input
                type="text"
                name="description"
                placeholder="Description"
                value={form.description}
                onChange={handleChange}
                style={{ width: "100%", marginBottom: "0.5rem" }}
              />
  
              <input
                type="number"
                name="amount"
                placeholder="Amount"
                value={form.amount}
                onChange={handleChange}
                required
                style={{ width: "100%", marginBottom: "0.75rem" }}
              />
  
              <button type="submit" style={buttonStyle}>
                {editingId ? "Update" : "Add"}
              </button>
            </form>
          </div>
  
          {/* EXPENSES TABLE */}
          <div style={cardStyle}>
            <h2 style={{ marginBottom: "1rem" }}>Expenses</h2>
  
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ color: "#9ca3af", textAlign: "left" }}>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id} style={{ borderTop: "1px solid #2a2a2a" }}>
                    <td>{e.date}</td>
                    <td>{e.category}</td>
                    <td>{e.description}</td>
                    <td>₹{e.amount}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button
                        onClick={() => handleEdit(e)}
                        style={{ ...buttonStyle, marginRight: "0.5rem" }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(e.id)}
                        style={dangerButtonStyle}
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
  
        {/* ===== ANALYTICS ===== */}
        <div style={cardStyle}>
          <h2 style={{ marginBottom: "1rem" }}>Analytics</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "2rem",
              alignItems: "center",
            }}
          >
            <div style={{ height: "260px" }}>
              <h3>By Category</h3>
              <Pie
                data={categoryChartData}
                options={{ maintainAspectRatio: false }}
              />
            </div>

            <div style={{ height: "260px" }}>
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
