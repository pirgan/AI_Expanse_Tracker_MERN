import { useState, useEffect } from "react";
import Balance from "./components/Balance";
import TransactionList from "./components/TransactionList";
import ExpenseForm from "./components/ExpenseForm";
import Chatbot from "./components/Chatbot";
import DocumentUpload from "./components/DocumentUpload";

// API base URL
const API_BASE_URL = "http://localhost:5000/expenses";

// Main expense tracker component - manages state and coordinates child components
const ExpenseTracker = () => {
  // State for tracking total balance - starts at 0
  const [balance, setBalance] = useState(0);
  // State for loading indicator
  const [loading, setLoading] = useState(false);
  // Refresh trigger for TransactionList
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  // State for editing expense
  const [editingExpense, setEditingExpense] = useState(null);
  // State for selected document (for chatbot queries)
  const [selectedDocument, setSelectedDocument] = useState(null);
  // Track if balance has been fetched
  const [balanceFetched, setBalanceFetched] = useState(false);

  // Fetch total balance from API
  const fetchBalance = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/balance`);
      if (!response.ok) {
        console.error(`Failed to fetch balance: ${response.status} ${response.statusText}`);
        return;
      }
      const data = await response.json();
      setBalance(data.balance || 0);
      setBalanceFetched(true);
    } catch (error) {
      console.error("Error fetching balance:", error);
      setBalance(0);
      setBalanceFetched(true);
    }
  };

  // Don't auto-fetch balance on mount - start with 0
  // Balance will be fetched when user manually refreshes or when transactions change

  // Handler to add or update expense
  const saveExpense = async ({ description, amount, category, date, id }) => {
    setLoading(true);
    try {
      const url = id ? `${API_BASE_URL}/${id}` : API_BASE_URL;
      const method = id ? "PUT" : "POST";

      // Build request body - always include date (ExpenseForm always provides it)
      const requestBody = { description, amount, category, date };

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        alert(errorData.message || `Failed to ${id ? "update" : "add"} expense`);
        return;
      }

      // Refresh balance and trigger transaction list refresh
      await fetchBalance();
      // Trigger transaction list refresh immediately
      setRefreshTrigger((prev) => prev + 1);
      // Clear editing state
      setEditingExpense(null);
    } catch (error) {
      console.error(`Error ${editingExpense ? "updating" : "adding"} expense:`, error);
      alert(`Failed to ${editingExpense ? "update" : "add"} expense. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  // Handler for edit button click
  const handleEdit = (expense) => {
    setEditingExpense(expense);
  };

  // Handler to refresh balance after delete or manual refresh
  const handleRefresh = () => {
    fetchBalance();
  };

  // Handler for successful document upload
  const handleDocumentUpload = (data) => {
    // Refresh balance and transaction list after upload
    fetchBalance();
    setRefreshTrigger((prev) => prev + 1);
    // Optionally set the uploaded document as selected for chatbot
    if (data.documentId) {
      setSelectedDocument(data.documentId);
    }
  };

  return (
    <div className="container">
      <h1>Expense Tracker</h1>
      <Balance balance={balance} />
      <DocumentUpload onUploadSuccess={handleDocumentUpload} />
      <Chatbot selectedDocument={selectedDocument} onDocumentChange={setSelectedDocument} />
      <TransactionList
        refreshTrigger={refreshTrigger}
        onEdit={handleEdit}
        onRefresh={handleRefresh}
      />
      <ExpenseForm
        onAddExpense={saveExpense}
        loading={loading}
        editingExpense={editingExpense}
        onCancel={() => setEditingExpense(null)}
      />
    </div>
  );
};

export default ExpenseTracker;
