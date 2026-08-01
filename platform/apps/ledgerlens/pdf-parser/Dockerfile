FROM python:3.12-slim

# Install system dependencies for OCR (Tesseract + Ghostscript)
# Note: Ghostscript is AGPL but we only shell out to it (no linking) so copyleft doesn't apply
RUN apt-get update && apt-get install -y --no-install-recommends \
      tesseract-ocr \
      tesseract-ocr-eng \
      ghostscript \
      unpaper \
      qpdf \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy parser code
COPY parser.py main.py ./

# Verify no AGPL/GPL in dependencies
RUN pip install pip-licenses && \
    pip-licenses --format=json > /tmp/licenses.json && \
    if grep -Eq '"License":\s*"(A?GPL|SSPL|BUSL)"' /tmp/licenses.json; then \
      echo "ERROR: Copyleft license detected!"; \
      cat /tmp/licenses.json | grep -E "(A?GPL|SSPL|BUSL)"; \
      exit 1; \
    fi

EXPOSE 8002

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8002"]
