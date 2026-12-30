import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import sessionRequestRoutes from "./routes/sessionRequests.js";
import teacherRoutes from "./routes/teachers.js";
import materialRoutes from "./routes/materials.js";
import subjectRoutes from "./routes/subjects.js";
import requirementRoutes from "./routes/requirements.js";
import { requireDatabase } from "./middleware/database.js";

const app = express();
const port = Number(process.env.PORT || 3001);
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/admin", requireDatabase, adminRoutes);
app.use("/api/teachers", requireDatabase, teacherRoutes);
app.use("/api/materials", requireDatabase, materialRoutes);
app.use("/api/subjects", requireDatabase, subjectRoutes);
app.use("/api/requirements", requireDatabase, requirementRoutes);
app.use("/api/session-requests", requireDatabase, sessionRequestRoutes);

app.get("/api/health", (_request, response) => {
  const connected = mongoose.connection.readyState === 1;
  response.status(connected ? 200 : 503).json({ status: connected ? "ok" : "unavailable", database: connected ? "connected" : "disconnected" });
});

async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is missing. Add the Atlas connection string to .env.");
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    console.log("MongoDB Atlas connected");
  } catch (error) {
    console.error(`MongoDB unavailable: ${error.message}`);
    console.error("The API is still running and will retry the Atlas connection in 15 seconds.");
    retryTimer = setTimeout(connectDatabase, 15000);
    retryTimer.unref();
  }
}

let retryTimer;
const server = app.listen(port, () => {
  console.log(`Meet My Teacher API listening on http://localhost:${port}`);
});

void connectDatabase();

for (const event of ["SIGINT", "SIGTERM"]) {
  process.on(event, async () => {
    clearTimeout(retryTimer);
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    process.exit(0);
  });
}
