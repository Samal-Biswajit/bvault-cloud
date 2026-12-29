import crypto from "crypto";
import path from "path";
import { sql } from "../config/db.js";
import { adjustUserStorage } from "../services/storageService.js";
import { deleteFromStorage, uploadToStorage } from "../utils/s3Helper.js";

// Upload file(s) to S3-compatible storage and record metadata in PostgreSQL
// POST /api/files/upload
export const uploadFiles = async (req, res) => {
    try {
        if (!req.files?.length) {
            return res.status(400).json({ error: "No files uploaded." });
        }

        const folderId = req.body.folder_id || req.body.folderId;
        let targetFolderId = null;

        if (folderId && folderId !== "null" && folderId !== "root") {
            const [folder] = await sql`
                SELECT id
                FROM folders
                WHERE id = ${folderId} AND owner_id = ${req.user.id} AND is_trashed = false
            `;
            if (!folder) {
                return res.status(404).json({ error: "Target folder not found." });
            }
            targetFolderId = folder.id;
        }

        const totalNewBytes = req.files.reduce((acc, f) => acc + f.size, 0);

        if (Number(req.user.storage_used) + totalNewBytes > Number(req.user.storage_limit)) {
            const limitGb = (Number(req.user.storage_limit) / (1024 * 1024 * 1024)).toFixed(1);
            return res.status(400).json({ error: `Upload exceeds storage quota limit of ${limitGb} GB.` });
        }

        // Upload buffers to S3 and persist database metadata rows concurrently
        const createdFiles = await Promise.all(
            req.files.map(async (multerFile) => {
                const fileExt = path.extname(multerFile.originalname);
                const randomString = crypto.randomBytes(8).toString("hex");
                const s3Key = `users/${req.user.id}/${Date.now()}_${randomString}${fileExt}`;
                const mimeType = multerFile.mimetype || "application/octet-stream";

                await uploadToStorage(multerFile.buffer, s3Key, mimeType);

                try {
                    const [row] = await sql`
                        INSERT INTO files (name, original_name, mime_type, size, s3_key, folder_id, owner_id)
                        VALUES (${multerFile.originalname}, ${multerFile.originalname}, ${mimeType}, ${multerFile.size}, ${s3Key}, ${targetFolderId}, ${req.user.id})
                        RETURNING *
                    `;
                    return row;
                } catch (dbErr) {
                    // Prevent orphaned S3 objects if metadata insertion fails
                    await deleteFromStorage(s3Key).catch(() => {});
                    throw dbErr;
                }
            })
        );

        const updatedStorage = await adjustUserStorage(req.user.id, totalNewBytes);
        return res.status(201).json({ files: createdFiles, storage_used: updatedStorage });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};
