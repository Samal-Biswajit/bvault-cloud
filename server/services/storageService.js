import { sql } from "../config/db.js";

/**
 * Atomically adjusts a user's storage_used byte count without dropping below zero.
 */
export const adjustUserStorage = async (userId, deltaBytes) => {
    const [user] = await sql`
        UPDATE users
        SET storage_used = GREATEST(0, storage_used + ${deltaBytes}), updated_at = NOW()
        WHERE id = ${userId}
        RETURNING storage_used
    `;

    return user ? Number(user.storage_used) : null;
};
