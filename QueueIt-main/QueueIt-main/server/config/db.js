import mongoose from 'mongoose';

export let isUsingInMemory = false;

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/queueit';

  try {
    console.log(`🔌 Checking MongoDB connection at: ${uri}`);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 1500,
    });
    console.log('✅ Connected to MongoDB instance successfully.');
    isUsingInMemory = false;
  } catch (err) {
    console.log('⚡ External MongoDB not detected. Activating ultra-fast Zero-Config In-Memory Storage Engine...');
    isUsingInMemory = true;
    console.log('✅ In-Memory Data Store active (Zero setup required)!');
  }
};

export const disconnectDB = async () => {
  if (!isUsingInMemory) {
    try {
      await mongoose.disconnect();
    } catch (e) {
      // ignore
    }
  }
};
