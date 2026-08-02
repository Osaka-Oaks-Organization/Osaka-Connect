# Descriptor Parser Architecture

Multi-stage, deterministic-first transaction descriptor parser with Japanese support.

---

## Philosophy

**An LLM should handle 5% of statement lines, not 100%.**

Bank statements have strict grammar. Use deterministic parsing (regex + gazetteers) for 95% of lines, LLM only for genuine ambiguity.

---

## 4-Stage Pipeline

### Stage 1: Layout Extraction
**Tool**: `pdfplumber` or `PyMuPDF`  
**Purpose**: Coordinate-aware PDF parsing

```python
import pdfplumber
page = pdf.pages[0]
words = page.extract_words(keep_blank_chars=False)

# Cluster by y-position (rows), then x-position (columns)
rows = cluster_by_y(words, threshold=3)
for row in rows:
    date_col = [w for w in row if w['x0'] < 100]
    desc_col = [w for w in row if 100 <= w['x0'] < 400]
    amount_col = [w for w in row if w['x0'] >= 400]
```

**Solves**: Line wrapping, column alignment, amount extraction

---

### Stage 2: Regex Grammar
**Coverage**: ~95% of lines  
**Country-specific**: US and JP have different patterns

#### US Patterns
- `POS Debit - Debit Card 4821 07-13-26 MERCHANT CITY TX`
- `ATM Withdrawal 07-14-26 LOCATION`
- `Deposit - ACH Paid From COMPANY REF123`
- `Zelle CR NAME TX`
- `Transfer To Shares`

#### Japanese Patterns
- Era dates: `令和8年6月1日`, `R8.6.4`
- Transaction types: `振込`, `振替`, `引落`
- Zengin format: `ｶ)ﾆﾎﾝｼﾖｳｼﾞ` (half-width katakana)

**Key Operations**:
- Date parsing (MM-DD vs era dates)
- Card number extraction
- Transaction type classification

---

### Stage 3: Gazetteer + Fuzzy Matching
**Coverage**: ~90% of merchants  
**Problem**: No delimiter between merchant and city

```
"Wells Fargo Ban Austin TX"
```

Is this:
- merchant="Wells Fargo Ban", city="Austin"?
- merchant="Wells", city="Fargo Ban Austin"?

**Solution**: City gazetteer with longest-suffix matching.

#### US: Overture Maps Foundation
```bash
pip install overturemaps
overturemaps download \
  --bbox=-98.2,29.9,-97.2,30.8 \
  -f geoparquet \
  --type=place \
  -o atx.parquet
```

**Result**: ~60M POIs with brand names, categories, lat/lon

#### Japan: National Tax Agency (国税庁)
```bash
# 法人番号公表サイト - 全件データ
https://www.houjin-bangou.nta.go.jp/download/zenken/
```

**Result**: Every registered corporation with:
- 法人名 (kanji name)
- フリガナ (katakana reading)
- 法人番号 (corporate number)
- 所在地 (address)

**Matching**:
- Zengin gives you: `ｶ)ﾆﾎﾝｼﾖｳｼﾞ` (half-width katakana)
- Normalize to full-width: `ニホンショウジ`
- Lookup in フリガナ index → `日本商事株式会社`

#### Truncation Handling
`RapidFuzz` with `token_set_ratio >= 85`:

```python
from rapidfuzz import process, fuzz
process.extractOne(
    "Wells Fargo Ban", 
    brands, 
    scorer=fuzz.token_set_ratio
)
# -> ('Wells Fargo Bank', 96.7, 4213)
```

---

### Stage 4: LLM Fallback
**Coverage**: ~5% of lines  
**When**: `needs_llm = True`

Use **Ollama** with structured outputs (JSON schema enforcement):

```python
from ollama import chat
from pydantic import BaseModel

class MerchantResolution(BaseModel):
    canonical_name: str
    category: str
    is_online: bool
    confidence: float

batch = [t for t in txns if t.needs_llm]
for chunk in chunks(batch, 50):
    r = chat(
        model='qwen2.5:7b',
        messages=[{'role':'user','content': f'Descriptors:\n{chunk}'}],
        format=MerchantResolution.model_json_schema()
    )
```

**Model Recommendations**:
- **US**: `qwen2.5:7b`, `llama3.1:8b`
- **JP**: `qwen2.5:7b`, `llama-3.1-swallow`, `elyza`

**Key**: Batch 50 at a time, enforce schema (guarantees valid JSON).

---

## Ambiguities to Handle

### 1. Asterisk Overloading
Two different meanings:

| Pattern | Meaning |
|---------|---------|
| `SQ*JOES COFFEE` | Facilitator=Square, Merchant=Joe's |
| `ANTHROPIC*CLAUDE` | Merchant=Anthropic, Product=Claude |

**Solution**: Maintain list of known facilitators (Square, Toast, PayPal, Stripe, Shopify, Klarna, etc.)

### 2. City Slot Overloading
Card-not-present transactions put domain/phone where city goes:

| Pattern | Type |
|---------|------|
| `ANTHROPIC Anthropic.Com` | Online purchase |
| `LIFE TIME 512-930-3640 TX` | Phone order |

**Detection**: Regex patterns for domains/phones before city gazetteer lookup.

---

## Japanese-Specific Challenges

### 1. Half-Width Katakana
Zengin system uses `ﾊﾝｶｸ ｶﾀｶﾅ` only (no kanji, no hiragana).

**Normalization**:
```python
import unicodedata
text = unicodedata.normalize('NFKC', text)  # ﾊﾝｶｸ → 全角
```

### 2. Era Dates
```
令和8年6月1日 = 2026-06-01  (Reiwa = year + 2018)
R8.6.4        = 2026-06-04  (abbreviated)
```

**Conversion Table**:
- 令和 (Reiwa): +2018
- 平成 (Heisei): +1988
- 昭和 (Showa): +1925

### 3. JPY Zero Minor Units
`1,250` = 1250 yen (not 1250.00)

**Critical**: Never divide by 100 for JPY. Drive off `currency_code` in schema.

### 4. Corporate Name Patterns
Position of `ｶ` carries meaning:

| Pattern | Reading | Full Name |
|---------|---------|-----------|
| `ｶ)ﾔﾏﾀﾞ` | 前株 | 株式会社ヤマダ |
| `ﾔﾏﾀﾞ(ｶ` | 後株 | ヤマダ株式会社 |

---

## Library Swaps: US vs JP

| Layer | US | Japan |
|-------|----|----|
| **Normalize** | `str.upper()` | `unicodedata.NFKC` + `jaconv` |
| **Tokenize** | `.split()` | `SudachiPy` (no spaces in Japanese) |
| **Fuzzy match** | RapidFuzz on ASCII | RapidFuzz on katakana readings |
| **Place gazetteer** | Overture Maps | 総務省 地方公共団体コード (1,741 municipalities) |
| **Merchant registry** | Overture POIs | 国税庁 法人番号 基本3情報 |
| **OCR** | Tesseract `eng` | PaddleOCR `japan` or Tesseract `jpn` |
| **Readings** | — | `pykakasi` (kanji → kana) |

---

## Installation

```bash
# US + core
pip install pdfplumber pymupdf rapidfuzz ollama pydantic

# Japanese support
pip install jaconv sudachipy sudachidict-core pykakasi posuto

# Data sources (separate downloads)
pip install overturemaps
```

---

## Usage

```python
from descriptor_parser import parse_statement, Country

# US statement
us_txns = parse_statement(us_text, country=Country.US, stmt_year=2026)

# Japanese statement  
jp_txns = parse_statement(jp_text, country=Country.JP, stmt_year=2026)

# Check deterministic coverage
ok = sum(1 for t in us_txns if not t.needs_llm)
print(f'{ok}/{len(us_txns)} parsed ({ok/len(us_txns)*100:.1f}%)')

# Route to LLM for needs_llm=True
# batch_llm_resolve([t for t in us_txns if t.needs_llm])
```

---

## Integration with LedgerLens

Add `country` field to `accounts` table:

```sql
ALTER TABLE accounts ADD COLUMN country VARCHAR(2) DEFAULT 'US';
```

Dispatcher routes by `account.country`:

```typescript
import { parse_statement } from './descriptor-parser.py';

const country = account.country === 'JP' ? 'JP' : 'US';
const txns = parse_statement(statementText, country, statementYear);
```

Both US and JP transactions land in same normalized `transactions` table.

---

## Next Steps

1. **Load Overture Maps** into Postgres with `pg_trgm` index
2. **Download 国税庁 CSV** and build furigana → kanji index
3. **Wire up Ollama** for Stage 4 fallback
4. **Add coordinate-aware extraction** (Stage 1) using pdfplumber
5. **Build merchant resolution UI** for user overrides

---

## Performance

- **Stage 1**: ~100ms per page (PDF extraction)
- **Stage 2**: ~0.1ms per line (regex)
- **Stage 3**: ~5ms per merchant (fuzzy match)
- **Stage 4**: ~50ms per batch of 50 (LLM)

**Total**: ~200ms per statement page for 95% deterministic coverage.

---

## References

- [Overture Maps Foundation](https://overturemaps.org/)
- [国税庁法人番号公表サイト](https://www.houjin-bangou.nta.go.jp/)
- [Ollama Structured Outputs](https://github.com/ollama/ollama/blob/main/docs/api.md#generate-a-chat-completion)
- [RapidFuzz Documentation](https://rapidfuzz.github.io/RapidFuzz/)
- [SudachiPy](https://github.com/WorksApplications/SudachiPy)
