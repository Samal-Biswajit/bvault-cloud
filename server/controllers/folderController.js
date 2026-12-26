import { sql } from "../config/db.js";

// Create new folder
// POST /api/folders
export const createFolder = async (req, res) => {
    try {
        const { name, parent, parent_id } = req.body;
        const rawParent = parent_id ?? parent;
        const targetParent = !rawParent || rawParent === "null" ? null : rawParent;

        if (!name?.trim()) {
            return res.status(400).json({ error: "Folder name is required." });
        }

        const trimmedName = name.trim();
        let folderPath = [];

        if (targetParent) {
            const [parentFolder] = await sql`
                SELECT id, path
                FROM folders
                WHERE id = ${targetParent} AND owner_id = ${req.user.id} AND is_trashed = false
            `;

            if (!parentFolder) {
                return res.status(404).json({ error: "Parent folder not found." });
            }

            folderPath = [...(parentFolder.path || []), parentFolder.id];
        }

        // Prevent duplicate active folder names within the same parent directory
        const [existing] = await sql`
            SELECT id
            FROM folders
            WHERE name = ${trimmedName}
              AND parent_id IS NOT DISTINCT FROM ${targetParent}
              AND owner_id = ${req.user.id}
              AND is_trashed = false
        `;

        if (existing) {
            return res.status(400).json({ error: "A folder with this name already exists here." });
        }

        const [folder] = await sql`
            INSERT INTO folders (name, parent_id, owner_id, path)
            VALUES (${trimmedName}, ${targetParent}, ${req.user.id}, ${folderPath})
            RETURNING *
        `;

        return res.status(201).json({ folder });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

// Get active subfolders in a directory (or root when parent_id is null/omitted)
// GET /api/folders
export const getFolders = async (req, res) => {
    try {
        const parent = req.query.parent_id ?? req.query.parent;
        const parentId = !parent || parent === "null" ? null : parent;

        const folders = await sql`
            SELECT *
            FROM folders
            WHERE owner_id = ${req.user.id}
              AND parent_id IS NOT DISTINCT FROM ${parentId}
              AND is_trashed = false
            ORDER BY name ASC
        `;

        return res.status(200).json({ folders });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

// Get folder details and ordered breadcrumb trail
// GET /api/folders/:id
export const getFolderDetails = async (req, res) => {
    try {
        const [folder] = await sql`
            SELECT *
            FROM folders
            WHERE id = ${req.params.id} AND owner_id = ${req.user.id} AND is_trashed = false
        `;

        if (!folder) {
            return res.status(404).json({ error: "Folder not found." });
        }

        // Fetch all ancestor folder names in one flat query via the materialized UUID[] path
        const ancestorIds = folder.path || [];
        const ancestors =
            ancestorIds.length > 0
                ? await sql`SELECT id, name FROM folders WHERE id = ANY(${ancestorIds}::uuid[])`
                : [];

        // Re-order fetched ancestors to match the root-to-parent order stored in folder.path
        const ancestorMap = new Map(ancestors.map((a) => [a.id, a.name]));
        const breadcrumbs = [
            { id: null, name: "My Drive" },
            ...ancestorIds.map((aid) => ({ id: aid, name: ancestorMap.get(aid) ?? "" })),
            { id: folder.id, name: folder.name },
        ];

        return res.status(200).json({ folder, breadcrumbs });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

// Rename folder
// PATCH /api/folders/:id/rename
export const renameFolder = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name?.trim()) {
            return res.status(400).json({ error: "Folder name is required." });
        }

        const [folder] = await sql`
            UPDATE folders
            SET name = ${name.trim()}, updated_at = NOW()
            WHERE id = ${req.params.id} AND owner_id = ${req.user.id} AND is_trashed = false
            RETURNING *
        `;

        if (!folder) {
            return res.status(404).json({ error: "Folder not found." });
        }

        return res.status(200).json({ folder });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};
