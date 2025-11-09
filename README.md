# MERN Expense Tracker

A full-stack expense tracking application built with MongoDB, Express, React, and Node.js. Features include manual expense entry, PDF bank statement upload with AI-powered transaction extraction, and a natural language chatbot for querying expenses.

## Features

- 💰 **Expense Management**: Add, edit, and delete expenses with categories
- 📄 **PDF Upload**: Upload bank statements (PDF) and automatically extract transactions using AI
- 🤖 **AI Chatbot**: Query your expenses using natural language (powered by GPT-3.5-turbo)
- 📊 **Balance Tracking**: View total balance with manual refresh
- 🔍 **Search & Filter**: Search expenses by description and filter by category
- 📅 **Date Tracking**: Track transaction dates for each expense
- 📱 **Responsive Design**: Modern, clean UI with pagination

## Tech Stack

### Frontend
- React
- Vite
- CSS3

### Backend
- Node.js
- Express
- MongoDB (Mongoose)
- OpenAI API (GPT-3.5-turbo)
- Multer (file uploads)
- pdf-parse (PDF text extraction)

## Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account (or local MongoDB)
- OpenAI API key

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd mern-expense-tracker
   ```

2. **Install server dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Install client dependencies**
   ```bash
   cd ../client
   npm install
   ```

4. **Configure environment variables**
   
   Create a `.env` file in the `server` directory (see `server/ENV_SETUP.md` for detailed instructions):
   ```bash
   cd ../server
   ```
   
   Create `.env` file with:
   ```
   MONGODB_URI=your_mongodb_connection_string
   PORT=5000
   OPENAI_API_KEY=your_openai_api_key
   NODE_ENV=development
   ```
   
   **Important**: The `.env` file is gitignored and will not be committed. See `server/ENV_SETUP.md` for setup instructions.

## Running the Application

1. **Start the server**
   ```bash
   cd server
   node server.js
   ```
   Server will run on `http://localhost:5000`

2. **Start the client** (in a new terminal)
   ```bash
   cd client
   npm run dev
   ```
   Client will run on `http://localhost:5173` (or another port if 5173 is busy)

3. **Open your browser**
   Navigate to `http://localhost:5173`

## Project Structure

```
mern-expense-tracker/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── App.jsx         # Main app component
│   │   └── main.jsx        # Entry point
│   └── package.json
├── server/                 # Express backend
│   ├── config/            # Database configuration
│   ├── controllers/       # Route controllers
│   ├── models/            # Mongoose models
│   ├── routes/            # API routes
│   ├── server.js          # Server entry point
│   └── package.json
└── README.md
```

## API Endpoints

### Expenses
- `GET /expenses` - Get all expenses (with pagination, search, filter)
- `GET /expenses/balance` - Get total balance
- `POST /expenses` - Create new expense
- `PUT /expenses/:id` - Update expense
- `DELETE /expenses/:id` - Delete expense

### Documents
- `POST /documents/upload` - Upload PDF bank statement
- `GET /documents` - Get all uploaded documents
- `GET /documents/:documentId/expenses` - Get expenses from a document

### Chatbot
- `POST /chat` - Query expenses using natural language

## Usage

### Adding Expenses
1. Fill in the expense form with description, amount, category, and date
2. Click "Add Expense"
3. The expense will appear in the transaction list

### Uploading PDF Bank Statements
1. Click "Choose PDF File" and select a bank statement PDF
2. Click "Upload & Extract"
3. The system will extract transactions using AI and add them to your expenses

### Querying Expenses with Chatbot
1. Type a natural language question in the chatbot (e.g., "How much did I spend on Food?")
2. The chatbot will analyze your expenses and provide an answer

### Refreshing Data
- Click the "🔄 Refresh" button in the Transactions section to reload expenses and balance
- Balance starts at 0 and updates when you refresh or add/edit/delete expenses

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `MONGODB_URI` | MongoDB connection string | Yes |
| `OPENAI_API_KEY` | OpenAI API key for chatbot and PDF extraction | Yes |
| `PORT` | Server port (default: 5000) | No |
| `NODE_ENV` | Environment (development/production) | No |

## License

ISC

## Author

Danko

