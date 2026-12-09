# ==========================================================
# FASTAPI SERVER (Fireworks.ai + OCR)
# ==========================================================

import os
import json
import tempfile
import re
from datetime import datetime

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from pdf2image import convert_from_path
from PIL import Image
import pytesseract
import requests

# ----------------------------------------------------------
# ENV + API SETUP
# ----------------------------------------------------------
load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if GROQ_API_KEY:
    API_KEY = GROQ_API_KEY
    MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
    COMPLETIONS_URL = "https://api.groq.com/openai/v1/chat/completions"
else:
    API_KEY = os.getenv("FIREWORKS_API_KEY")
    MODEL = os.getenv("FIREWORKS_MODEL", "accounts/fireworks/models/llama-v3-8b-instruct")
    COMPLETIONS_URL = "https://api.fireworks.ai/inference/v1/chat/completions"

if not API_KEY:
    raise RuntimeError("Set GROQ_API_KEY or FIREWORKS_API_KEY")

HEADERS = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json"
}

# ----------------------------------------------------------
# FastAPI APP
# ----------------------------------------------------------
app = FastAPI(title="HealthGuard AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------------------------------------------------
# Pydantic Models
# ----------------------------------------------------------
class SymptomRequest(BaseModel):
    message: str
    history: list = []

class LifestyleRequest(BaseModel):
    inputData: dict

# ----------------------------------------------------------
# Inference Helper Function
# ----------------------------------------------------------
def ask_model(prompt: str, model: str = MODEL, max_tokens: int = 800):
    try:
        payload = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "max_tokens": max_tokens,
            "temperature": 0.6
        }

        if GROQ_API_KEY:
            payload["max_completion_tokens"] = payload.pop("max_tokens")
            payload["reasoning_effort"] = "low"

        res = requests.post(COMPLETIONS_URL, json=payload, headers=HEADERS, timeout=45)
        res.raise_for_status()

        data = res.json()
        return data["choices"][0]["message"]["content"]

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {e}")

def extract_json_from_text(text: str) -> dict:
    """Extract first valid JSON object from a string (handles markdown code blocks)."""
    # Try direct parse first
    try:
        return json.loads(text)
    except:
        pass

    # Strip markdown code blocks: ```json ... ``` or ``` ... ```
    stripped = re.sub(r"```(?:json)?\s*", "", text)
    stripped = re.sub(r"```", "", stripped)
    try:
        return json.loads(stripped.strip())
    except:
        pass

    # Find first { ... } block
    match = re.search(r"\{[\s\S]*\}", text)
    if match:
        try:
            return json.loads(match.group(0))
        except:
            pass

    return {"raw_output": text}


# ----------------------------------------------------------
# SYMPTOM CHECKER
# ----------------------------------------------------------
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

    raw = ask_model(prompt)

    parsed = extract_json_from_text(raw)
    return {"response": parsed}

# ----------------------------------------------------------
# LIFESTYLE ENHANCER
# ----------------------------------------------------------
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

    text = ask_model(prompt, max_tokens=900)
    return {"report": text}

# ----------------------------------------------------------
# OCR PARSING
# ----------------------------------------------------------
def extract_text_from_image(image: Image.Image) -> str:
    try:
        return pytesseract.image_to_string(image)
    except Exception as e:
        return f"[OCR error] {e}"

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
async def upload_report(file: UploadFile = File(...)):
    filename = file.filename or "upload"
    ext = filename.split(".")[-1].lower()

    with tempfile.NamedTemporaryFile(delete=False, suffix=f".{ext}") as tmp:
        tmp.write(await file.read())
        temp_path = tmp.name

    extracted_text = ""
    try:
        if ext == "pdf":
            pages = convert_from_path(temp_path)
            for p in pages:
                extracted_text += extract_text_from_image(p) + "\n"
        else:
            img = Image.open(temp_path).convert("RGB")
            extracted_text = extract_text_from_image(img)
    except Exception as e:
        extracted_text = f"[OCR error] {e}"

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
    return {"message": "Python AI Backend Running 🚀"}

# ----------------------------------------------------------
# Run server
# ----------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="0.0.0.0", port=5500, reload=True)
