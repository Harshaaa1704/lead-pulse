import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : '*',
  })
);
app.use(express.json());

const VALID_STAGES = ['New Lead', 'Email Sent', 'Replied', 'Meeting Booked'];

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY
    ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
    : null;

function normalizeUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    return parsed.toString();
  } catch {
    return null;
  }
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 8000);
}

function fromDbRow(row) {
  return {
    id: row.id,
    url: row.url,
    stage: row.stage ?? row.status ?? 'New Lead',
    companyName: row.company_name ?? row.companyName ?? '',
    industry: row.industry ?? '',
    summary: row.summary ?? '',
    fitScore: row.fit_score ?? row.fitScore ?? 5,
    subjectLine: row.subject_line ?? row.subjectLine ?? '',
    coldEmail: row.cold_email ?? row.coldEmail ?? '',
    createdAt: row.created_at ?? row.createdAt ?? null,
  };
}

let stageColumn = 'stage';

function mapStageKey(row, col) {
  if (!row || col === 'stage' || row.stage === undefined) return row;
  const { stage, ...rest } = row;
  return { ...rest, [col]: stage };
}

async function fetchWebsiteText(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept:
          'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    const cleanText = stripHtml(html);
    if (!cleanText) {
      throw new Error('Empty page content');
    }

    return { text: cleanText, finalUrl: response.url || url };
  } catch (err) {
    const hostname = new URL(url).hostname.replace(/^www\./, '');
    return {
      text: `Direct HTML scraping was blocked or timed out (${err.message}). Analyze based on the company domain "${hostname}" and URL "${url}".`,
      finalUrl: url,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-3.5-flash-lite'];

function isTransientGeminiError(err) {
  const msg = String(err?.message || err || '');
  return (
    err?.status === 503 ||
    err?.status === 429 ||
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

function isModelNotFoundError(err) {
  const msg = String(err?.message || err || '');
  return err?.status === 404 || msg.includes('404') || msg.includes('NOT_FOUND');
}

async function generateWithRetryAndFallback(contents, config) {
  let lastError;
  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({ model, contents, config });
      } catch (err) {
        lastError = err;
        if (isModelNotFoundError(err)) {
          break;
        }
        if (!isTransientGeminiError(err)) {
          throw err;
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1200));
        }
      }
    }
  }
  throw lastError;
}

async function enrichCompanyWithGemini(url, pitch) {
  const { text, finalUrl } = await fetchWebsiteText(url);

  const prompt = `You are an expert B2B SDR and sales researcher.
Analyze the target company website text below and the sender's product/service pitch.
Return a strict JSON object with:
- companyName: string (clean company name)
- industry: string (short 1-3 word industry label, e.g. "FinTech", "Developer Tools", "SaaS")
- summary: string (concise 1-sentence summary of what the company does)
- fitScore: integer from 1 to 10 indicating how well the sender's pitch fits this company
- subjectLine: string (compelling, personalized cold email subject line)
- coldEmail: string (personalized, concise cold email body with greeting and sign-off)

Sender's Pitch:
${pitch}

Target URL: ${finalUrl}
Website Content:
${text}`;

  const response = await generateWithRetryAndFallback(prompt, {
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        companyName: { type: Type.STRING },
        industry: { type: Type.STRING },
        summary: { type: Type.STRING },
        fitScore: { type: Type.INTEGER },
        subjectLine: { type: Type.STRING },
        coldEmail: { type: Type.STRING },
      },
      required: [
        'companyName',
        'industry',
        'summary',
        'fitScore',
        'subjectLine',
        'coldEmail',
      ],
    },
  });

  const parsed = JSON.parse(response.text);
  return {
    company_name: parsed.companyName,
    industry: parsed.industry,
    summary: parsed.summary,
    fit_score: Math.max(1, Math.min(10, Number(parsed.fitScore) || 5)),
    subject_line: parsed.subjectLine,
    cold_email: parsed.coldEmail,
    url: finalUrl,
    stage: 'New Lead',
  };
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(ai),
    supabaseConfigured: Boolean(supabase),
  });
});

app.get('/api/leads', async (_req, res) => {
  if (!supabase) {
    return res.status(500).json({
      error:
        'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY in backend/.env.',
    });
  }

  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Supabase GET /api/leads error:', error);
    return res.status(500).json({ error: error.message });
  }

  res.json({ leads: (data || []).map(fromDbRow) });
});

app.post('/api/enrich', async (req, res) => {
  if (!supabase) {
    return res.status(500).json({
      error:
        'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY in backend/.env.',
    });
  }
  if (!ai) {
    return res.status(500).json({
      error: 'Gemini API is not configured. Set GEMINI_API_KEY in backend/.env.',
    });
  }

  const { pitch, urls } = req.body || {};

  if (!pitch || typeof pitch !== 'string' || !pitch.trim()) {
    return res.status(400).json({ error: 'Product/service pitch is required.' });
  }

  if (!Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: 'Provide between 1 and 10 URLs.' });
  }

  const normalizedUrls = urls.map(normalizeUrl).filter(Boolean).slice(0, 10);
  if (normalizedUrls.length === 0) {
    return res.status(400).json({ error: 'No valid URLs provided.' });
  }

  try {
    const settled = await Promise.allSettled(
      normalizedUrls.map((url) => enrichCompanyWithGemini(url, pitch.trim()))
    );

    const rowsToInsert = [];
    const warnings = [];
    settled.forEach((result, idx) => {
      if (result.status === 'fulfilled') {
        rowsToInsert.push(result.value);
      } else {
        warnings.push(`${normalizedUrls[idx]}: ${result.reason?.message || 'Failed'}`);
      }
    });

    if (rowsToInsert.length === 0) {
      return res.status(502).json({
        error: warnings[0] || 'Failed to enrich any of the submitted URLs.',
      });
    }

    let { data, error } = await supabase
      .from('leads')
      .insert(rowsToInsert.map((r) => mapStageKey(r, stageColumn)))
      .select();

    if (
      error &&
      stageColumn === 'stage' &&
      error.message?.includes("'stage' column")
    ) {
      stageColumn = 'status';
      ({ data, error } = await supabase
        .from('leads')
        .insert(rowsToInsert.map((r) => mapStageKey(r, stageColumn)))
        .select());
    }

    if (error) {
      console.error('Supabase INSERT /api/enrich error:', error);
      return res.status(500).json({ error: error.message });
    }

    res.status(201).json({
      leads: (data || []).map(fromDbRow),
      warnings,
    });
  } catch (err) {
    console.error('Enrich endpoint error:', err);
    res.status(500).json({
      error: err.message || 'Failed to enrich and save leads.',
    });
  }
});

app.patch('/api/leads/:id', async (req, res) => {
  if (!supabase) {
    return res.status(500).json({
      error:
        'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY in backend/.env.',
    });
  }

  const { id } = req.params;
  const { stage, subjectLine, coldEmail } = req.body || {};
  const updates = {};

  if (stage !== undefined) {
    if (!VALID_STAGES.includes(stage)) {
      return res.status(400).json({ error: 'Invalid CRM stage.' });
    }
    updates.stage = stage;
  }
  if (subjectLine !== undefined) {
    updates.subject_line = subjectLine;
  }
  if (coldEmail !== undefined) {
    updates.cold_email = coldEmail;
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No fields provided to update.' });
  }

  let { data, error } = await supabase
    .from('leads')
    .update(mapStageKey(updates, stageColumn))
    .eq('id', id)
    .select()
    .single();

  if (
    error &&
    stageColumn === 'stage' &&
    error.message?.includes("'stage' column")
  ) {
    stageColumn = 'status';
    ({ data, error } = await supabase
      .from('leads')
      .update(mapStageKey(updates, stageColumn))
      .eq('id', id)
      .select()
      .single());
  }

  if (error) {
    console.error('Supabase PATCH /api/leads/:id error:', error);
    const status = error.code === 'PGRST116' ? 404 : 500;
    return res.status(status).json({ error: error.message });
  }

  res.json({ lead: fromDbRow(data) });
});

app.delete('/api/leads/:id', async (req, res) => {
  if (!supabase) {
    return res.status(500).json({
      error:
        'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY in backend/.env.',
    });
  }

  const { id } = req.params;
  const { error } = await supabase.from('leads').delete().eq('id', id);

  if (error) {
    console.error('Supabase DELETE /api/leads/:id error:', error);
    return res.status(500).json({ error: error.message });
  }

  res.json({ deletedId: id });
});

app.listen(PORT, () => {
  console.log(`LeadPulse backend running on http://localhost:${PORT}`);
});
