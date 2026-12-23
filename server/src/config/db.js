const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the given URI (or MONGODB_URI from the environment).
 * Throws if the connection fails so the caller can decide how to handle it.
 */
async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI is not defined');
  }

  await mongoose.connect(uri, {
    // Fail fast instead of hanging for 30 seconds if MongoDB is unreachable.
    serverSelectionTimeoutMS: 5000,
  });

  return mongoose.connection;
}

/**
 * True when Mongoose reports an open connection (readyState 1).
 * The health endpoint uses this so it never reports healthy while disconnected.
 */
function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDB, isDatabaseConnected };
