# Self-Hosted Tax Pipeline Setup Guide

Complete setup instructions for the privacy-first, self-hosted tax document processing pipeline.

---

## Prerequisites

- **Docker or Podman** - Container runtime
- **PostgreSQL 15+** with PostGIS extension
- **Redis 7+** - Job queue
- **Python 3.11+** - Parser workers
- **Node.js 20+** - Web application
- **At least 8GB RAM** - For OCR and parsing
- **50GB+ disk space** - For merchant gazetteers and document storage

---

## 1. Core Infrastructure Setup

### PostgreSQL + PostGIS

```bash
# Using Podman
podman run -d \
  --name ledgerlens-postgres \
  -e POSTGRES_USER=ledgerlens \
  -e POSTGRES_PASSWORD=<secure_password> \
  -e POSTGRES_DB=ledgerlens \
  -p 5432:5432 \
  -v ledgerlens-pg-data:/var/lib/postgresql/data \
  postgis/postgis:15-3.4

# Enable extensions
psql -h localhost -U ledgerlens -d ledgerlens << SQL
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
SQL

# Run migrations
psql -h localhost -U ledgerlens -d ledgerlens < migrations/001_initial_schema.sql
psql -h localhost -U ledgerlens -d ledgerlens < migrations/005_add_tax_tables.sql
```

### Redis

```bash
podman run -d \
  --name ledgerlens-redis \
  -p 6379:6379 \
  -v ledgerlens-redis-data:/data \
  redis:7-alpine redis-server --appendonly yes
```

### MinIO (S3-compatible storage)

```bash
podman run -d \
  --name ledgerlens-minio \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=<secure_password> \
  -p 9000:9000 \
  -p 9001:9001 \
  -v ledgerlens-minio-data:/data \
  quay.io/minio/minio server /data --console-address ":9001"

# Create buckets
mc alias set local http://localhost:9000 minioadmin <secure_password>
mc mb local/tax-documents-quarantine
mc mb local/tax-documents-processed
mc mb local/tax-documents-archive
```

### ClamAV (Malware scanning)

```bash
podman run -d \
  --name ledgerlens-clamav \
  -p 3310:3310 \
  -v ledgerlens-clamav-db:/var/lib/clamav \
  clamav/clamav:latest

# Wait for virus database update (can take 10-15 minutes on first run)
podman logs -f ledgerlens-clamav
```

---

## 2. Python Parser Environment

### Install Python Dependencies

```bash
cd server

# Create virtual environment
python3.11 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install core dependencies
pip install -r requirements-tax-parser.txt

# Install libpostal (requires C library)
# macOS
brew install libpostal
pip install postal

# Ubuntu/Debian
sudo apt-get install curl autoconf automake libtool pkg-config
git clone https://github.com/openvenues/libpostal
cd libpostal
./bootstrap.sh
./configure
make -j4
sudo make install
sudo ldconfig
cd ..
pip install postal
```

### Download PaddleOCR Models

```bash
# Models are downloaded automatically on first run
# Pre-download to avoid delays:
python << EOF
from paddleocr import PaddleOCR
ocr = PaddleOCR(use_angle_cls=True, lang='en', use_gpu=False)
print("PaddleOCR models downloaded successfully")
EOF
```

---

## 3. Merchant Gazetteer Setup

### Option A: Overture Maps (US + Global)

```bash
# Install Overture Maps CLI
pip install overturemaps

# Download Texas region (example)
overturemaps download \
  --bbox=-106.65,25.84,-93.51,36.50 \
  -f geoparquet \
  --type=place \
  -o data/overture_texas_places.parquet

# For Japan (full country)
overturemaps download \
  --bbox=122.93,24.04,153.99,45.52 \
  -f geoparquet \
  --type=place \
  -o data/overture_japan_places.parquet

# Load into PostgreSQL
python << 'EOF'
import pandas as pd
import geopandas as gpd
from sqlalchemy import create_engine

# Read Parquet
gdf = gpd.read_parquet('data/overture_texas_places.parquet')

# Connect to database
engine = create_engine('postgresql://ledgerlens:<password>@localhost/ledgerlens')

# Insert into merchant_gazetteer
gdf_sql = gdf.rename(columns={
    'names.primary': 'name',
    'brand.names.common[0].value': 'brand',
    'categories.main': 'category'
})

gdf_sql['source'] = 'overture'
gdf_sql['confidence'] = 0.95
gdf_sql['country'] = 'US'

gdf_sql.to_postgis(
    'merchant_gazetteer',
    engine,
    if_exists='append',
    index=False,
    dtype={'location': 'Geography'}
)

print(f"Loaded {len(gdf_sql)} places")
EOF
```

### Option B: Self-Hosted Photon Geocoder

```bash
# Download OpenStreetMap extract
mkdir -p data/osm
cd data/osm

# Texas + surrounding states
wget https://download.geofabrik.de/north-america/us/texas-latest.osm.pbf

# Japan (full country)
wget https://download.geofabrik.de/asia/japan-latest.osm.pbf

# Download Photon
cd ../..
wget https://github.com/komoot/photon/releases/download/0.5.0/photon-0.5.0.jar

# Import OSM data into Photon
java -Xmx4g -jar photon-0.5.0.jar \
  -nominatim-import \
  -osmium-tool /usr/local/bin/osmium \
  -data-dir data/photon \
  -country-codes us,jp \
  data/osm/texas-latest.osm.pbf

# Start Photon server
java -Xmx2g -jar photon-0.5.0.jar \
  -data-dir data/photon \
  -listen-port 2322 \
  -cors-any
```

### Japanese Address Data

```bash
# Install normalize-japanese-addresses
pip install normalize-japanese-addresses

# Download Japanese address master
mkdir -p data/japanese-addresses
cd data/japanese-addresses
curl -sL https://github.com/geolonia/japanese-addresses/archive/refs/heads/master.tar.gz | tar xzf -

# Download 国税庁 法人番号 data (Corporate Number System)
wget https://www.houjin-bangou.nta.go.jp/download/zenken/unicode.zip
unzip unicode.zip -d corporate-numbers

# Load corporate numbers into PostgreSQL
python << 'EOF'
import pandas as pd
from sqlalchemy import create_engine

# Read corporate number CSV (encoding: UTF-8)
df = pd.read_csv(
    'data/japanese-addresses/corporate-numbers/01_01_2024_unicode.csv',
    dtype=str
)

# Connect to database
engine = create_engine('postgresql://ledgerlens:<password>@localhost/ledgerlens')

# Insert into merchant_gazetteer
df_sql = df[[
    '商号又は名称',
    'フリガナ',
    '本店又は主たる事務所の所在地',
    '法人番号'
]].copy()

df_sql.columns = ['name', 'furigana', 'address', 'corporate_number']
df_sql['source'] = 'national_tax_agency'
df_sql['country'] = 'JP'
df_sql['confidence'] = 0.98

df_sql.to_sql(
    'merchant_gazetteer',
    engine,
    if_exists='append',
    index=False
)

print(f"Loaded {len(df_sql)} Japanese corporations")
EOF
```

---

## 4. FastAPI Parser Service

### Create FastAPI App

```python
# server/tax_parser_api.py
from fastapi import FastAPI, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from pathlib import Path
import tempfile
import clamd
from lib.parsers.w2_parser import W2Parser
from lib.parsers.receipt_parser import ReceiptParser

app = FastAPI(title="LedgerLens Tax Parser API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize ClamAV
clam = clamd.ClamdNetworkSocket(host='localhost', port=3310)

@app.post("/api/parser/upload")
async def upload_tax_document(file: UploadFile):
    """
    Stage 1: Upload and quarantine
    Stage 2: Virus scan
    Stage 3: Queue processing job
    """
    
    # Validate file type
    if not file.filename.endswith(('.pdf', '.png', '.jpg', '.jpeg')):
        raise HTTPException(400, "Invalid file type")
    
    # Save to temp location
    with tempfile.NamedTemporaryFile(delete=False, suffix=Path(file.filename).suffix) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name
    
    # Virus scan
    scan_result = clam.instream(content)
    if scan_result['stream'][0] != 'OK':
        Path(tmp_path).unlink()
        raise HTTPException(400, f"Virus detected: {scan_result['stream'][1]}")
    
    # Move to quarantine bucket (MinIO)
    # Enqueue processing job (Celery/BullMQ)
    
    return {
        "documentId": "doc_123",
        "status": "uploaded",
        "filename": file.filename,
        "size": len(content)
    }

@app.post("/api/parser/process/{document_id}")
async def process_document(document_id: str):
    """
    Stage 4-9: Extract, detect form, map fields, validate
    """
    # This would be called by worker queue
    pass

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)
```

### Start Parser Service

```bash
cd server
source venv/bin/activate
python tax_parser_api.py
```

---

## 5. Celery Worker Setup

### Create Celery Worker

```python
# server/tax_worker.py
from celery import Celery
from lib.parsers.document_processor import DocumentProcessor

app = Celery(
    'ledgerlens_tax',
    broker='redis://localhost:6379/0',
    backend='redis://localhost:6379/0'
)

processor = DocumentProcessor()

@app.task(name='process_tax_document')
def process_tax_document(document_id: str, file_path: str):
    """
    10-stage processing pipeline
    """
    result = processor.process(document_id, file_path)
    return result

@app.task(name='match_evidence')
def match_evidence(document_id: str):
    """
    Link tax documents to bank transactions
    """
    pass

@app.task(name='run_reconciliation')
def run_reconciliation(tax_year_id: str):
    """
    Run validation rules across tax year
    """
    pass
```

### Start Worker

```bash
celery -A tax_worker worker --loglevel=info --concurrency=4
```

---

## 6. Index Setup

### Create PostgreSQL Indexes

```sql
-- Merchant gazetteer performance indexes
CREATE INDEX CONCURRENTLY merchant_gazetteer_name_trgm 
  ON merchant_gazetteer USING GIN (name gin_trgm_ops);

CREATE INDEX CONCURRENTLY merchant_gazetteer_brand_trgm 
  ON merchant_gazetteer USING GIN (brand gin_trgm_ops) 
  WHERE brand IS NOT NULL;

CREATE INDEX CONCURRENTLY merchant_gazetteer_location_gist 
  ON merchant_gazetteer USING GIST (location);

-- Tax documents indexes
CREATE INDEX CONCURRENTLY tax_documents_person_year_idx 
  ON tax_documents(person_id, tax_year_id);

CREATE INDEX CONCURRENTLY tax_documents_status_idx 
  ON tax_documents(processing_status) 
  WHERE processing_status IN ('uploaded', 'processing');

-- Evidence links
CREATE INDEX CONCURRENTLY evidence_links_status_idx 
  ON evidence_links(status) 
  WHERE status = 'suggested';

-- Audit events
CREATE INDEX CONCURRENTLY tax_field_audit_events_created_idx 
  ON tax_field_audit_events(created_at DESC);
```

---

## 7. Environment Variables

```bash
# .env.local
DATABASE_URL=postgresql://ledgerlens:<password>@localhost:5432/ledgerlens
REDIS_URL=redis://localhost:6379/0

# MinIO
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=<secure_password>
MINIO_USE_SSL=false

# ClamAV
CLAMAV_HOST=localhost
CLAMAV_PORT=3310

# Photon (optional)
PHOTON_ENDPOINT=http://localhost:2322

# Parser API
PARSER_API_URL=http://localhost:8001

# Feature flags
ENABLE_CLOUD_OCR_FALLBACK=false
ENABLE_TAX_PIPELINE=true
```

---

## 8. Verification

### Test Components

```bash
# Test PostgreSQL + PostGIS
psql $DATABASE_URL -c "SELECT PostGIS_Version();"

# Test Redis
redis-cli ping

# Test MinIO
curl http://localhost:9000/minio/health/live

# Test ClamAV
echo "Test string" | nc localhost 3310

# Test Photon (if installed)
curl "http://localhost:2322/api?q=walmart+georgetown+tx"

# Test Parser API
curl http://localhost:8001/docs
```

### Test Tax Upload Flow

```bash
# Upload test W-2
curl -X POST http://localhost:8001/api/parser/upload \
  -F "file=@test/fixtures/sample-w2.pdf"

# Check processing status
curl http://localhost:8001/api/parser/status/doc_123
```

---

## 9. Data Volumes

Expected disk usage:

| Component | Size |
|-----------|------|
| PostgreSQL database | 2-5 GB |
| Overture Maps (Texas) | 500 MB |
| Overture Maps (Japan) | 1.2 GB |
| Photon index (Texas) | 2-3 GB |
| Photon index (Japan) | 5-7 GB |
| Japanese addresses | 300 MB |
| 国税庁 corporate data | 1.5 GB |
| PaddleOCR models | 500 MB |
| ClamAV virus database | 200 MB |
| Tax documents (1000) | 500 MB - 2 GB |

**Total: ~15-25 GB**

---

## 10. Production Hardening

### Security

- Use TLS/SSL for all connections
- Rotate MinIO keys monthly
- Restrict ClamAV to internal network
- Enable PostgreSQL SSL mode
- Set up firewall rules (only expose web UI)
- Regular virus database updates

### Backup

```bash
# PostgreSQL daily backup
pg_dump $DATABASE_URL | gzip > backups/ledgerlens-$(date +%Y%m%d).sql.gz

# MinIO bucket sync
mc mirror local/tax-documents-processed backups/documents/

# Retain 30 days of backups
find backups/ -name "*.gz" -mtime +30 -delete
```

### Monitoring

- Set up Prometheus + Grafana
- Monitor Celery queue depth
- Track OCR processing time
- Alert on failed virus scans
- Monitor disk usage (documents grow fast)

---

## Troubleshooting

### PaddleOCR Out of Memory

```bash
# Reduce batch size
export PADDLE_OCR_BATCH_SIZE=1

# Or disable GPU
export CUDA_VISIBLE_DEVICES=""
```

### Photon Import Fails

```bash
# Install osmium-tool
brew install osmium-tool  # macOS
sudo apt-get install osmium-tool  # Ubuntu
```

### ClamAV Not Starting

```bash
# Wait for database update
podman logs -f ledgerlens-clamav

# Update manually if needed
podman exec ledgerlens-clamav freshclam
```

### Slow Fuzzy Matching

```bash
# Increase PostgreSQL work_mem
psql $DATABASE_URL -c "ALTER SYSTEM SET work_mem = '256MB';"
psql $DATABASE_URL -c "SELECT pg_reload_conf();"
```

---

## Next Steps

1. **Configure tax year** - Create tax_years records
2. **Upload first document** - Test W-2 processing
3. **Review parsed fields** - Check extraction accuracy
4. **Confirm merchant locations** - Build resolution cache
5. **Link evidence** - Match to bank transactions
6. **Run reconciliation** - Validate totals

For form-specific setup (W-2, 1099, Schedule C), see:
- `server/lib/parsers/forms/w2-definition.ts`
- `server/lib/parsers/forms/1099-nec-definition.ts`
- `TAX_PIPELINE_ARCHITECTURE.md`
