// Load environment variables from .env file
require("dotenv").config();

const express = require("express")
const cors = require("cors")
const connectDB = require("./config/db")
const expenseRoutes = require("./routes/expense.routes")
const chatbotRoutes = require("./routes/chatbot.routes")
const documentRoutes = require("./routes/document.routes")

const app = express()
const PORT = process.env.PORT || 5000

// Connect to MongoDB database
connectDB()

// Middleware setup
app.use(cors()) // Enable CORS for cross-origin requests
app.use(express.json()) // Parse JSON request bodies

// Route handlers
app.use("/expenses", expenseRoutes) // Expense CRUD operations
app.use("/chat", chatbotRoutes) // Chatbot endpoint for natural language queries
app.use("/documents", documentRoutes) // Document upload and management

// Error handling middleware - must be after routes
app.use((err, req, res, next) => {
  console.error("Server error:", err);
  // Always return JSON errors
  res.status(err.status || 500).json({
    error: err.message || "Internal Server Error",
    message: err.message || "An error occurred"
  });
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({ error: "Route not found", message: `Cannot ${req.method} ${req.path}` });
});

// Start server on specified port
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})
