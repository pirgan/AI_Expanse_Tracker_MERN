import { useState, useRef, useEffect } from "react";

// API base URL
const API_BASE_URL = "http://localhost:5000/chat";

// Chatbot component for natural language expense queries
const Chatbot = ({ selectedDocument, onDocumentChange }) => {
  // State for chat messages
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I can help you query your expenses. Try asking: 'How much did I spend on Food?' or 'What's my total spending?' or 'How much did I spend at [store name]?'"
    }
  ]);
  // State for user input
  const [input, setInput] = useState("");
  // State for loading indicator
  const [loading, setLoading] = useState(false);
  // Ref for auto-scrolling to bottom of chat
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Handle sending a message to the chatbot
  const handleSend = async (e) => {
    e.preventDefault();
    // Prevent empty messages or multiple simultaneous requests
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput(""); // Clear input field
    
    // Add user message to chat immediately
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      // Send query to backend chatbot endpoint
      // Include documentId if a document is selected for document-specific queries
      const response = await fetch(API_BASE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          message: userMessage,
          documentId: selectedDocument || null
        }),
      });

      // Check if request was successful
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to get response");
      }

      // Parse response data
      const data = await response.json();
      
      // Add assistant response with any additional data (like expense lists)
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: data.message,
        data: data.data // Include additional data if needed
      }]);
    } catch (error) {
      console.error("Chatbot error:", error);
      // Show error message to user
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: "Sorry, I encountered an error. Please try again or check if the OpenAI API key is configured." 
      }]);
    } finally {
      setLoading(false); // Reset loading state
    }
  };

  return (
    <div className="chatbot-container">
      <div className="chatbot-header">
        <h3>💬 Expense Assistant</h3>
        {selectedDocument && (
          <button
            onClick={() => onDocumentChange && onDocumentChange(null)}
            className="clear-document-btn"
            title="Clear document filter"
          >
            Clear Document Filter
          </button>
        )}
      </div>
      <div className="chatbot-messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.role}`}>
            <div className="message-content">
              {msg.content}
              {/* Display expense list if available */}
              {msg.data?.expenses && msg.data.expenses.length > 0 && (
                <div className="expense-list">
                  <ul>
                    {msg.data.expenses.slice(0, 5).map((exp, i) => (
                      <li key={i}>
                        {exp.description} - {exp.amount.toFixed(2)} MKD ({exp.category})
                      </li>
                    ))}
                  </ul>
                  {msg.data.count > 5 && (
                    <p className="more-info">... and {msg.data.count - 5} more</p>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="message assistant">
            <div className="message-content typing">Thinking...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSend} className="chatbot-input-form">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your expenses..."
          disabled={loading}
          className="chatbot-input"
        />
        <button type="submit" disabled={loading || !input.trim()} className="chatbot-send-btn">
          Send
        </button>
      </form>
    </div>
  );
};

export default Chatbot;

