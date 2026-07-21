/**
 * Adobe PDF Services — OAuth Server-to-Server + Extract / OCR.
 * Credentials: ADOBE_PDF_CLIENT_ID, ADOBE_PDF_CLIENT_SECRET (never commit).
 */

const IMS_TOKEN = 'https://ims-na1.adobelogin.com/ims/token/v3';
const PDF_BASE = 'https://pdf-services.adobe.io';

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
    scope: 'openid,AdobeID,read_organizations,additional_info.projectedProductContext',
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
  filename: string,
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
  void filename;
  return assetID;
}

async function pollJob(
  token: string,
  clientId: string,
  statusUrl: string,
): Promise<{ downloadUri?: string; asset?: { downloadUri: string } }> {
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const res = await fetch(statusUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-key': clientId,
      },
    });
    if (!res.ok) continue;
    const json = (await res.json()) as {
      status?: string;
      asset?: { downloadUri: string };
      content?: { downloadUri: string };
    };
    if (json.status === 'done' || json.status === 'completed') {
      return {
        downloadUri:
          json.asset?.downloadUri ?? json.content?.downloadUri,
        asset: json.asset,
      };
    }
    if (json.status === 'failed') {
      throw new Error('Adobe job failed');
    }
  }
  throw new Error('Adobe job timed out');
}

/** Extract structured text/tables from PDF (Extract API). */
export async function extractPdfText(
  bytes: Buffer,
  filename: string,
): Promise<{ text: string; rawJson?: unknown }> {
  const clientId = process.env.ADOBE_PDF_CLIENT_ID!;
  const token = await getAdobeAccessToken();
  const assetID = await uploadPdf(token, clientId, bytes, filename);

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
  const downloadUri = done.downloadUri ?? done.asset?.downloadUri;
  if (!downloadUri) {
    throw new Error('No download URI from Adobe Extract');
  }

  const fileRes = await fetch(downloadUri);
  const buf = Buffer.from(await fileRes.arrayBuffer());

  // Result is often a zip; try JSON parse, else string scrape
  try {
    const json = JSON.parse(buf.toString('utf8')) as {
      elements?: Array<{ Text?: string }>;
    };
    const text = (json.elements ?? [])
      .map((e) => e.Text)
      .filter(Boolean)
      .join('\n');
    return { text: text || buf.toString('utf8').slice(0, 200000), rawJson: json };
  } catch {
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
      return { text };
    }
    return { text: asString.replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\uFFFF]/g, ' ').slice(0, 200000) };
  }
}

/** Run OCR then return note (searchable PDF path); pair with extract for text. */
export async function ocrPdf(
  bytes: Buffer,
  filename: string,
): Promise<{ assetID: string; message: string }> {
  const clientId = process.env.ADOBE_PDF_CLIENT_ID!;
  const token = await getAdobeAccessToken();
  const assetID = await uploadPdf(token, clientId, bytes, filename);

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
  await pollJob(token, clientId, statusUrl);
  return {
    assetID,
    message: 'OCR completed — run Extract for structured text',
  };
}
