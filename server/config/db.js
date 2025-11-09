const mongoose = require("mongoose");

// Database connection function - establishes connection to MongoDB
const connectDB = async () => {
  try {
    // Get MongoDB URI from environment variables
    // IMPORTANT: Set MONGODB_URI in your .env file - never commit credentials to Git!
    const mongoURI = process.env.MONGODB_URI;
    if (!mongoURI) {
      throw new Error("MONGODB_URI is not defined in environment variables. Please create a .env file in the server directory. See server/ENV_SETUP.md for instructions.");
    }
    await mongoose.connect(mongoURI, {});
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("MongoDB connection error:", error);
    process.exit(1); // Exit process if connection fails
  }
};

module.exports = connectDB;
