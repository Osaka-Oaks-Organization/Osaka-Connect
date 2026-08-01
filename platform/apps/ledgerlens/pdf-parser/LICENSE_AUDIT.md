# 📜 PDF Parser License Audit

## ⚠️ Critical: Why This Matters

**LedgerLens is a hosted service** (osakaoaks.org). Under AGPL-3.0, any software using AGPL libraries that's **deployed publicly** — including SaaS and hosted APIs — must either:
1. Release its entire source code under AGPL, OR
2. Buy a commercial license

This is a **real exposure** for LedgerLens. We must avoid AGPL/GPL dependencies entirely.

## ✅ Approved License-Clean Stack

| Tool | License | Role | Status |
|------|---------|------|--------|
| **pdfplumber** | MIT | Primary extraction (words, tables, bounding boxes) | ✅ Used |
| **pdfminer.six** | MIT | Dependency under pdfplumber | ✅ Transitive |
| **pypdfium2** | Apache-2.0 / BSD-3 | Page → PNG rendering for review UI | ✅ Used |
| **pypdf** | BSD-3 | Split/merge/page operations | ✅ Used |
| **OCRmyPDF** | MPL-2.0 | Scanned document normalization | ✅ Used |
| **Tesseract** | Apache-2.0 | OCR engine under OCRmyPDF | ✅ System dep |
| **Pydantic** | MIT | Data validation | ✅ Used |
| **FastAPI** | MIT | API framework | ✅ Used |

### MPL-2.0 Note (OCRmyPDF)
Mozilla Public License 2.0 is **file-level copyleft** only. You can:
- ✅ Use in commercial SaaS
- ✅ Link from proprietary code
- ✅ Distribute without source disclosure

You only need to share source if you **modify MPL-licensed files themselves**. We're using OCRmyPDF as-is, so we're compliant.

### Ghostscript Nuance
Ghostscript is AGPL, but OCRmyPDF shells out to it as a **separate process** (not linking). This is the same reasoning that lets proprietary software call `ffmpeg`. The AGPL copyleft doesn't reach into our Python code.

**Critical**: This must be documented so nobody removes it thinking it's a license violation.

## ❌ Explicitly Excluded (Copyleft)

| Tool | License | Problem | Replacement |
|------|---------|---------|-------------|
| **PyMuPDF** | AGPL-3.0 | Network-use clause for hosted apps | pypdfium2 |
| **Marker** | GPL-3.0 + restricted weights | Personal/research/startup <$2M only | Docling |
| **Surya** | GPL-3.0 | Copyleft | Docling |
| **MinerU** | AGPL-3.0 | Same as PyMuPDF | pdfplumber |
| **Camelot** (lattice mode) | AGPL via Ghostscript | Lattice mode links Ghostscript | pdfplumber tables |

## 🔒 License Enforcement in CI

### Build-Time Check
Our Dockerfile includes this check:

```dockerfile
RUN pip install pip-licenses && \
    pip-licenses --format=markdown --order=license \
    | grep -Ei 'GPL|AGPL|OpenRAIL|SSPL|BUSL' \
    && echo "❌ COPYLEFT LICENSE DETECTED" && exit 1 \
    || echo "✅ License audit passed"
```

**This fails the build** if any AGPL/GPL dependency is detected (including transitive dependencies).

### Manual Verification
```bash
cd pdf-parser
pip install -r requirements.txt
pip install pip-licenses

# Check all licenses
pip-licenses --format=markdown --order=license

# Look for copyleft (should be empty)
pip-licenses --format=markdown --order=license \
  | grep -Ei 'GPL|AGPL|OpenRAIL|SSPL|BUSL'
```

Empty output = clean bill of health.

### Add to GitHub Actions
```yaml
# .github/workflows/license-audit.yml
name: License Audit

on: [push, pull_request]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      
      - name: Install dependencies
        run: |
          cd pdf-parser
          pip install -r requirements.txt pip-licenses
      
      - name: Check for copyleft licenses
        run: |
          cd pdf-parser
          pip-licenses --format=markdown | tee licenses.md
          if grep -Ei 'GPL|AGPL|SSPL|BUSL' licenses.md; then
            echo "❌ Copyleft license detected!"
            exit 1
          fi
          echo "✅ All licenses are permissive"
```

## 📦 What This Costs

| Item | Cost |
|------|------|
| All libraries above | **$0** |
| Per-page extraction | **$0** |
| Documents leaving infrastructure | **None** |
| Compute | Existing Docker container |

**vs. ~$10/1,000 pages** for Azure Form Recognizer

The real win isn't cost at your volume — it's that **account numbers and balances never transit a third party**.

## 🔍 Verification Steps

### 1. Docker Build Test
```bash
cd pdf-parser
docker build -t ledgerlens-pdf-test .
```

If it builds successfully, no AGPL was detected.

### 2. Runtime License List
```bash
docker run ledgerlens-pdf-test pip-licenses --format=markdown
```

Manually review output for any GPL/AGPL.

### 3. Dependency Tree
```bash
pip install pipdeptree
pipdeptree -p pdfplumber,pypdfium2,ocrmypdf
```

Check for unexpected transitive dependencies.

## 🎯 Compliance Summary

✅ **SaaS Deployment**: Safe  
✅ **Commercial Use**: Unrestricted  
✅ **Source Disclosure**: Not required  
✅ **Proprietary Extensions**: Allowed  
✅ **Third-Party Hosting**: No restrictions  

## 📝 Legal Disclaimer

This audit reflects our engineering understanding as of August 2026. **We are not lawyers.** If Osaka Oaks LLC has legal counsel, spend 5 minutes reviewing AGPL implications before shipping to production.

Key questions for counsel:
1. Is LedgerLens strictly internal to Osaka Oaks employees?
2. Do we ever distribute modified GPL/AGPL code?
3. Are we comfortable with MPL-2.0 for OCRmyPDF?

For 99% of commercial SaaS cases, the stack above is **unambiguously safe**.

## 🚨 Transitive AGPL: How It Bites You

**Scenario**: Six months from now, someone runs:
```bash
pip install some-new-pdf-tool
```

That tool depends on `pymupdf` transitively. Your Docker build still succeeds. Your app still works. **You're now in AGPL violation.**

**Prevention**: The Dockerfile license check catches this at build time. Never remove it.

## 📚 Reference Links

- **MPL-2.0 FAQ**: https://www.mozilla.org/en-US/MPL/2.0/FAQ/
- **AGPL Explained**: https://www.gnu.org/licenses/agpl-3.0.html
- **Ghostscript Licensing**: https://www.ghostscript.com/licensing/index.html
- **OCRmyPDF License**: https://github.com/ocrmypdf/OCRmyPDF/blob/main/LICENSE

---

**Last Audited**: August 1, 2026  
**Next Review**: Before adding any new PDF-related dependency  
**Owner**: Engineering team / Jarrel Spiller
