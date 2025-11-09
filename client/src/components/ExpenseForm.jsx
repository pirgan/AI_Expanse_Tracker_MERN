import { useState, useEffect } from "react";

// Available expense categories
const categories = ["Food", "Transport", "Utilities", "Entertainment", "Other"];

// Form component for adding and editing expenses
const ExpenseForm = ({ onAddExpense, loading, editingExpense, onCancel }) => {
  // Form state management
  const [description, setDescription] = useState(""); // Expense description
  const [amount, setAmount] = useState(""); // Expense amount (as string for input)
  const [category, setCategory] = useState(""); // Selected expense category
  const [date, setDate] = useState(""); // Transaction date

  // Populate form when editing
  useEffect(() => {
    if (editingExpense) {
      setDescription(editingExpense.description || "");
      setAmount(editingExpense.amount?.toString() || "");
      setCategory(editingExpense.category || "");
      // Format date for input (YYYY-MM-DD format)
      if (editingExpense.date) {
        const dateObj = new Date(editingExpense.date);
        setDate(dateObj.toISOString().split('T')[0]);
      } else if (editingExpense.createdAt) {
        const dateObj = new Date(editingExpense.createdAt);
        setDate(dateObj.toISOString().split('T')[0]);
      } else {
        setDate("");
      }
    } else {
      // Reset form when not editing - set default date to today
      setDescription("");
      setAmount("");
      setCategory("");
      setDate(new Date().toISOString().split('T')[0]); // Default to today's date
    }
  }, [editingExpense]);

  // Validates and submits expense data
  const handleSubmit = async () => {
    const parsedAmount = parseFloat(amount);
    // Validation check for all required fields
    if (!description || isNaN(parsedAmount) || parsedAmount <= 0 || !category || !date) {
      alert("Please enter a valid description, amount, category, and date.");
      return;
    }

    // Pass expense data to parent component (which handles API call)
    const expenseData = {
      description,
      amount: parsedAmount,
      category,
      date: date, // Include date in expense data
    };

    // Include ID if editing
    if (editingExpense && editingExpense._id) {
      expenseData.id = editingExpense._id;
    }

    await onAddExpense(expenseData);
    // Reset form fields after successful submission (only if not editing)
    if (!editingExpense) {
      setDescription("");
      setAmount("");
      setCategory("");
      setDate(new Date().toISOString().split('T')[0]); // Reset to today's date
    }
  };

  return (
    <div className="add-expense">
      <h2>{editingExpense ? "Edit Expense" : "Add Expense"}</h2>
      <form>
        <label htmlFor="description">Description:</label>
        <input
          type="text"
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <label htmlFor="amount">Amount:</label>
        <input
          type="number"
          id="amount"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />

        <label htmlFor="category">Category:</label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
        >
          <option value="">Select category</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <label htmlFor="date">Date:</label>
        <input
          type="date"
          id="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        <div className="form-actions">
          <button type="button" onClick={handleSubmit} disabled={loading}>
            {loading
              ? editingExpense
                ? "Updating..."
                : "Adding..."
              : editingExpense
              ? "Update Expense"
              : "Add Expense"}
          </button>
          {editingExpense && (
            <button type="button" onClick={onCancel} disabled={loading} className="cancel-btn">
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default ExpenseForm;
