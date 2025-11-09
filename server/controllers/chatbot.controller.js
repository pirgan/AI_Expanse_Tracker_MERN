const Expense = require("../models/expense.model");
const OpenAI = require("openai");

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// System prompt that defines the chatbot's capabilities
const SYSTEM_PROMPT = `You are a helpful expense tracking assistant. You help users query their expense data.

Available categories: Food, Transport, Utilities, Entertainment, Other

You can answer questions like:
- "How much did I spend on [category]?"
- "How much did I spend at [store name]?"
- "How much did I spend at [store] in the last [X] days/weeks/months?"
- "What's my total spending?"
- "Show me expenses for [category]"
- "What did I buy at [store]?"
- "How much did I spend in [document/statement]?" (for uploaded bank statements)

When a user asks a question, extract:
1. Intent: "category_total", "store_total", "total_balance", "list_expenses", "document_query"
2. Category (if mentioned): one of the available categories
3. Store name (if mentioned): extract from the query
4. Date range (if mentioned): extract dates - handle relative dates like "last 3 days", "this week", "last month", "today", "yesterday"
5. Document reference (if mentioned): extract document name or reference

For date ranges:
- "last 3 days" = start: (today - 3 days), end: today
- "this week" = start: (beginning of current week), end: today
- "last week" = start: (beginning of last week), end: (end of last week)
- "this month" = start: (beginning of current month), end: today
- "last month" = start: (beginning of last month), end: (end of last month)
- "today" = start: today, end: today
- "yesterday" = start: yesterday, end: yesterday

Always calculate dates relative to TODAY. Use YYYY-MM-DD format.

Respond ONLY with a JSON object in this format:
{
  "intent": "category_total" | "store_total" | "total_balance" | "list_expenses" | "document_query",
  "category": "Food" | "Transport" | "Utilities" | "Entertainment" | "Other" | null,
  "store": "store name" | null,
  "dateRange": { "start": "YYYY-MM-DD", "end": "YYYY-MM-DD" } | null,
  "documentRef": "document name or reference" | null
}`;

// Chatbot endpoint - processes natural language queries about expenses
exports.chatWithExpenses = async (req, res) => {
  try {
    const { message, documentId } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ 
        error: "OpenAI API key not configured",
        message: "Please configure OPENAI_API_KEY in environment variables"
      });
    }

    // Step 1: Get expense data context
    // If documentId provided, filter expenses from that document only
    let expenseQuery = {};
    if (documentId) {
      expenseQuery.documentId = documentId;
    }
    
    const expenses = await Expense.find(expenseQuery).limit(100).sort({ createdAt: -1 });
    
    // Create context summary for the LLM - use date field if available, otherwise createdAt
    const expenseContext = expenses.map(exp => ({
      description: exp.description,
      amount: exp.amount,
      category: exp.category,
      date: exp.date ? new Date(exp.date).toISOString().split('T')[0] : (exp.createdAt ? new Date(exp.createdAt).toISOString().split('T')[0] : null)
    }));

    // Step 2: Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { 
          role: "user", 
          content: `User's expense data (last 100 transactions): ${JSON.stringify(expenseContext)}\n\nUser question: ${message}\n\nExtract the intent and parameters from the user's question.` 
        }
      ],
      temperature: 0.3, // Lower = more deterministic
      response_format: { type: "json_object" } // Force JSON response
    });

    // Parse LLM response to extract intent and parameters
    const llmResponse = JSON.parse(completion.choices[0].message.content);
    
    // Helper function to build date filter from dateRange
    const buildDateFilter = (dateRange) => {
      if (!dateRange || !dateRange.start || !dateRange.end) {
        return null;
      }
      // Create date range filter - include all expenses on the start and end dates
      const startDate = new Date(dateRange.start);
      startDate.setHours(0, 0, 0, 0); // Start of day
      const endDate = new Date(dateRange.end);
      endDate.setHours(23, 59, 59, 999); // End of day
      
      return {
        $or: [
          { date: { $gte: startDate, $lte: endDate } },
          // Fallback to createdAt if date field is not set (for backward compatibility)
          { 
            $and: [
              { date: { $exists: false } },
              { createdAt: { $gte: startDate, $lte: endDate } }
            ]
          }
        ]
      };
    };
    
    // Helper function to merge date filter with existing filter
    const mergeDateFilter = (filter, dateFilter) => {
      if (!dateFilter) {
        return filter;
      }
      // If filter already has conditions, combine with $and
      if (Object.keys(filter).length > 0) {
        return { $and: [filter, dateFilter] };
      }
      // Otherwise, just return the date filter
      return dateFilter;
    };
    
    // Step 3: Query database based on LLM intent
    let result = {};

    // Process different query types based on extracted intent
    switch (llmResponse.intent) {
      // Calculate total spending for a specific category
      case "category_total":
        const categoryFilter = { category: llmResponse.category };
        if (documentId) categoryFilter.documentId = documentId; // Filter by document if provided
        // Add date range filter if provided
        const categoryDateFilter = buildDateFilter(llmResponse.dateRange);
        const finalCategoryFilter = mergeDateFilter(categoryFilter, categoryDateFilter);
        const categoryExpenses = await Expense.find(finalCategoryFilter);
        const categoryTotal = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        // Build answer with date range info if provided
        let dateInfo = "";
        if (llmResponse.dateRange && llmResponse.dateRange.start && llmResponse.dateRange.end) {
          const startDate = new Date(llmResponse.dateRange.start).toLocaleDateString('en-GB');
          const endDate = new Date(llmResponse.dateRange.end).toLocaleDateString('en-GB');
          dateInfo = startDate === endDate ? ` on ${startDate}` : ` from ${startDate} to ${endDate}`;
        }
        result = {
          answer: `You spent ${categoryTotal.toFixed(2)} MKD on ${llmResponse.category}${dateInfo}.`,
          total: categoryTotal,
          count: categoryExpenses.length,
          expenses: categoryExpenses.slice(0, 10) // Limit to 10 for display
        };
        break;

      // Calculate total spending at a specific store (searches description)
      case "store_total":
        const storeFilter = {
          description: { $regex: llmResponse.store, $options: "i" } // Case-insensitive search
        };
        if (documentId) storeFilter.documentId = documentId; // Filter by document if provided
        // Add date range filter if provided
        const storeDateFilter = buildDateFilter(llmResponse.dateRange);
        const finalStoreFilter = mergeDateFilter(storeFilter, storeDateFilter);
        const storeExpenses = await Expense.find(finalStoreFilter);
        const storeTotal = storeExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        // Build answer with date range info if provided
        let storeDateInfo = "";
        if (llmResponse.dateRange && llmResponse.dateRange.start && llmResponse.dateRange.end) {
          const startDate = new Date(llmResponse.dateRange.start).toLocaleDateString('en-GB');
          const endDate = new Date(llmResponse.dateRange.end).toLocaleDateString('en-GB');
          storeDateInfo = startDate === endDate ? ` on ${startDate}` : ` from ${startDate} to ${endDate}`;
        }
        result = {
          answer: `You spent ${storeTotal.toFixed(2)} MKD at ${llmResponse.store}${storeDateInfo}.`,
          total: storeTotal,
          count: storeExpenses.length,
          expenses: storeExpenses.slice(0, 10)
        };
        break;

      // Calculate total spending across all expenses
      case "total_balance":
        const balanceFilter = {};
        if (documentId) balanceFilter.documentId = documentId; // Filter by document if provided
        // Add date range filter if provided
        const balanceDateFilter = buildDateFilter(llmResponse.dateRange);
        const finalBalanceFilter = mergeDateFilter(balanceFilter, balanceDateFilter);
        const allExpenses = await Expense.find(finalBalanceFilter);
        const total = allExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        result = {
          answer: `Your total spending is ${total.toFixed(2)} MKD across ${allExpenses.length} transactions.`,
          total: total,
          count: allExpenses.length
        };
        break;

      // List expenses with optional filters
      case "list_expenses":
        const filter = {};
        if (documentId) filter.documentId = documentId; // Filter by document if provided
        if (llmResponse.category) filter.category = llmResponse.category;
        if (llmResponse.store) {
          filter.description = { $regex: llmResponse.store, $options: "i" };
        }
        // Add date range filter if provided
        const listDateFilter = buildDateFilter(llmResponse.dateRange);
        const finalListFilter = mergeDateFilter(filter, listDateFilter);
        const expensesData = await Expense.find(finalListFilter).limit(20).sort({ date: -1, createdAt: -1 });
        const listTotal = expensesData.reduce((sum, exp) => sum + exp.amount, 0);
        result = {
          answer: `Here are your expenses${llmResponse.category ? ` for ${llmResponse.category}` : ""}${llmResponse.store ? ` at ${llmResponse.store}` : ""}${documentId ? " from this document" : ""} (Total: ${listTotal.toFixed(2)} MKD):`,
          expenses: expensesData,
          count: expensesData.length,
          total: listTotal
        };
        break;

      // Query expenses from a specific document
      case "document_query":
        const docFilter = {};
        if (documentId) docFilter.documentId = documentId;
        // Add date range filter if provided
        const docDateFilter = buildDateFilter(llmResponse.dateRange);
        const finalDocFilter = mergeDateFilter(docFilter, docDateFilter);
        const docExpenses = await Expense.find(finalDocFilter);
        const docTotal = docExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        result = {
          answer: `From this document, you have ${docExpenses.length} transactions totaling ${docTotal.toFixed(2)} MKD.`,
          total: docTotal,
          count: docExpenses.length,
          expenses: docExpenses.slice(0, 10)
        };
        break;

      // Handle unknown or unsupported intents
      default:
        result = {
          answer: "I'm not sure how to answer that. Try asking about spending by category (Food, Transport, etc.) or by store name.",
          error: "Unknown intent"
        };
    }

    // Return formatted response to frontend
    res.json({
      message: result.answer,
      data: result,
      intent: llmResponse.intent
    });

  } catch (error) {
    console.error("Chatbot error:", error);
    
    // Handle specific OpenAI errors
    if (error.response) {
      return res.status(500).json({ 
        error: "OpenAI API error",
        message: error.response.data?.error?.message || "Failed to process your question"
      });
    }
    
    res.status(500).json({ 
      error: "Failed to process your question",
      message: error.message 
    });
  }
};

