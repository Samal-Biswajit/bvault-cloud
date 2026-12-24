import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sql } from "../config/db.js";

const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Shared cookie options so res.cookie and res.clearCookie always use identical attributes.
 */
const getCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
    };
};

/**
 * Signs a 7-day JWT for userId, attaches it as an HTTP-only cookie, and sends JSON response.
 */
export const sendTokenResponse = (res, userId, statusCode = 200, extraData = {}) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is missing in environment variables.");
    }

    const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.cookie("token", token, {
        ...getCookieOptions(),
        maxAge: COOKIE_MAX_AGE_MS,
    });

    res.status(statusCode).json({ token, ...extraData });
};

// Register new user
// POST /api/auth/register
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name?.trim() || !email?.trim() || !password) {
            return res.status(400).json({ error: "Name, email, and password are required." });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const [existing] = await sql`SELECT id FROM users WHERE email = ${normalizedEmail}`;
        if (existing) {
            return res.status(400).json({ error: "User with this email already exists." });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const storageLimit = Number(process.env.MAX_STORAGE_PER_USER || 1073741824);

        const [user] = await sql`
            INSERT INTO users (name, email, password, storage_limit)
            VALUES (${name.trim()}, ${normalizedEmail}, ${hashedPassword}, ${storageLimit})
            RETURNING id, name, email, storage_used, storage_limit, created_at, updated_at
        `;

        return sendTokenResponse(res, user.id, 201, { user });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

// Login user
// POST /api/auth/login
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email?.trim() || !password) {
            return res.status(400).json({ error: "Email and password are required." });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const [user] = await sql`
            SELECT id, name, email, password, storage_used, storage_limit, created_at, updated_at
            FROM users
            WHERE email = ${normalizedEmail}
        `;

        if (!user) {
            return res.status(401).json({ error: "Invalid email or password." });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid email or password." });
        }

        delete user.password;

        return sendTokenResponse(res, user.id, 200, { user });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

// Logout user & clear HTTP-only auth cookie
// POST /api/auth/logout
export const logoutUser = async (_req, res) => {
    try {
        res.clearCookie("token", getCookieOptions());
        return res.status(200).json({ message: "Logged out successfully." });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

// Get current authenticated user profile & storage info
// GET /api/auth/me
export const getMe = async (req, res) => {
    try {
        // req.user is attached by the protect middleware
        return res.status(200).json({ user: req.user });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};
