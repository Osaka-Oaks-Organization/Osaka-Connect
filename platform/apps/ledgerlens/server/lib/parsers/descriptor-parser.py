"""
Statement descriptor parser — multi-country support.

4-stage pipeline:
  Stage 1: Layout extraction (coordinate-aware PDF parsing)
  Stage 2: Regex grammar (dates, card, ACH, transfers) — country-specific
  Stage 3: Gazetteer + fuzzy matching (merchant/city separation)
  Stage 4: LLM fallback (5% of lines)

Supports:
  - US credit unions (POS, ATM, ACH, Zelle, transfers)
  - Japanese banks (Zengin format, era dates, katakana normalization)
"""
import re
import unicodedata
from dataclasses import dataclass, field, asdict
from datetime import date
from typing import Optional, List
from enum import Enum

class Country(str, Enum):
    US = 'US'
    JP = 'JP'

US_STATES = {
    'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA',
    'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
    'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT',
    'VA','WA','WV','WI','WY','DC','PR',
}

# Payment aggregators / facilitators that prefix the real merchant with '*'
AGGREGATORS = {
    'SQ':   'Square',      'TST':  'Toast',       'PP':   'PayPal',
    'PAYPAL':'PayPal',     'LTF':  'Life Time',   'KLARNA':'Klarna',
    'SP':   'Shopify',     'WPY':  'WePay',       'IC':   'Instacart',
    'STRIPE':'Stripe',     'AMZN': 'Amazon',
}


@dataclass
class Txn:
    """Normalized transaction record — works for US and JP."""
    posted: Optional[date] = None
    transacted: Optional[date] = None
    kind: str = 'unknown'
    card_last4: Optional[str] = None
    country: Country = Country.US

    # Raw descriptor as it appears on statement
    descriptor_raw: str = ''
    
    # Merchant resolution
    merchant_raw: Optional[str] = None
    merchant_clean: Optional[str] = None
    merchant_canonical: Optional[str] = None  # From gazetteer
    aggregator: Optional[str] = None
    store_number: Optional[str] = None
    category: Optional[str] = None  # From Overture or 国税庁

    # Location (US)
    city: Optional[str] = None
    state: Optional[str] = None
    website: Optional[str] = None
    phone: Optional[str] = None
    
    # Location (JP)
    prefecture: Optional[str] = None  # 都道府県
    municipality: Optional[str] = None  # 市区町村
    furigana: Optional[str] = None  # フリガナ reading
    corporate_number: Optional[str] = None  # 法人番号

    # Transfer/payment details
    counterparty: Optional[str] = None
    reference: Optional[str] = None

    # Quality metrics
    confidence: float = 0.0
    needs_llm: bool = False
    notes: List[str] = field(default_factory=list)
    
    # Amount (populated by Stage 1 layout extraction)
    amount: Optional[float] = None
    currency: str = 'USD'


# ═══════════════════════════════════════════════════════════════
#  STAGE 2: US GRAMMAR
# ═══════════════════════════════════════════════════════════════

MD    = r'(?P<posted>\d{2}-\d{2})'
MDY   = r'(?P<txn>\d{2}-\d{2}-\d{2})'
CARD  = r'Debit Card (?P<card>\d{4})'

US_PATTERNS = [
    ('pos', re.compile(
        rf'^{MD}\s+POS Debit\s*-\s*{CARD}(?:\s+Transaction)?\s+{MDY}\s+(?P<desc>.+)$',
        re.I)),
    ('atm_fee', re.compile(
        rf'^{MD}\s+ATM Fee\s*-\s*Withdrawal\s+{MDY}\s+(?P<desc>.+)$', re.I)),
    ('atm', re.compile(
        rf'^{MD}\s+ATM Withdrawal\s+{MDY}\s+(?P<desc>.+)$', re.I)),
    ('ach_credit', re.compile(
        rf'^{MD}\s+Deposit\s*-\s*ACH\s+Paid From\s+(?P<company>.+?)\s+(?P<ref>[0-9A-Za-z]{{6}})$',
        re.I)),
    ('zelle', re.compile(
        rf'^{MD}\s+Zelle\s+(?P<dir>DB|CR)\s+(?P<name>.+?)\s+(?P<st>[A-Z]{{2}})$')),
    ('external', re.compile(
        rf'^{MD}\s+Paid To\s*-\s*(?P<name>.+?)\s+Chk\s+(?P<ref>\d+)$', re.I)),
    ('transfer', re.compile(
        rf'^{MD}\s+Transfer To (?P<target>Shares|Loan|Checking|Credit Card|Chkg Line Of Credit)\s*$',
        re.I)),
]

PHONE      = re.compile(r'^\d{3}-\d{3}-\d{4}$')
WEBSITE    = re.compile(r'^(?:Www\.[A-Za-z0-9-]+|[A-Za-z0-9-]+\.(?:Com|Net|Org|Io|Co|Life))$', re.I)
STORE_NUM  = re.compile(r'\s+(#\d+|[A-Z]-?\d{3,}|\d{4})(?=\s|$)')
AGG_SPLIT  = re.compile(r'^([A-Za-z][A-Za-z0-9.-]*)\*\s*(.*)$')

# US City gazetteer (Stage 3)
# TODO: Load from Overture Maps Parquet in production
US_GAZETTEER = {
    'TX': {'austin', 'georgetown', 'jarrell', 'round rock', 'dallas',
           'houston', 'san antonio', 'cedar park', 'pflugerville', 'temple'},
    'CA': {'los angeles', 'san francisco', 'cupertino', 'san jose', 'sacramento'},
    'MN': {'minneapolis', 'saint paul', 'chanhassen', 'duluth'},
    'OH': {'columbus', 'cleveland', 'cincinnati', 'toledo'},
    'AZ': {'phoenix', 'tempe', 'scottsdale', 'tucson'},
    'FL': {'miami', 'tampa', 'orlando', 'jacksonville'},
    'NY': {'new york', 'brooklyn', 'buffalo', 'rochester'},
}
US_ALL_CITIES = {c: st for st, cs in US_GAZETTEER.items() for c in cs}


# ═══════════════════════════════════════════════════════════════
#  STAGE 2: JAPANESE GRAMMAR
# ═══════════════════════════════════════════════════════════════

# Era date patterns: 令和8年6月1日, R8.6.4, 2026-06-01
JP_ERA_FULL = re.compile(r'(?P<era>[令平昭]和|[明大正])(?P<y>\d+)年(?P<m>\d+)月(?P<d>\d+)日')
JP_ERA_SHORT = re.compile(r'(?P<era>[RMHTS])(?P<y>\d+)\.(?P<m>\d+)\.(?P<d>\d+)')
JP_WESTERN = re.compile(r'(?P<y>\d{4})-(?P<m>\d{2})-(?P<d>\d{2})')

ERA_OFFSETS = {
    '令和': 2018, 'R': 2018,  # Reiwa
    '平成': 1988, 'H': 1988,  # Heisei
    '昭和': 1925, 'S': 1925,  # Showa
    '明治': 1867, 'M': 1867,  # Meiji
    '大正': 1911, 'T': 1911,  # Taisho
}

# Zengin (全銀) patterns: ｶ)ﾆﾎﾝｼﾖｳｼﾞ, ﾔﾏﾀﾞ(ｶ
JP_CORP_PREFIX = re.compile(r'^ｶ\)\s*(.+)$')  # 前株
JP_CORP_SUFFIX = re.compile(r'^(.+?)\s*\(ｶ$')  # 後株

JP_PATTERNS = [
    ('振込', re.compile(r'振込\s+(.+)')),  # Wire transfer
    ('振替', re.compile(r'振替\s+(.+)')),  # Internal transfer
    ('引落', re.compile(r'引落\s+(.+)')),  # Direct debit
]

# Japanese prefectures (都道府県) — Stage 3 gazetteer
# TODO: Load from 総務省 全国地方公共団体コード
JP_PREFECTURES = {
    '東京都', '大阪府', '京都府', '北海道',
    '神奈川県', '愛知県', '埼玉県', '千葉県', '兵庫県', '福岡県',
    '静岡県', '茨城県', '広島県', '新潟県', '宮城県', '長野県',
    # ... 47 total
}


def normalize_japanese(text: str) -> str:
    """NFKC normalization: ﾊﾝｶｸ → 全角, Ⅲ → 3, etc."""
    return unicodedata.normalize('NFKC', text)


def parse_era_date(m: re.Match) -> date:
    """Convert era date to Western calendar."""
    era, y, m, d = m.group('era'), int(m.group('y')), int(m.group('m')), int(m.group('d'))
    offset = ERA_OFFSETS.get(era)
    if not offset:
        raise ValueError(f'Unknown era: {era}')
    return date(offset + y, m, d)


# ═══════════════════════════════════════════════════════════════
#  STAGE 3: MERCHANT/CITY SEPARATION (US)
# ═══════════════════════════════════════════════════════════════

def split_city_us(tokens: List[str], state: Optional[str] = None) -> tuple:
    """Longest trailing token-run that is a known city."""
    pool = US_GAZETTEER.get(state) if state else set(US_ALL_CITIES)
    if not pool:
        return tokens, None
    for n in (3, 2, 1):  # Try 3-word cities first
        if len(tokens) < n:
            continue
        cand = ' '.join(tokens[-n:]).lower()
        if cand in pool:
            return tokens[:-n], ' '.join(tokens[-n:])
    return tokens, None


def parse_descriptor_us(desc: str, t: Txn) -> Txn:
    """US POS/ATM descriptor → merchant + location."""
    t.descriptor_raw = desc
    tokens = desc.split()

    # 1. Trailing state
    if tokens and tokens[-1] in US_STATES:
        t.state = tokens.pop()

    # 2. Card-not-present markers (phone/domain in city slot)
    if tokens and PHONE.match(tokens[-1]):
        t.phone = tokens.pop()
        t.notes.append('card-not-present: phone')
    elif tokens and WEBSITE.match(tokens[-1]):
        t.website = tokens.pop()
        t.notes.append('card-not-present: domain')
    else:
        # 3. Gazetteer city match
        tokens, city = split_city_us(tokens, t.state)
        if city:
            t.city = city
            t.confidence = 0.9
        elif t.state:
            t.notes.append('city not in gazetteer')
            t.confidence = 0.6
            t.needs_llm = True
        else:
            t.notes.append('no location markers')
            t.confidence = 0.5
            t.needs_llm = True

    body = ' '.join(tokens).strip()
    t.merchant_raw = body

    # 4. Aggregator split (SQ*MERCHANT or BRAND*PRODUCT)
    a = AGG_SPLIT.match(body)
    if a:
        prefix, rest = a.group(1), a.group(2).strip()
        key = prefix.upper().rstrip('.')
        if key in AGGREGATORS:
            t.aggregator = AGGREGATORS[key]
            body = rest or prefix
        else:
            body = prefix
            if rest:
                t.notes.append(f'product token: {rest!r}')

    # 5. Store number
    s = STORE_NUM.search(' ' + body)
    if s:
        t.store_number = s.group(1).strip()
        body = (' ' + body).replace(s.group(0), ' ').strip()

    t.merchant_clean = re.sub(r'\s{2,}', ' ', body).strip(' -')
    return t


def parse_descriptor_jp(desc: str, t: Txn) -> Txn:
    """Japanese descriptor → merchant (katakana → kanji via 法人番号)."""
    t.descriptor_raw = desc
    text = normalize_japanese(desc)

    # Corporate prefix/suffix patterns
    m_prefix = JP_CORP_PREFIX.match(text)
    m_suffix = JP_CORP_SUFFIX.match(text)
    
    if m_prefix:
        body = m_prefix.group(1)
        t.notes.append('前株 (kabushiki prefix)')
        t.merchant_raw = f'株式会社{body}'
    elif m_suffix:
        body = m_suffix.group(1)
        t.notes.append('後株 (kabushiki suffix)')
        t.merchant_raw = f'{body}株式会社'
    else:
        body = text

    t.furigana = body  # Store katakana for gazetteer lookup
    t.merchant_clean = body
    
    # TODO: Stage 3 — lookup in 国税庁 法人番号 CSV
    # Match t.furigana → corporate_name (kanji) + corporate_number
    t.confidence = 0.7
    t.needs_llm = True
    t.notes.append('needs 法人番号 lookup')
    
    return t


# ═══════════════════════════════════════════════════════════════
#  DISPATCHER
# ═══════════════════════════════════════════════════════════════

def parse_line_us(line: str, stmt_year: int, prev: Optional[Txn] = None):
    """US-specific Stage 2 parser."""
    line = line.rstrip()
    if not line.strip():
        return None, False

    for kind, pat in US_PATTERNS:
        m = pat.match(line)
        if not m:
            continue
        t = Txn(kind=kind, confidence=0.95, country=Country.US)
        g = m.groupdict()

        if g.get('posted'):
            m_str, d_str = g['posted'].split('-')
            t.posted = date(stmt_year, int(m_str), int(d_str))
        if g.get('txn'):
            m_str, d_str, y_str = g['txn'].split('-')
            t.transacted = date(2000 + int(y_str), int(m_str), int(d_str))
        if g.get('card'):
            t.card_last4 = g['card']

        if kind in ('pos', 'atm', 'atm_fee'):
            parse_descriptor_us(g['desc'], t)
        elif kind == 'ach_credit':
            company = g['company']
            t.reference = g['ref']
            parts = company.split()
            t.merchant_clean = parts[0]
            t.counterparty = ' '.join(parts[1:]) or None
        elif kind == 'zelle':
            t.counterparty = g['name']
            t.state = g['st']
            t.merchant_clean = g['name']
        elif kind == 'external':
            t.counterparty = g['name']
            t.reference = g['ref']
            t.merchant_clean = g['name']
        elif kind == 'transfer':
            t.merchant_clean = f"Transfer to {g['target'].lower()}"
            t.notes.append('counterparty on next line')
        return t, False

    # Continuation line handling
    if prev and prev.kind == 'transfer' and prev.counterparty is None:
        prev.counterparty = line.strip()
        prev.notes = [n for n in prev.notes if 'next line' not in n]
        return None, True
    if prev and prev.kind == 'pos' and prev.state is None:
        toks = line.strip().split()
        if toks and toks[-1] in US_STATES:
            st = toks.pop()
            _, city = split_city_us(toks, st)
            prev.state, prev.city = st, city
            prev.notes.append('wrapped descriptor')
            prev.confidence = 0.9
            return None, True

    t = Txn(kind='unparsed', descriptor_raw=line, confidence=0.0, needs_llm=True, country=Country.US)
    return t, False


def parse_line_jp(line: str, stmt_year: int, prev: Optional[Txn] = None):
    """Japanese-specific Stage 2 parser."""
    line = normalize_japanese(line.rstrip())
    if not line.strip():
        return None, False

    # Try era date patterns
    for pat in (JP_ERA_FULL, JP_ERA_SHORT, JP_WESTERN):
        m = pat.match(line)
        if m:
            if pat == JP_WESTERN:
                t_date = date(int(m.group('y')), int(m.group('m')), int(m.group('d')))
            else:
                t_date = parse_era_date(m)
            # TODO: Extract descriptor after date
            t = Txn(transacted=t_date, kind='unknown', confidence=0.6, country=Country.JP, currency='JPY')
            return t, False

    # Try transaction type patterns
    for kind, pat in JP_PATTERNS:
        m = pat.match(line)
        if not m:
            continue
        t = Txn(kind=kind, confidence=0.8, country=Country.JP, currency='JPY')
        desc = m.group(1)
        parse_descriptor_jp(desc, t)
        return t, False

    t = Txn(kind='unparsed', descriptor_raw=line, confidence=0.0, needs_llm=True, country=Country.JP, currency='JPY')
    return t, False


def parse_statement(text: str, country: Country = Country.US, stmt_year: int = 2026):
    """Main entry point: route by country."""
    parser = parse_line_jp if country == Country.JP else parse_line_us
    out, prev = [], None
    for raw in text.splitlines():
        t, consumed = parser(raw, stmt_year, prev)
        if consumed:
            continue
        if t is not None:
            out.append(t)
            prev = t
    return out


# ═══════════════════════════════════════════════════════════════
#  STAGE 4: LLM FALLBACK (needs_llm = True)
# ═══════════════════════════════════════════════════════════════

def batch_llm_resolve(txns: List[Txn], model: str = 'qwen2.5:7b'):
    """
    Send transactions with needs_llm=True to Ollama with structured output.
    
    Requires:
      pip install ollama pydantic
    
    from ollama import chat
    from pydantic import BaseModel
    
    class MerchantResolution(BaseModel):
        canonical_name: str
        category: str
        is_online: bool
        confidence: float
    
    batch = [t for t in txns if t.needs_llm]
    for chunk in chunks(batch, 50):
        prompt = "\\n".join(t.descriptor_raw for t in chunk)
        r = chat(model=model,
                 messages=[{'role':'user','content':f'Descriptors:\\n{prompt}\\nReturn JSON array.'}],
                 format=MerchantResolution.model_json_schema())
        # Parse r['message']['content'] and update chunk
    """
    pass  # TODO: Implement when Ollama is available


if __name__ == '__main__':
    import json, sys
    
    # Test US sample
    us_sample = """07-15 POS Debit - Debit Card 4821 07-13-26 Wells Fargo Ban Austin TX
07-16 ATM Withdrawal 07-14-26 EXXON #781 Round Rock TX
07-16 ATM Fee - Withdrawal 07-14-26 EXXON #781 Round Rock TX
07-18 Deposit - ACH Paid From DFAS-Cleveland Fed Salary AB12CD
07-20 Zelle CR Jane Doe TX
07-22 Transfer To Shares
  Share Draft"""
    
    # Test JP sample
    jp_sample = """R8.6.1 振込 ｶ)ﾆﾎﾝｼﾖｳｼﾞ
令和8年6月4日 引落 ﾔﾏﾀﾞ(ｶ"""
    
    country = Country.JP if '--jp' in sys.argv else Country.US
    sample = jp_sample if country == Country.JP else us_sample
    
    if len(sys.argv) > 1 and sys.argv[1] not in ('--jp', '--us'):
        sample = open(sys.argv[1]).read()
    
    txns = parse_statement(sample, country=country)
    ok = sum(1 for t in txns if not t.needs_llm)
    
    print(f'{ok}/{len(txns)} parsed deterministically ({ok/len(txns)*100:.1f}%)\n')
    for t in txns:
        d = {k: (v.isoformat() if isinstance(v, date) else v)
             for k, v in asdict(t).items() if v not in (None, '', [], 0.0, False)}
        print(json.dumps(d, ensure_ascii=False))
