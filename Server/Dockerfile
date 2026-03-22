FROM python:3.11-slim

# Install system dependencies for OCR and PDF processing
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
      tesseract-ocr \
      poppler-utils && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Expose port (Render will use its own PORT env var)
EXPOSE 5500

# Start FastAPI via uvicorn — uses Render's PORT or falls back to 5500
CMD uvicorn server:app --host 0.0.0.0 --port ${PORT:-5500}
