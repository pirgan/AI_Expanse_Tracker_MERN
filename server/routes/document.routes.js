const express = require("express");
const multer = require("multer");
const router = express.Router();
const {
  uploadMiddleware,
  uploadBankStatement,
  getDocuments,
  getDocumentExpenses,
} = require("../controllers/document.controller");

// POST endpoint for uploading bank statement PDF
// Uses multer middleware for file upload handling with custom error handling
router.post("/upload", (req, res, next) => {
  uploadMiddleware(req, res, (err) => {
    if (err) {
      // Handle multer errors
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ error: "File too large. Maximum size is 10MB." });
        }
        return res.status(400).json({ error: err.message });
      }
      // Handle other errors (like fileFilter errors)
      return res.status(400).json({ error: err.message || "File upload error" });
    }
    next();
  });
}, uploadBankStatement);

// GET all uploaded documents
router.get("/", getDocuments);

// GET expenses from a specific document
router.get("/:documentId/expenses", getDocumentExpenses);

module.exports = router;

