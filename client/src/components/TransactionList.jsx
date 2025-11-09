import { useState, useEffect, useCallback } from "react";
import DeleteModal from "./DeleteModal";

// API base URL
const API_BASE_URL = "http://localhost:5000/expenses";

// Component to display list of all expense transactions with server-side pagination
const TransactionList = ({ refreshTrigger, onEdit, onRefresh }) => {
  // Number of items to display per page
  const itemsPerPage = 5;
  // Current page number for pagination
  const [currentPage, setCurrentPage] = useState(1);
  // List of expense transactions
  const [transactions, setTransactions] = useState([]);
  // Pagination metadata (total pages, current page, etc.)
  const [pagination, setPagination] = useState(null);
  // Loading state indicator
  const [loading, setLoading] = useState(false);
  // Search query for filtering by description
  const [searchQuery, setSearchQuery] = useState("");
  // Category filter for filtering expenses
  const [categoryFilter, setCategoryFilter] = useState("");
  // Delete modal state (open/closed and selected transaction)
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, transaction: null });

  // Available expense categories (empty string for "All Categories")
  const categories = ["", "Food", "Transport", "Utilities", "Entertainment", "Other"];
  
  // Track if component has been manually refreshed
  const [hasBeenRefreshed, setHasBeenRefreshed] = useState(false);

  // Fetch paginated expenses from API
  const fetchExpenses = useCallback(async (page = 1, search = "", category = "") => {
    setLoading(true);
    try {
      let url = `${API_BASE_URL}?page=${page}&limit=${itemsPerPage}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (category) url += `&category=${encodeURIComponent(category)}`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Failed to fetch expenses");
      }
      const data = await response.json();
				setTransactions(data.expenses || []);
				setPagination(data.pagination || null);
				setCurrentPage(page);
    } catch (error) {
				console.error("Error fetching expenses:", error);
				setTransactions([]);
				setPagination(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Manual refresh function - also refreshes balance
  const handleManualRefresh = () => {
    setHasBeenRefreshed(true);
    fetchExpenses(currentPage, searchQuery, categoryFilter);
    if (onRefresh) onRefresh(); // This will trigger balance refresh
  };

  // Fetch expenses when page, search, or category changes (but only after initial manual refresh)
  useEffect(() => {
    // Only fetch if user has manually refreshed at least once
    if (hasBeenRefreshed) {
      fetchExpenses(currentPage, searchQuery, categoryFilter);
    }
  }, [currentPage, searchQuery, categoryFilter, fetchExpenses, hasBeenRefreshed]);

  // Refresh expenses when refreshTrigger changes (new expense added/updated/deleted)
  useEffect(() => {
    if (refreshTrigger > 0) {
      setHasBeenRefreshed(true);
      setCurrentPage(1);
      fetchExpenses(1, searchQuery, categoryFilter);
      if (onRefresh) onRefresh();
    }
  }, [refreshTrigger, fetchExpenses, searchQuery, categoryFilter, onRefresh]);

  // Open delete modal
  const handleDeleteClick = (transaction) => {
    setDeleteModal({ isOpen: true, transaction });
  };

  // Close delete modal
  const handleCloseModal = () => {
    setDeleteModal({ isOpen: false, transaction: null });
  };

  // Confirm delete expense
  const handleDeleteConfirm = async () => {
    if (!deleteModal.transaction) return;

    try {
      const response = await fetch(`${API_BASE_URL}/${deleteModal.transaction._id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete expense");
      }

      // Close modal and refresh the list
      handleCloseModal();
      fetchExpenses(currentPage, searchQuery, categoryFilter);
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error("Error deleting expense:", error);
      alert("Failed to delete expense. Please try again.");
      handleCloseModal();
    }
  };

  // Handle edit expense
  const handleEdit = (transaction) => {
    if (onEdit) {
      onEdit(transaction);
    }
  };

  // Navigate to previous page
  const goToPreviousPage = () => {
    if (pagination && pagination.hasPrevPage) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  // Navigate to next page
  const goToNextPage = () => {
    if (pagination && pagination.hasNextPage) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  // Reset filters
  const handleResetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("");
    setCurrentPage(1);
  };

  return (
    <div className="transactions">
      <div className="transactions-header">
        <h2>Transactions</h2>
        <button
          onClick={handleManualRefresh}
          disabled={loading}
          className="refresh-btn"
          title="Refresh transaction list"
        >
          🔄 Refresh
        </button>
        </div>

        {/* Search and Filter Section */}
      <div className="search-filter-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search by description..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="search-input"
          />
        </div>
        <div className="filter-box">
          <select
            value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
            className="filter-select"
          >
            <option value="">All Categories</option>
            {categories.slice(1).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        {(searchQuery || categoryFilter) && (
          <button onClick={handleResetFilters} className="reset-filter-btn">
            Clear Filters
          </button>
        )}
      </div>

      {/* Loading state - show loading message */}
      {loading ? (
        <p style={{ textAlign: "center", color: "#999", padding: "20px" }}>
          Loading...
        </p>
      ) : !transactions || transactions.length === 0 ? (
        // Empty state - show message when no transactions found
        <p style={{ textAlign: "center", color: "#999", padding: "20px" }}>
          {searchQuery || categoryFilter
            ? "No transactions found matching your search."
            : "No transactions yet. Add an expense to get started!"}
        </p>
      ) : (
        <>
          {/* Transaction list - render all transactions for current page */}
          <ul>
            {/* Map through current page transactions and render each item */}
            {transactions.map((transaction) => {
              // Format date for display
              const transactionDate = transaction.date 
                ? new Date(transaction.date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
                : transaction.createdAt 
                  ? new Date(transaction.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
                  : 'N/A';
              
              return (
              <li key={transaction._id} className="transaction-item">
                <span className="transaction-info">
                  {`${transactionDate} - ${transaction.description} (${transaction.amount.toFixed(2)} MKD) - ${transaction.category}`}
                </span>
                <div className="transaction-actions">
                  <button
                    onClick={() => handleEdit(transaction)}
                    className="edit-btn"
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDeleteClick(transaction)}
                    className="delete-btn"
                    title="Delete"
                  >
                    🗑️
                  </button>
                </div>
              </li>
            );
            })}
          </ul>
        </>
      )}

      {/* Pagination controls - only show if more than one page and transactions exist */}
      {pagination && pagination.totalPages > 1 && !loading && (
        <div className="pagination">
          <button
            onClick={goToPreviousPage}
            disabled={!pagination.hasPrevPage}
            className="pagination-btn"
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {pagination.currentPage} of {pagination.totalPages}
          </span>
          <button
            onClick={goToNextPage}
            disabled={!pagination.hasNextPage}
            className="pagination-btn"
          >
            Next
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteModal
        isOpen={deleteModal.isOpen}
        onClose={handleCloseModal}
        onConfirm={handleDeleteConfirm}
        transaction={deleteModal.transaction}
      />
    </div>
  );
};

export default TransactionList;
