import express from "express";
import cors from "cors";
import morgan from "morgan";
import mongoose from "mongoose";
import serviceRoutes from "./routes/serviceRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

const app = express();
const allowedOrigin = (process.env.CLIENT_URL || "http://localhost:5173").replace(
  /\/$/,
  ""
);

app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/services", serviceRoutes);
app.use("/api/incidents", incidentRoutes);

// Express 5 catch-all 404 (avoid bare "*" wildcard paths)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;