/**
 * Adobe PDF Services — OAuth Server-to-Server + Extract / OCR.
 * Credentials: ADOBE_PDF_CLIENT_ID, ADOBE_PDF_CLIENT_SECRET (never commit).
 */

import JSZip from 'jszip';

const IMS_TOKEN = 'https://ims-na1.adobelogin.com/ims/token/v3';
const PDF_BASE = 'https://pdf-services.adobe.io';

type AdobeJobResult = {
  downloadUri?: string;
  asset?: { downloadUri?: string; assetID?: string };
  content?: { downloadUri?: string };
};

export async function getAdobeAccessToken(): Promise<string> {
  const clientId = process.env.ADOBE_PDF_CLIENT_ID;
  const clientSecret = process.env.ADOBE_PDF_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error(
      'ADOBE_PDF_CLIENT_ID and ADOBE_PDF_CLIENT_SECRET must be set',
    );
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
    scope:
      'openid,AdobeID,read_organizations,additional_info.projectedProductContext',
  });

  const res = await fetch(IMS_TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) {
    throw new Error(`Adobe token failed: ${res.status} ${await res.text()}`);
  }
  const json = (await res.json()) as { access_token: string };
  return json.access_token;
}

async function uploadPdf(
  token: string,
  clientId: string,
  bytes: Buffer,
): Promise<string> {
  const assetRes = await fetch(`${PDF_BASE}/assets`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'x-api-key': clientId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ mediaType: 'application/pdf' }),
  });
  if (!assetRes.ok) {
    throw new Error(`Adobe assets failed: ${await assetRes.text()}`);
  }
  const { uploadUri, assetID } = (await assetRes.json()) as {
    uploadUri: string;
    assetID: string;
  };

  const put = await fetch(uploadUri, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/pdf' },
    body: new Uint8Array(bytes),
  });
  if (!put.ok) {
    throw new Error(`Adobe upload failed: ${put.status}`);
  }
  return assetID;
}

/** Large scanned credit reports (100+ pages) routinely need several minutes. */
async function pollJob(
  token: string,
  clientId: string,
  statusUrl: string,
  maxAttempts = 240,
  intervalMs = 2500,
): Promise<AdobeJobResult> {
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, intervalMs));
    const res = await fetch(statusUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-key': clientId,
      },
    });
    if (!res.ok) continue;
    const json = (await res.json()) as AdobeJobResult & { status?: string };
    if (json.status === 'done' || json.status === 'completed') {
      return json;
    }
    if (json.status === 'failed') {
      throw new Error('Adobe job failed');
    }
  }
  throw new Error(
    `Adobe job timed out after ${Math.round((maxAttempts * intervalMs) / 1000)}s`,
  );
}

function isZip(buf: Buffer): boolean {
  return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b;
}

/** Pull text (+ table cells) from Adobe Extract JSON or zip(structuredData.json). */
export async function parseAdobeExtractPayload(buf: Buffer): Promise<{
  text: string;
  rawJson?: unknown;
  tables: string[][];
}> {
  let jsonBuf = buf;
  if (isZip(buf)) {
    const zip = await JSZip.loadAsync(buf);
    const entry =
      zip.file('structuredData.json') ||
      Object.values(zip.files).find(
        (f) => !f.dir && f.name.endsWith('structuredData.json'),
      );
    if (!entry) {
      const names = Object.keys(zip.files).join(', ');
      throw new Error(`Adobe zip missing structuredData.json (${names})`);
    }
    jsonBuf = Buffer.from(await entry.async('uint8array'));
  }

  const json = JSON.parse(jsonBuf.toString('utf8')) as {
    elements?: Array<{
      Text?: string;
      Path?: string;
      filePaths?: string[];
      attributes?: { NumCol?: number; NumRow?: number };
    }>;
  };

  const lines: string[] = [];
  const tables: string[][] = [];
  let currentTable: string[] = [];

  for (const el of json.elements ?? []) {
    if (el.Text) lines.push(el.Text);
    const path = el.Path ?? '';
    if (path.includes('/Table') && el.Text) {
      currentTable.push(el.Text);
    } else if (currentTable.length) {
      tables.push(currentTable);
      currentTable = [];
    }
  }
  if (currentTable.length) tables.push(currentTable);

  return {
    text: lines.join('\n'),
    rawJson: json,
    tables,
  };
}

async function downloadUri(uri: string): Promise<Buffer> {
  const fileRes = await fetch(uri);
  if (!fileRes.ok) {
    throw new Error(`Adobe download failed: ${fileRes.status}`);
  }
  return Buffer.from(await fileRes.arrayBuffer());
}

/** Extract structured text/tables from PDF (Extract API). */
export async function extractPdfText(
  bytes: Buffer,
  filename = 'document.pdf',
): Promise<{ text: string; rawJson?: unknown; tables: string[][] }> {
  void filename;
  const clientId = process.env.ADOBE_PDF_CLIENT_ID!;
  const token = await getAdobeAccessToken();
  const assetID = await uploadPdf(token, clientId, bytes);

  const op = await fetch(`${PDF_BASE}/operation/extractpdf`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'x-api-key': clientId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      assetID,
      elementsToExtract: ['text', 'tables'],
    }),
  });

  if (op.status !== 201 && !op.ok) {
    throw new Error(`Extract start failed: ${op.status} ${await op.text()}`);
  }
  const statusUrl = op.headers.get('location');
  if (!statusUrl) {
    throw new Error('No job location from Adobe Extract');
  }

  const done = await pollJob(token, clientId, statusUrl);
  const downloadUriStr =
    done.downloadUri ?? done.asset?.downloadUri ?? done.content?.downloadUri;
  if (!downloadUriStr) {
    throw new Error('No download URI from Adobe Extract');
  }

  const buf = await downloadUri(downloadUriStr);
  try {
    return await parseAdobeExtractPayload(buf);
  } catch (e) {
    // Fallback scrape if zip/json parse fails
    const asString = buf.toString('utf8');
    const textMatches = asString.match(/"Text"\s*:\s*"((?:\\.|[^"\\])*)"/g);
    if (textMatches?.length) {
      const text = textMatches
        .map((m) => {
          const inner = m.replace(/^"Text"\s*:\s*"/, '').replace(/"$/, '');
          try {
            return JSON.parse(`"${inner}"`) as string;
          } catch {
            return inner;
          }
        })
        .join('\n');
      return { text, tables: [] };
    }
    throw e;
  }
}

/**
 * OCR → searchable PDF bytes (download the OCR output asset).
 * Previous bug: OCR ran but Extract still used the original scan.
 */
export async function ocrPdfToBytes(
  bytes: Buffer,
  filename = 'document.pdf',
): Promise<{ bytes: Buffer; message: string }> {
  void filename;
  const clientId = process.env.ADOBE_PDF_CLIENT_ID!;
  const token = await getAdobeAccessToken();
  const assetID = await uploadPdf(token, clientId, bytes);

  const op = await fetch(`${PDF_BASE}/operation/ocr`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'x-api-key': clientId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ assetID, ocrLang: 'en-US' }),
  });
  if (op.status !== 201 && !op.ok) {
    throw new Error(`OCR start failed: ${op.status} ${await op.text()}`);
  }
  const statusUrl = op.headers.get('location');
  if (!statusUrl) throw new Error('No OCR job location');

  const done = await pollJob(token, clientId, statusUrl);
  const downloadUriStr =
    done.downloadUri ?? done.asset?.downloadUri ?? done.content?.downloadUri;
  if (!downloadUriStr) {
    throw new Error('No download URI from Adobe OCR');
  }

  const ocrBytes = await downloadUri(downloadUriStr);
  return {
    bytes: ocrBytes,
    message: 'OCR completed — extracted from searchable PDF',
  };
}

/** @deprecated use ocrPdfToBytes */
export async function ocrPdf(
  bytes: Buffer,
  filename: string,
): Promise<{ assetID: string; message: string }> {
  const result = await ocrPdfToBytes(bytes, filename);
  return { assetID: 'ocr-complete', message: result.message };
}
