const express = require("express");
const router = express.Router();
const {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getTotalBalance,
} = require("../controllers/expense.controller");

// Define API routes for expense operations
// Note: More specific routes (like /balance) must be defined before dynamic routes (like /:id)
// to prevent route matching conflicts

router.get("/balance", getTotalBalance); // GET total balance - calculate sum of all expenses
router.get("/", getExpenses); // GET all expenses (with pagination, search, and optional category filter)
router.post("/", createExpense); // POST create new expense
router.put("/:id", updateExpense); // PUT update expense by ID
router.delete("/:id", deleteExpense); // DELETE expense by ID

module.exports = router;
