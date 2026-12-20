
# FASTAPI SERVER (Groq and OCR)

import os # Used to access environment variables
import json
from io import BytesIO # Used to handle in-memory binary streams (for image processing) so we can read uploaded files without saving them to disk
import re # Regular Expression or extracting patterns from text

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile
from pydantic import BaseModel, ValidationError
# This tells FastAPI that the request body must contain a field named message containing a string.
from pdf2image import convert_from_bytes
from PIL import Image
import pytesseract
import requests


# ENV + API SETUP

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    raise RuntimeError("Set GROQ_API_KEY in Server/.env or the environment")

MODEL = "openai/gpt-oss-20b"
COMPLETIONS_URL = "https://api.groq.com/openai/v1/chat/completions"

HEADERS = {
    "Authorization": f"Bearer {GROQ_API_KEY}",
    "Content-Type": "application/json"
}


# FastAPI APP

app = FastAPI(title="HealthGuard AI Backend")


# Pydantic Models

class SymptomRequest(BaseModel):
    message: str

class LifestyleRequest(BaseModel):
    inputData: dict


class SymptomResult(BaseModel):
    conditions: list[dict[str, str]]
    tests: list[dict[str, str]]
    remedies: list[dict[str, str]]
    doctor: dict[str, str]
    disclaimer: dict[str, str]

# INFERENCE FUNCTION

def ask_model(prompt: str, json_mode: bool = False) -> str:
    payload = {
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "max_completion_tokens": 900,
        "reasoning_effort": "low",
    }

    if json_mode:
        payload["response_format"] = {"type": "json_object"}

    try:
        res = requests.post(COMPLETIONS_URL, json=payload, headers=HEADERS, timeout=45)
        res.raise_for_status()
        content = res.json()["choices"][0]["message"]["content"]
    except (requests.RequestException, ValueError, KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=500, detail="AI request failed") from exc

    if not isinstance(content, str) or not content.strip():
        raise HTTPException(status_code=500, detail="Empty AI response")
    return content


# SYMPTOM CHECKER

@app.post("/symptom-checker")
def symptom_checker(req: SymptomRequest):
    symptoms = req.message.strip()

    prompt = f"""
You are a medical assistant. Analyze symptoms and return STRICT JSON ONLY — no markdown, no explanation, no code blocks.

Required format:
{{
  "conditions": [{{ "name": "Condition A", "probability": "70%" }}],
  "tests": [{{ "name": "Test A", "description": "Reason" }}],
  "remedies": [{{ "name": "Remedy A", "description": "How it helps" }}],
  "doctor": {{ "when_to_visit": "Guidance" }},
  "disclaimer": {{ "text": "Disclaimer" }}
}}

Symptoms to analyze: {symptoms}
"""

    raw = ask_model(prompt, json_mode=True)
    try:
        result = SymptomResult.model_validate_json(raw)
    except ValidationError as exc:
        raise HTTPException(status_code=500, detail="Invalid symptom analysis") from exc

    return {"response": result}

# LIFESTYLE ENHANCER

@app.post("/lifestyle-enhancer")
def lifestyle_enhancer(req: LifestyleRequest):
    prompt = f"""
Analyze this health data and produce a structured lifestyle improvement plan.

Data:
{json.dumps(req.inputData, indent=2)}

Write detailed sections:
- Health Summary
- Diet Plan
- Fitness Plan
- Environmental Advice
- Risk Precautions
- Disclaimer
"""

    text = ask_model(prompt)
    return {"report": text}

# ----------------------------------------------------------
# OCR PARSING
# ----------------------------------------------------------
def extract_text_from_image(image: Image.Image) -> str:
    return pytesseract.image_to_string(image)

def extract_medical_values(text: str) -> dict:
    def find(pattern):
        m = re.search(pattern, text, re.IGNORECASE)
        return m.group(1) if m else ""

    return {
        "hemoglobin": find(r"hemoglobin[:\s]*([\d\.]+)"),
        "wbc": find(r"wbc[:\s]*([\d\.]+)"),
        "platelets": find(r"platelets[:\s]*([\d\.]+)"),
        "cholesterol": find(r"cholesterol[:\s]*([\d\.]+)"),
        "hdl": find(r"hdl[:\s]*([\d\.]+)"),
        "ldl": find(r"ldl[:\s]*([\d\.]+)"),
        "triglycerides": find(r"triglycerides[:\s]*([\d\.]+)"),
        "tsh": find(r"tsh[:\s]*([\d\.]+)")
    }

# ----------------------------------------------------------
# UPLOAD REPORT (PDF/IMAGE OCR)
# ----------------------------------------------------------
@app.post("/upload-report")
async def upload_report(file: UploadFile):
    filename = file.filename or "upload"
    ext = filename.split(".")[-1].lower()

    content = await file.read(20 * 1024 * 1024 + 1)
    if len(content) > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Report exceeds 20 MB")

    try:
        if ext == "pdf":
            pages = convert_from_bytes(content)
            extracted_text = "\n".join(extract_text_from_image(page) for page in pages)
        else:
            with Image.open(BytesIO(content)) as img:
                extracted_text = extract_text_from_image(img.convert("RGB"))
    except Exception as exc:
        raise HTTPException(status_code=422, detail="Cannot read report") from exc

    parsed_values = extract_medical_values(extracted_text)

    return {
        "filename": filename,
        "raw_text": extracted_text,
        "parsed_values": parsed_values
    }

# ----------------------------------------------------------
# Root
# ----------------------------------------------------------
@app.get("/")
def root():
    return {"message": "Python AI Backend Running "}

# ----------------------------------------------------------
# Run server
# ----------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=5500, reload=True)
