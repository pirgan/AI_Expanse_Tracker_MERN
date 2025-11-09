const mongoose = require("mongoose");

// Document schema for storing uploaded bank statements
const documentSchema = new mongoose.Schema({
  filename: { type: String, required: true }, // Stored filename
  originalName: { type: String, required: true }, // Original filename from user
  uploadDate: { type: Date, default: Date.now }, // When document was uploaded
  transactionCount: { type: Number, default: 0 }, // Number of transactions extracted
  extractedText: { type: String }, // Raw extracted text from PDF for reference
}, {
  timestamps: true // Automatically adds createdAt and updatedAt fields
});

// Export Document model
module.exports = mongoose.model("Document", documentSchema);

