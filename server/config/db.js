import mongoose from 'mongoose';

const connectDB = async (mongoUri) => {
  const uri = mongoUri || process.env.MONGO_URI || 'mongodb://localhost:27017/attendance_management';
  const conn = await mongoose.connect(uri);
  return conn;
};

export default connectDB;
