// src/index.js
// ----------------------------------------------------
// MAIN SERVER ENTRY POINT (ESM ONLY)
// ----------------------------------------------------

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import bodyParser from "body-parser";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";

// Routes
import authRoutes from "./routes/authRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import recordRoutes from "./routes/recordRoutes.js";

// ----------------------------------------------------
// ENV SETUP
// ----------------------------------------------------
dotenv.config();

const PORT = process.env.PORT || 8080;
const FRONTEND_ORIGIN =
  process.env.FRONTEND_ORIGIN || "http://localhost:5173";

// ----------------------------------------------------
// APP INIT
// ----------------------------------------------------
const app = express();

// ----------------------------------------------------
// LOG ENV STATUS (DEBUG ONLY)
// ----------------------------------------------------
console.log("ENV → FIREWORKS_API_KEY:", process.env.FIREWORKS_API_KEY ? "YES" : "NO");
console.log("ENV → FIREWORKS_MODEL:", process.env.FIREWORKS_MODEL || "MISSING");
console.log("ENV → MONGO_URI:", process.env.MONGO_URI ? "YES" : "NO");
console.log("FRONTEND_ORIGIN:", FRONTEND_ORIGIN);

// ----------------------------------------------------
// GLOBAL MIDDLEWARE
// ----------------------------------------------------
app.use(morgan("dev"));

app.use(
  cors({
    origin: true, // Allow all origins for mobile development
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(bodyParser.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());

// ----------------------------------------------------
// ROUTES
// ----------------------------------------------------
app.use("/api/auth", authRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/records", recordRoutes);

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "Health_Gaurd backend",
    ai: "Fireworks AI enabled",
  });
});

// ----------------------------------------------------
// GLOBAL ERROR HANDLER (LAST)
// ----------------------------------------------------
app.use((err, req, res, next) => {
  console.error("🔥 SERVER ERROR:", err.stack || err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

// ----------------------------------------------------
// DATABASE + SERVER START
// ----------------------------------------------------
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`🟢 MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    console.error("🔴 MongoDB Error:", err.message);
    console.warn("⚠️ Continuing without database connection. Auth/records operations will fail, but AI inference will still work.");
  }
};

const startServer = async () => {
  await connectDB();

  // Listen on 0.0.0.0 to allow access from other devices on the network
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Server running at http://0.0.0.0:${PORT}`);
    console.log(`🌐 CORS allowed: ALL`);
    console.log("🔥 Fireworks AI Integration Active");
  });
};

startServer();

export default app;
