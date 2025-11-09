const Expense = require("../models/expense.model")

// Valid expense categories for validation
const validCategories = ["Food", "Transport", "Utilities", "Entertainment", "Other"]

// GET all expenses - supports pagination, search, and optional category filtering
exports.getExpenses = async (req, res) => {
  const { category, search, page = 1, limit = 5 } = req.query
  const filter = {}

  // Build filter object based on query parameters
  if (category) {
    filter.category = category
  }

  // Add search filter - search in description field (case-insensitive)
  if (search && search.trim()) {
    filter.description = { $regex: search.trim(), $options: "i" }
  }

  try {
    // Parse pagination parameters
    const pageNum = parseInt(page, 10)
    const limitNum = parseInt(limit, 10)
    const skip = (pageNum - 1) * limitNum

    // Get total count for pagination metadata
    const totalCount = await Expense.countDocuments(filter)
    const totalPages = Math.ceil(totalCount / limitNum)

    // Fetch paginated expenses
    const expenses = await Expense.find(filter)
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 }) // Sort by newest first

    // Return paginated response with metadata
    res.json({
      expenses,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalCount,
        limit: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1
      }
    })
  } catch (error) {
    console.error("Error fetching expenses:", error)
    res.status(500).json({ message: "Internal Server Error" })
  }
}

// POST create new expense - validates input and saves to database
exports.createExpense = async (req, res) => {
  const { description, amount, category, date } = req.body

  // Validate required fields
  if (!description || !amount || !category) {
    return res.status(400).json({
      message: "Description, amount, and category are required.",
    })
  }

  // Validate category is in allowed list
  if (!validCategories.includes(category)) {
    return res.status(400).json({
      message: `Category must be one of: ${validCategories.join(", ")}`,
    })
  }

  try {
    // Build expense object with optional date
    const expenseData = { description, amount, category }
    // Include date if provided, otherwise use default (current date)
    if (date) {
      expenseData.date = new Date(date)
    }
    
    const newExpense = new Expense(expenseData)
    await newExpense.save()
    res.status(201).json(newExpense)
  } catch (error) {
    console.error("Error saving expense:", error)
    res.status(500).json({ message: "Internal Server Error" })
  }
}

// PUT update existing expense by ID
exports.updateExpense = async (req, res) => {
  const { id } = req.params
  const { description, amount, category, date } = req.body

  // Validate required fields
  if (!description || !amount || !category) {
    return res.status(400).json({
      message: "Description, amount, and category are required.",
    })
  }

  // Validate category
  if (!validCategories.includes(category)) {
    return res.status(400).json({
      message: `Category must be one of: ${validCategories.join(", ")}`,
    })
  }

  try {
    // Build update object - always include date if provided in request
    const updateData = { description, amount, category }
    // Always include date if it's provided in the request body (even if empty)
    if (date !== undefined) {
      if (date === "" || date === null) {
        // If date is empty, set to current date (default behavior)
        updateData.date = new Date()
      } else {
        updateData.date = new Date(date)
      }
    }
    
    // Update expense and return updated document
    const updated = await Expense.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true } // Return updated doc and run validators
    )

    if (!updated) {
      return res.status(404).json({ message: "Expense not found." })
    }

    res.json(updated)
  } catch (error) {
    console.error("Error updating expense:", error)
    res.status(500).json({ message: "Internal Server Error" })
  }
}

// DELETE expense by ID
exports.deleteExpense = async (req, res) => {
  const { id } = req.params

  try {
    const deleted = await Expense.findByIdAndDelete(id)

    if (!deleted) {
      return res.status(404).json({ message: "Expense not found." })
    }

    res.json({ message: "Expense deleted successfully." })
  } catch (error) {
    console.error("Error deleting expense:", error)
    res.status(500).json({ message: "Internal Server Error" })
  }
}

// GET total balance - calculates sum of all expenses
exports.getTotalBalance = async (req, res) => {
  try {
    // Aggregate to calculate total sum of all expenses
    const result = await Expense.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" }
        }
      }
    ])

    const totalBalance = result.length > 0 ? result[0].total : 0
    res.json({ balance: totalBalance })
  } catch (error) {
    console.error("Error calculating balance:", error)
    res.status(500).json({ message: "Internal Server Error" })
  }
}
