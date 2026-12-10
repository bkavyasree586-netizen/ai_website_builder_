import mongoose from 'mongoose';

// Function to establish connection with MongoDB database
export const connectDB = async (): Promise<void> => {
  try {
    // Reads MongoDB Connection URI from environment variables or falls back to local instance
    const conn = await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_website_builder'
    );
    console.log(`✅ MongoDB Connected Successfully: ${conn.connection.host}`);
  } catch (error: any) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    // Exits process with failure code if database connection fails
    process.exit(1);
  }
};