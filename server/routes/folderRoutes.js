import express from "express";
import { protect } from "../middleware/auth.js";
import { createFolder, getFolderDetails, getFolders, renameFolder } from "../controllers/folderController.js";

const folderRouter = express.Router();

// All folder routes require an authenticated user
folderRouter.use(protect);

folderRouter.post("/", createFolder);
folderRouter.get("/", getFolders);
folderRouter.get("/:id", getFolderDetails);
folderRouter.patch("/:id/rename", renameFolder);

export default folderRouter;
