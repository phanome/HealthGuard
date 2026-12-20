import express from "express";
import multer from "multer";
import auth from "../middlewares/authMiddleware.js";
import { uploadReport, lifestylePlan, symptomCheck } from "../controllers/aiController.js";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

router.post("/symptom-checker", auth, symptomCheck);
router.post("/lifestyle-enhancer", auth, lifestylePlan);
router.post("/upload-report", auth, upload.single("file"), uploadReport);

export default router;
