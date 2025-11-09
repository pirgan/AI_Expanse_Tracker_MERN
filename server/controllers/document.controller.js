const multer = require("multer");
const { PDFParse } = require("pdf-parse");
const fs = require("fs");
const path = require("path");
const Expense = require("../models/expense.model");
const Document = require("../models/document.model");
const OpenAI = require("openai");

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Configure multer for file uploads
// Stores files in uploads/ directory with unique filenames
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads/";
    // Create uploads directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename to prevent conflicts
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

// File filter - only allow PDF files
const fileFilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed"), false);
  }
};

// Configure multer with storage, file size limit, and file filter
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB file size limit
  fileFilter: fileFilter,
});

// Middleware for single file upload - exports for use in routes
exports.uploadMiddleware = upload.single("file");

// Upload and process bank statement PDF
exports.uploadBankStatement = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    console.log("Processing PDF:", req.file.originalname, "Size:", req.file.size);

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      // Clean up uploaded file
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({
        error: "OpenAI API key not configured",
        message: "Please configure OPENAI_API_KEY in environment variables",
      });
    }

    // Read PDF file
    let dataBuffer;
    let pdfData;
    let extractedText;
    
    try {
      dataBuffer = fs.readFileSync(req.file.path);
      console.log("PDF file read successfully, size:", dataBuffer.length);
      
      // Verify it's actually a PDF by checking the header
      const pdfHeader = dataBuffer.toString('ascii', 0, 4);
      if (pdfHeader !== '%PDF') {
        console.error("Invalid PDF header:", pdfHeader);
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({
          error: "Invalid PDF file",
          message: "The uploaded file does not appear to be a valid PDF. Please ensure you're uploading a PDF file.",
        });
      }
      console.log("PDF header verified:", pdfHeader);
    } catch (readError) {
      console.error("Error reading PDF file:", readError);
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({
        error: "Failed to read PDF file",
        message: "The file could not be read. Please check file permissions.",
      });
    }

    try {
      console.log("Attempting to parse PDF...");
      // Use PDFParse class to parse the PDF
      const pdfParser = new PDFParse({ data: dataBuffer });
      
      // Load the PDF document first
      await pdfParser.load();
      
      // Get text from all pages
      pdfData = await pdfParser.getText({});
      extractedText = pdfData.text || "";
      console.log("PDF parsed successfully, extracted text length:", extractedText.length);
      console.log("PDF info - pages:", pdfData.total);
      
      // Check if PDF has any text content
      if (!extractedText || extractedText.trim().length === 0) {
        console.warn("PDF contains no readable text - might be image-based");
        // Clean up uploaded file
        if (fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({
          error: "PDF contains no readable text",
          message: "The PDF appears to be empty or contains only images (scanned document). Please ensure the PDF has selectable text, or use OCR to extract text first.",
        });
      }
      
      // Log first 200 characters for debugging
      console.log("Extracted text preview:", extractedText.substring(0, 200));
    } catch (pdfError) {
      console.error("Error parsing PDF:", pdfError);
      console.error("PDF error details:", {
        message: pdfError.message,
        stack: pdfError.stack,
        name: pdfError.name
      });
      
      // Clean up uploaded file
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      // Provide more specific error messages
      let errorMessage = "The PDF file is corrupted or in an unsupported format.";
      if (pdfError.message) {
        if (pdfError.message.includes("Invalid PDF")) {
          errorMessage = "Invalid PDF format. The file may be corrupted or not a valid PDF.";
        } else if (pdfError.message.includes("password")) {
          errorMessage = "The PDF is password protected. Please remove the password and try again.";
        } else {
          errorMessage = `PDF parsing error: ${pdfError.message}`;
        }
      }
      
      return res.status(400).json({
        error: "Failed to parse PDF",
        message: errorMessage,
      });
    }

    // Use LLM to extract transactions from PDF text
    let completion;
    try {
      console.log("Calling OpenAI API to extract transactions...");
      completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `You are a financial data extraction assistant. Extract ALL transactions from this bank statement. Be very thorough - extract every single transaction you can find, including:
            - All debit transactions
            - All credit transactions
            - Transactions in tables, lists, or any format
            - Transactions across all pages/sections
            
            Return a JSON object with a "transactions" array. Each transaction should have:
            - description: merchant/store name or transaction description (required)
            - amount: transaction amount (as positive number, ignore sign) (required)
            - date: transaction date in YYYY-MM-DD format (if available, otherwise null)
            - category: one of "Food", "Transport", "Utilities", "Entertainment", or "Other"
            
            IMPORTANT: Extract EVERY transaction you see. Do not skip any. If you see 100 transactions, return 100 transactions.
            Return ONLY valid JSON, no other text.`,
          },
          {
            role: "user",
            content: `Extract ALL transactions from this bank statement. Be thorough and extract every single transaction you can find, even if they are in different formats or sections.\n\n${extractedText.substring(0, 12000)}`, // Increased limit to capture more transactions
          },
        ],
        temperature: 0.2, // Low temperature for consistent extraction
        response_format: { type: "json_object" },
      });
      console.log("OpenAI API call successful");
    } catch (openaiError) {
      console.error("OpenAI API error:", openaiError);
      // Clean up uploaded file
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({
        error: "Failed to extract transactions",
        message: openaiError.message || "OpenAI API error. Please check your API key and try again.",
      });
    }

    // Parse LLM response - handle potential JSON parsing errors
    let parsed;
    try {
      parsed = JSON.parse(completion.choices[0].message.content);
    } catch (parseError) {
      console.error("Failed to parse LLM response:", parseError);
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      return res.status(500).json({
        error: "Failed to parse extracted data",
        message: "The PDF could not be processed. Please ensure it contains readable transaction data."
      });
    }
    
    const transactions = parsed.transactions || [];
    console.log(`LLM extracted ${transactions.length} transactions from PDF`);

    // Create document record
    let document;
    try {
      document = new Document({
        filename: req.file.filename,
        originalName: req.file.originalname,
        transactionCount: transactions.length,
        extractedText: extractedText.substring(0, 5000), // Store first 5000 chars for reference
      });
      await document.save();
      console.log("Document saved to database:", document._id);
    } catch (dbError) {
      console.error("Database error saving document:", dbError);
      // Clean up uploaded file
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({
        error: "Database error",
        message: "Failed to save document. Please try again.",
      });
    }

    // Save transactions to database
    const savedTransactions = [];
    const skippedTransactions = [];
    const validCategories = ["Food", "Transport", "Utilities", "Entertainment", "Other"];

    console.log(`Processing ${transactions.length} extracted transactions...`);

    for (const trans of transactions) {
      // Validate and clean transaction data
      if (!trans.description || !trans.amount) {
        skippedTransactions.push({ reason: "Missing description or amount", data: trans });
        continue;
      }

      const amount = Math.abs(parseFloat(trans.amount));
      if (isNaN(amount) || amount <= 0) {
        skippedTransactions.push({ reason: "Invalid amount", data: trans });
        continue;
      }

      const category = validCategories.includes(trans.category)
        ? trans.category
        : "Other";

      try {
        const expense = new Expense({
          description: trans.description.trim(),
          amount: amount,
          category: category,
          documentId: document._id,
          source: "pdf",
          createdAt: trans.date ? new Date(trans.date) : new Date(),
        });

        await expense.save();
        savedTransactions.push(expense);
      } catch (saveError) {
        console.error("Error saving transaction:", saveError, trans);
        skippedTransactions.push({ reason: "Database error", data: trans, error: saveError.message });
      }
    }

    if (skippedTransactions.length > 0) {
      console.warn(`Skipped ${skippedTransactions.length} transactions:`, skippedTransactions.slice(0, 5));
    }

    // Update document with actual saved count
    document.transactionCount = savedTransactions.length;
    await document.save();

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      message: `Successfully extracted ${savedTransactions.length} transactions from ${req.file.originalname}${transactions.length > savedTransactions.length ? ` (${transactions.length - savedTransactions.length} skipped due to validation errors)` : ""}`,
      documentId: document._id,
      documentName: req.file.originalname,
      transactionCount: savedTransactions.length,
      extractedCount: transactions.length,
      skippedCount: skippedTransactions.length,
      transactions: savedTransactions.slice(0, 10), // Return first 10 for preview
    });
  } catch (error) {
    console.error("PDF processing error:", error);
    console.error("Error stack:", error.stack);

    // Clean up uploaded file on error
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error("Error cleaning up file:", unlinkError);
      }
    }

    // Return more detailed error information
    res.status(500).json({
      error: "Failed to process PDF",
      message: error.message || "An unexpected error occurred while processing the PDF",
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

// Get all uploaded documents
exports.getDocuments = async (req, res) => {
  try {
    const documents = await Document.find({})
      .sort({ createdAt: -1 })
      .select("originalName uploadDate transactionCount createdAt");

    res.json(documents);
  } catch (error) {
    console.error("Error fetching documents:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// Get expenses from a specific document
exports.getDocumentExpenses = async (req, res) => {
  try {
    const { documentId } = req.params;

    const expenses = await Expense.find({ documentId })
      .sort({ createdAt: -1 });

    res.json({
      expenses,
      count: expenses.length,
    });
  } catch (error) {
    console.error("Error fetching document expenses:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

