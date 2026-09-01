import dns from "dns";
import mongoose from "mongoose";

dns.setServers([
  "8.8.8.8",
  "1.1.1.1"
]);

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      family: 4  // ← forces IPv4, fixes many ECONNREFUSED errors
    });
    console.log("MongoDB Connected!");
  } catch (error) {
    // console.log("Connection error:", error);
    // process.exit(1);

    console.error("MongoDB Connection Error");
    console.error("Name:", error.name);
    console.error("Code:", error.code);
    console.error("Message:", error.message);

    process.exit(1);
  }
};

export default connectDB;