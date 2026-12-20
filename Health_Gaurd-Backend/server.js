import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import recordRoutes from "./routes/recordRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import errorHandler from "./middlewares/errorHandler.js";

const { PORT = 8080, FRONTEND_ORIGIN = "http://localhost:5173", MONGO_URI, JWT_SECRET } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error("Set MONGO_URI and JWT_SECRET in .env");

const app = express();
app.use(cors({ origin: FRONTEND_ORIGIN, credentials: true }));
app.use(express.json({ limit: "2mb" }));

app.get("/", (req, res) => res.json({ status: "ok", service: "Health_Gaurd backend" }));
app.use("/api/auth", authRoutes);
app.use("/api/records", recordRoutes);
app.use("/api/ai", aiRoutes);
app.use(errorHandler);

await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log("HealthGuard listening on port", PORT));
