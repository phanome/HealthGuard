import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  createRecord,
  listMyRecords,
  listRecords
} from "../controllers/recordController.js";

const router = express.Router();

router.get("/me", authMiddleware, listMyRecords);

// GET /api/records
router.get("/", listRecords);

// POST /api/records
router.post("/", createRecord);

export default router;
