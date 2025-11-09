const mongoose = require("mongoose")

// Mongoose schema definition for Expense model
const expenseSchema = new mongoose.Schema({
  description: { type: String, required: true }, // Expense description
  amount: { type: Number, required: true, min: 0 }, // Amount must be non-negative
  category: {
    type: String,
    required: true,
    enum: ["Food", "Transport", "Utilities", "Entertainment", "Other"], // Restricted to predefined categories
  },
  date: { 
    type: Date, 
    default: Date.now 
  }, // Transaction date - defaults to current date if not provided
  documentId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Document", 
    default: null 
  }, // Link to source document if uploaded from PDF
  source: { 
    type: String, 
    enum: ["manual", "pdf"], 
    default: "manual" 
  } // Track whether expense was manually added or extracted from PDF
}, {
  timestamps: true // Automatically adds createdAt and updatedAt fields
})

// Export Expense model for use in controllers
module.exports = mongoose.model("Expense", expenseSchema)
