import axios from "axios";
import FormData from "form-data";

const py = axios.create({
  baseURL: process.env.PYTHON_SERVER_URL || "http://localhost:5500",
  timeout: 90000,
});

export async function symptomCheck(req, res, next) {
  try {
    const message = req.body.message;
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Provide a non-empty message" });
    }

    const  {data}  = await py.post("/symptom-checker", { message });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function lifestylePlan(req, res, next) {
  try {
    const inputData = req.body.inputData;
    if (!inputData || typeof inputData !== "object" || Array.isArray(inputData)) {
      return res.status(400).json({ error: "Provide an inputData object" });
    }

    const { data } = await py.post("/lifestyle-enhancer", { inputData });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function uploadReport(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const form = new FormData();
    form.append("file", req.file.buffer, req.file.originalname);
    const  {data}  = await py.post("/upload-report", form);
    res.json(data);
  } catch (err) {
    next(err);
  }
}
// "file" ->Field name expected by FastAPI
//req.file.buffer-> Actual file content stored as binary data in memory
//req.file.originalname-> Original name of the uploaded file
