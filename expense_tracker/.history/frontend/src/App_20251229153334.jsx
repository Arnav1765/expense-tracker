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
    <div
    style={{maxWidth: "900px", margin: "0 auto", padding: "2rem", fontFamily: "system-ui, Arial, sans-serif",}}>

      <h1>Expense Tracker</h1>

      <h2>Add Expense</h2>
      <form onSubmit={handleSubmit} style={{ marginBottom: "2rem" }}>
      <div style={{ marginBottom: "0.5rem" }}>
        <input type="date" name="date" value={form.date} onChange={handleChange} required />
      </div>

      <div style={{ marginBottom: "0.5rem" }}>
        <input type="text" name="category" placeholder="Category" value={form.category} onChange={handleChange} required />
      </div>

      <div style={{ marginBottom: "0.5rem" }}>
        <input type="text" name="description" placeholder="Description" value={form.description} onChange={handleChange} />
      </div>

      <div style={{ marginBottom: "0.5rem" }}>
        <input type="number" name="amount" placeholder="Amount" value={form.amount} onChange={handleChange} required />
      </div>

      <button type="submit">
        {editingId ? "Update Expense" : "Add Expense"}
      </button>
    </form>


    <h2>Expenses</h2>

<table
  style={{
    width: "100%",
    borderCollapse: "collapse",
    marginBottom: "2rem"
  }}
>
  <thead>
    <tr style={{ backgroundColor: "#f4f4f4" }}>
      <th style={thStyle}>Date</th>
      <th style={thStyle}>Category</th>
      <th style={thStyle}>Description</th>
      <th style={thStyle}>Amount</th>
      <th style={thStyle}>Actions</th>
    </tr>
  </thead>
  <tbody>
    {expenses.map((e) => (
      <tr key={e.id}>
        <td style={tdStyle}>{e.date}</td>
        <td style={tdStyle}>{e.category}</td>
        <td style={tdStyle}>{e.description}</td>
        <td style={tdStyle}>₹{e.amount}</td>
        <td style={tdStyle}>
          <button onClick={() => handleEdit(e)}>Edit</button>{" "}
          <button onClick={() => handleDelete(e.id)}>Delete</button>
        </td>
      </tr>
    ))}
  </tbody>
</table>

      

      <h2>Analytics</h2>
      <div style={{
        display: "flex",
        gap: "2rem",
        flexWrap: "wrap"
      }}>
        <div style={{ flex: "1", minWidth: "300px" }}>
          <h3>By Category</h3>
          <Pie data={categoryChartData} />
        </div>

        <div style={{ flex: "1", minWidth: "300px" }}>
          <h3>Monthly</h3>
          <Line data={monthlyChartData} />
        </div>
      </div>

    </div>
  );
}

export default App;
