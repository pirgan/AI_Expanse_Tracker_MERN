const express = require("express");
const router = express.Router();
const { chatWithExpenses } = require("../controllers/chatbot.controller");

// POST endpoint for chatbot queries - processes natural language questions about expenses
router.post("/", chatWithExpenses);

module.exports = router;

