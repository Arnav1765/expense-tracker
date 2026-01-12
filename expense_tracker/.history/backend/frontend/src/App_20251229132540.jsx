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
      <h1>Expense Tracker</h1>

      <h2>Add Expense</h2>
      <form onSubmit={handleSubmit}>
        <input
          name="date"
          type="date"
          value={form.date}
          onChange={handleChange}
          required
        />
        <input
          name="category"
          placeholder="Category"
          value={form.category}
          onChange={handleChange}
          required
        />
        <input
          name="description"
          placeholder="Description"
          value={form.description}
          onChange={handleChange}
        />
        <input
          name="amount"
          type="number"
          placeholder="Amount"
          value={form.amount}
          onChange={handleChange}
          required
        />
        <button type="submit">Add</button>
      </form>

      <h2>Expenses</h2>
      <table border="1" cellPadding="8" cellSpacing="0">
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
