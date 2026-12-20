import express from "express";
import { createRecord, fetchMyRecords } from "../controllers/recordController.js";
import auth from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/", auth, createRecord);
router.get("/me", auth, fetchMyRecords);

export default router;
