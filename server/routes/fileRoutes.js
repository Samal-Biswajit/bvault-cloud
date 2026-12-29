import express from "express";
import { uploadFiles } from "../controllers/fileController.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const fileRouter = express.Router();

// All file routes require authentication
fileRouter.use(protect);

fileRouter.post("/upload", upload.array("files", 10), uploadFiles);

export default fileRouter;
