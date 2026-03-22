import axios from "axios";
import FormData from "form-data";
import fs from "fs";

const PYTHON_SERVER_URL = process.env.PYTHON_SERVER_URL || "http://localhost:5500";

// --------------------------------------------------------
// 1️⃣ OCR HANDLER (Proxy to Python)
// POST /api/ai/upload-report
// --------------------------------------------------------
export const handleOCR = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const form = new FormData();
    form.append("file", fs.createReadStream(req.file.path), req.file.originalname);

    const fwRes = await axios.post(`${PYTHON_SERVER_URL}/upload-report`, form, {
      headers: { ...form.getHeaders() },
    });

    // Cleanup multer uploaded file immediately after sending
    try {
      fs.unlinkSync(req.file.path);
    } catch(err) {
      console.error("Cleanup error:", err);
    }

    return res.json(fwRes.data);
  } catch (err) {
    console.error("PROXY OCR ERROR:", err.message);
    if(err.response) {
       console.error(err.response.data);
    }
    return res.status(500).json({ error: "OCR failed" });
  }
};

// --------------------------------------------------------
// 2️⃣ LIFESTYLE ANALYZER (Proxy to Python)
// POST /api/ai/lifestyle-enhancer
// --------------------------------------------------------
export const lifestylePlan = async (req, res) => {
  try {
    const input = req.body?.inputData ?? {};
    const fwRes = await axios.post(`${PYTHON_SERVER_URL}/lifestyle-enhancer`, { inputData: input });
    return res.json(fwRes.data);
  } catch (err) {
    console.error("PROXY LIFESTYLE ERROR:", err.message);
    return res.status(500).json({ error: "Lifestyle analysis failed" });
  }
};

// --------------------------------------------------------
// 3️⃣ SYMPTOM CHECKER (Proxy to Python)
// POST /api/ai/symptom-checker
// --------------------------------------------------------
export const symptomCheck = async (req, res) => {
  try {
    const message = req.body?.message ?? "";
    const history = req.body?.history ?? [];
    
    const fwRes = await axios.post(`${PYTHON_SERVER_URL}/symptom-checker`, { message, history });
    return res.json(fwRes.data);
  } catch (err) {
    console.error("PROXY SYMPTOM CHECK ERROR:", err.message);
    return res.status(500).json({ error: "Symptom check failed" });
  }
};
