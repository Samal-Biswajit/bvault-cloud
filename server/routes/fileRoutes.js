import express from "express";
import {
    getFilePreviewUrl,
    getFiles,
    moveFile,
    renameFile,
    uploadFiles,
} from "../controllers/fileController.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const fileRouter = express.Router();

// All file routes require authentication
fileRouter.use(protect);

fileRouter.post("/upload", upload.array("files", 10), uploadFiles);
fileRouter.get("/", getFiles);
fileRouter.get("/:id/preview", getFilePreviewUrl);
fileRouter.patch("/:id/rename", renameFile);
fileRouter.patch("/:id/move", moveFile);

export default fileRouter;
