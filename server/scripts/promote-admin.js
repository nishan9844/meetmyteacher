import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";

const email = process.argv[2]?.trim().toLowerCase();

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run admin:promote -- existing-account@example.com");
  process.exit(1);
}

try {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing from .env.");
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { role: "admin" } },
    { returnDocument: "after", runValidators: true },
  );

  if (!user) throw new Error(`No Meet My Teacher account exists for ${email}. Create the account first.`);
  console.log(`Administrator access enabled for ${user.email}.`);
} catch (error) {
  console.error(`Could not grant administrator access: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
