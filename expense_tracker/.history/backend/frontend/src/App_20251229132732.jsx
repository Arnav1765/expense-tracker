import { useEffect, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";

import { Bar, Line, Pie } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Tooltip,
  Legend
);

const [categoryTotals, setCategoryTotals] = useState({});
const [monthlyTotals, setMonthlyTotals] = useState({});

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


function App() {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState({
    amount: "",
    category: "",
    description: "",
    date: "",
  });

  const fetchExpenses = () => {
    fetch("http://127.0.0.1:8000/expenses")
      .then((res) => res.json())
      .then((data) => setExpenses(data))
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

    fetch("http://127.0.0.1:8000/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        amount: Number(form.amount),
      }),
    }).then(() => {
      setForm({ amount: "", category: "", description: "", date: "" });
      fetchExpenses();
      fetchAnalytics();
    });
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "Arial, sans-serif" }}>
      {/* Page title */}
      <h1>Expense Tracker</h1>
  
      {/* ================= ADD EXPENSE FORM ================= */}
      <h2>Add Expense</h2>
  
      <form onSubmit={handleSubmit} style={{ marginBottom: "2rem" }}>
        <div>
          <label>Date: </label>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
          />
        </div>
  
        <div>
          <label>Category: </label>
          <input
            type="text"
            name="category"
            value={form.category}
            onChange={handleChange}
            required
          />
        </div>
  
        <div>
          <label>Description: </label>
          <input
            type="text"
            name="description"
            value={form.description}
            onChange={handleChange}
          />
        </div>
  
        <div>
          <label>Amount: </label>
          <input
            type="number"
            name="amount"
            value={form.amount}
            onChange={handleChange}
            required
          />
        </div>
  
        <button type="submit" style={{ marginTop: "1rem" }}>
          Add Expense
        </button>
      </form>
  
      {/* ================= EXPENSE TABLE ================= */}
      <h2>Expenses</h2>
  
      <table
        border="1"
        cellPadding="8"
        cellSpacing="0"
        style={{ marginBottom: "3rem", width: "100%" }}
      >
        <thead>
          <tr>
            <th>Date</th>
            <th>Category</th>
            <th>Description</th>
            <th>Amount</th>
          </tr>
        </thead>
  
        <tbody>
          {expenses.map((e) => (
            <tr key={e.id}>
              <td>{e.date}</td>
              <td>{e.category}</td>
              <td>{e.description}</td>
              <td>₹{e.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
  
      {/* ================= ANALYTICS SECTION ================= */}
      <h2>Analytics</h2>
  
      {/* Category-wise chart */}
      <div style={{ maxWidth: "500px", marginBottom: "3rem" }}>
        <h3>Expenses by Category</h3>
        <Pie data={categoryChartData} />
      </div>
  
      {/* Monthly trend chart */}
      <div style={{ maxWidth: "600px" }}>
        <h3>Monthly Spending Trend</h3>
        <Line data={monthlyChartData} />
      </div>
    </div>
  );
  
}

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
      fill: false,
    },
  ],
};

export default App;
