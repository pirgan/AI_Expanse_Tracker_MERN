# Environment Variables Setup

Create a `.env` file in the `server` directory with the following variables:

```env
# MongoDB Connection String
# Replace with your MongoDB Atlas connection string
# Format: mongodb+srv://username:password@cluster.mongodb.net/database_name
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database_name

# Server Port (optional - defaults to 5000)
PORT=5000

# OpenAI API Key
# Get your API key from https://platform.openai.com/api-keys
OPENAI_API_KEY=your_openai_api_key_here

# Node Environment
NODE_ENV=development
```

## Getting Your MongoDB URI

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster (or use existing)
3. Click "Connect" on your cluster
4. Choose "Connect your application"
5. Copy the connection string
6. Replace `<password>` with your database password
7. Replace `<database>` with your database name (e.g., `ExpanseDB`)

## Getting Your OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (you won't be able to see it again)
5. Paste it in your `.env` file

## Important Notes

- **Never commit your `.env` file to Git!** It contains sensitive information.
- The `.env` file is already included in `.gitignore`
- Use `.env.example` or this file as a template for other developers

