#!/usr/bin/env python3
"""
PDF Parser API - FastAPI service for LedgerLens
"""

import tempfile
import os
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import parser as pdf_parser

app = FastAPI(title="LedgerLens PDF Parser")

# Allow CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "pdf-parser"}


@app.post("/extract")
async def extract_pdf(
    file: UploadFile = File(...),
    mode: str = Form("auto")
):
    """
    Extract amounts and text from PDF
    Mode: auto | local | ocr | extract | both
    """
    if not file.filename.lower().endswith('.pdf'):
        return JSONResponse(
            status_code=400,
            content={"ok": False, "error": "PDF files only"}
        )
    
    # Save uploaded file to temp location
    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name
    
    try:
        # Triage: digital vs scanned
        triage_result = pdf_parser.triage(tmp_path)
        is_digital = all(p["mode"] == "digital" for p in triage_result)
        
        pipeline = []
        
        if mode == "auto":
            if is_digital:
                pipeline.append("pdfplumber")
            else:
                pipeline.append("ocrmypdf")
                # TODO: Add OCR step here when needed
                # For now, just use pdfplumber on whatever we have
                pipeline.append("pdfplumber")
        else:
            pipeline.append(f"pdfplumber-{mode}")
        
        # Extract amounts
        amounts = pdf_parser.extract_amounts_simple(tmp_path)
        
        # Extract full text
        text_parts = []
        with pdf_parser.pdfplumber.open(tmp_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text() or ""
                text_parts.append(page_text)
        
        full_text = "\n\n".join(text_parts)
        
        # Classify document type
        doc_kind = None
        if full_text:
            doc_kind = pdf_parser.classify_page(full_text)

        statement = None
        if full_text:
            try:
                from dispatch import parse_by_country

                statement = parse_by_country(full_text)
            except Exception:
                statement = None
        
        return JSONResponse(content={
            "ok": True,
            "text": full_text,
            "amounts": amounts,
            "rates": [],  # TODO: Add rate extraction
            "pipeline": pipeline,
            "doc_kind": doc_kind,
            "triage": triage_result,
            "tables": [],  # TODO: Add table extraction with column bands
            "statement": statement,
        })
    
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"ok": False, "error": str(e)}
        )
    
    finally:
        # Clean up temp file
        try:
            os.unlink(tmp_path)
        except:
            pass


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
