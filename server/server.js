import express from "express";
import "dotenv/config";
import cors from "cors";
import cookieParser from "cookie-parser";
import { initDB } from "./config/db.js";
import authRouter from "./routes/authRoutes.js";
import fileRouter from "./routes/fileRoutes.js";
import folderRouter from "./routes/folderRoutes.js";

const app = express();

// CORS configuration allowing credentialed requests from trusted frontend origins
const allowedOrigins = (process.env.ORIGINS || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));

// Parse incoming cookies and JSON request bodies up to 100 MB
app.use(cookieParser());
app.use(express.json({ limit: "100mb" }));

// Health check endpoint
app.get("/", (_req, res) => res.send("bVault Server is Running"));

// Application API routes
app.use("/api/auth", authRouter);
app.use("/api/folders", folderRouter);
app.use("/api/files", fileRouter);

// Centralized Express error-handling middleware
app.use((err, _req, res, _next) => {
    const status = err.status || (err.name === "MulterError" ? 400 : 500);
    res.status(status).json({ error: err.message || "Something went wrong!" });
});

const port = process.env.PORT || 3000;

// Initialize DB schema before accepting incoming HTTP requests
initDB()
    .then(() => {
        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });
    })
    .catch((err) => {
        console.error("Failed to start server:", err.message);
        process.exit(1);
    });
