import express from "express";
import "dotenv/config";
import cors from "cors";

const app = express();

// CORS configuration allowing credentialed requests from trusted frontend origins
const allowedOrigins = (process.env.ORIGINS || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));

// Parse JSON request bodies up to 100 MB
app.use(express.json({ limit: "100mb" }));

// Health check endpoint
app.get("/", (_req, res) => res.send("bVault Server is Running"));

// Centralized Express error-handling middleware
app.use((err, _req, res, _next) => {
    res.status(err.status || 500).json({ error: err.message || "Something went wrong!" });
});

const port = process.env.PORT || 3000;

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
