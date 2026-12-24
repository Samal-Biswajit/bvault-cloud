import jwt from "jsonwebtoken";
import { sql } from "../config/db.js";

/**
 * Mandatory authentication guard reading JWT directly from the HTTP-only `token` cookie.
 */
export const protect = async (req, res, next) => {
    const token = req.cookies?.token;

    if (!token) {
        return res.status(401).json({ error: "Unauthorized. Please log in." });
    }

    if (!process.env.JWT_SECRET) {
        return next(new Error("JWT_SECRET is missing in environment variables."));
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ error: "Token invalid or expired. Please log in again." });
    }

    try {
        const [user] = await sql`
            SELECT id, name, email, storage_used, storage_limit, created_at, updated_at
            FROM users
            WHERE id = ${decoded.id}
        `;

        if (!user) {
            return res.status(401).json({ error: "User no longer exists." });
        }

        req.user = user;
        return next();
    } catch (error) {
        return next(error);
    }
};
