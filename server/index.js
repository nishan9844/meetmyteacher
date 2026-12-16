import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";

const app = express();
const port = Number(process.env.PORT || 3001);
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing. Copy .env.example to .env and add your Atlas connection string.");
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  app.listen(port, () => {
    console.log(`Meet My Teacher API listening on http://localhost:${port}`);
    console.log("MongoDB Atlas connected");
  });
}

start().catch((error) => {
  console.error(`Could not start the API: ${error.message}`);
  process.exit(1);
});

for (const event of ["SIGINT", "SIGTERM"]) {
  process.on(event, async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
}
