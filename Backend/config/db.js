const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;

    if (!uri) {
      throw new Error('MONGO_URI is missing. Please check Backend/.env file.');
    }

    mongoose.set('strictQuery', true);

    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 45000,
    });

    console.log(`MongoDB connected: ${conn.connection.name}`);

    // Drop legacy unique index if it exists
    try {
      await mongoose.connection.db
        .collection('services')
        .dropIndex('name_1');

      console.log('Removed old services index');
    } catch (err) {
      // Ignore if index doesn't exist
    }

    return conn;
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    throw error;
  }
};

module.exports = connectDB;
