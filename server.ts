import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import multer from 'multer';
import JSZip from 'jszip';
import { extractText } from 'unpdf';

interface StoredFile {
  id: string;
  name: string;
  size: number;
  chunks: { text: string; source: string }[];
}

interface ChatTurn {
  question: string;
  answer: string;
}

interface SessionState {
  files: StoredFile[];
  history: ChatTurn[];
}

const PORT = 3000;
const HOST = '0.0.0.0';
const FEEDBACK_CSV_PATH = path.resolve(process.cwd(), 'chatbot_feedback.csv');

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'could', 'did', 'do', 'does',
  'for', 'from', 'had', 'has', 'have', 'he', 'her', 'here', 'hers', 'him', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'me', 'more', 'most', 'my', 'no', 'not',
  'of', 'on', 'or', 'our', 'out', 'she', 'should', 'so', 'some', 'such', 'than', 'that',
  'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'to', 'too',
  'up', 'us', 'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'who', 'why',
  'will', 'with', 'would', 'you', 'your', 'about', 'tell', 'explain', 'describe',
]);

const sessions = new Map<string, SessionState>();

function getSession(sessionId: string): SessionState {
  let session = sessions.get(sessionId);
  if (!session) {
    session = { files: [], history: [] };
    sessions.set(sessionId, session);
  }
  return session;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

async function extractTextFromDocx(buffer: Buffer): Promise<string[]> {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    return [];
  }
  const xml = await docFile.async('string');
  const paragraphs: string[] = [];
  const pMatches = xml.match(/<w:p\b[\s\S]*?<\/w:p>/g) ?? [];
  for (const pXml of pMatches) {
    const texts: string[] = [];
    const tMatches = pXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g);
    for (const match of tMatches) {
      texts.push(decodeXmlEntities(match[1]));
    }
    const line = texts.join('').trim();
    if (line) {
      paragraphs.push(line);
    }
  }
  return paragraphs;
}

async function extractTextFromPptx(buffer: Buffer): Promise<string[]> {
  const zip = await JSZip.loadAsync(buffer);
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)\.xml/)?.[1] ?? '0', 10);
      const numB = parseInt(b.match(/slide(\d+)\.xml/)?.[1] ?? '0', 10);
      return numA - numB;
    });

  const texts: string[] = [];
  for (const slideName of slideNames) {
    const slideFile = zip.file(slideName);
    if (!slideFile) continue;
    const xml = await slideFile.async('string');
    const matches = xml.matchAll(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g);
    const slideParts: string[] = [];
    for (const match of matches) {
      const decoded = decodeXmlEntities(match[1]).trim();
      if (decoded) {
        slideParts.push(decoded);
      }
    }
    if (slideParts.length > 0) {
      texts.push(slideParts.join(' '));
    }
  }
  return texts;
}

async function extractTextFromPdf(buffer: Buffer): Promise<string[]> {
  const result = await extractText(new Uint8Array(buffer), { mergePages: false });
  return result.text.filter((t) => t.trim().length > 0);
}

function splitTextIntoChunks(
  texts: string[],
  source: string,
  chunkSize = 1000,
  chunkOverlap = 10
): { text: string; source: string }[] {
  const fullText = texts.join('\n').replace(/\r\n/g, '\n').trim();
  if (!fullText) {
    return [];
  }

  const chunks: { text: string; source: string }[] = [];
  let start = 0;
  const step = Math.max(1, chunkSize - chunkOverlap);

  while (start < fullText.length) {
    let end = Math.min(fullText.length, start + chunkSize);
    if (end < fullText.length) {
      const slice = fullText.slice(start, end);
      const lastNewline = slice.lastIndexOf('\n');
      const lastSpace = slice.lastIndexOf(' ');
      const splitOffset = Math.max(lastNewline, lastSpace);
      if (splitOffset > chunkSize * 0.5) {
        end = start + splitOffset;
      }
    }
    const chunkText = fullText.slice(start, end).trim();
    if (chunkText) {
      chunks.push({ text: chunkText, source });
    }
    if (end >= fullText.length) {
      break;
    }
    start = Math.max(start + 1, end - chunkOverlap);
    if (start >= end) {
      start = end;
    }
    if (chunks.length > 5000) {
      start += step;
    }
  }

  return chunks;
}

function preprocessInput(inputText: string): string {
  return inputText.toLowerCase().replace(/[^\w\s]/g, '');
}

function tokenize(text: string, removeStopWords = false): string[] {
  return preprocessInput(text)
    .split(/\s+/)
    .filter((token) => token.length > 1 && (!removeStopWords || !STOP_WORDS.has(token)));
}

function retrieveTopChunks(
  query: string,
  chunks: { text: string; source: string }[],
  k = 6
): { chunk: { text: string; source: string }; score: number }[] {
  const rawTokens = tokenize(query, true);
  const queryTokens = rawTokens.length > 0 ? rawTokens : tokenize(query, false);
  if (queryTokens.length === 0) {
    return chunks.slice(0, k).map((chunk) => ({ chunk, score: 0 }));
  }

  const docFreq = new Map<string, number>();
  const tokenizedChunks = chunks.map((chunk) => {
    const tokens = tokenize(chunk.text, false);
    const unique = new Set(tokens);
    for (const token of unique) {
      docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
    }
    return tokens;
  });

  const totalDocs = chunks.length;
  const avgLen =
    tokenizedChunks.reduce((acc, tokens) => acc + tokens.length, 0) / Math.max(1, totalDocs);
  const k1 = 1.5;
  const b = 0.75;

  const scored = chunks.map((chunk, idx) => {
    const tokens = tokenizedChunks[idx];
    const tf = new Map<string, number>();
    for (const t of tokens) {
      tf.set(t, (tf.get(t) ?? 0) + 1);
    }
    let score = 0;
    for (const qToken of queryTokens) {
      const freq = tf.get(qToken) ?? 0;
      if (freq > 0) {
        const df = docFreq.get(qToken) ?? 1;
        const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
        const denom = freq + k1 * (1 - b + b * (tokens.length / Math.max(1, avgLen)));
        score += idf * ((freq * (k1 + 1)) / Math.max(0.001, denom));
      }
    }
    return { chunk, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return scored.slice(0, k).map(({ chunk, score }) => ({ chunk, score }));
}

function splitIntoSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15);
}

function buildLocalExtractiveAnswer(
  question: string,
  retrieved: { chunk: { text: string; source: string }; score: number }[]
): string {
  const nonZero = retrieved.filter((item) => item.score > 0);
  const queryKeywords = tokenize(question, true);
  const fallbackKeywords = queryKeywords.length > 0 ? queryKeywords : tokenize(question, false);

  if (nonZero.length === 0) {
    const sources = Array.from(new Set(retrieved.map((r) => r.chunk.source))).join(', ');
    return (
      `I could not find relevant information answering "${question}" in the uploaded document(s)` +
      (sources ? ` (${sources})` : '') +
      '. Try rephrasing your question with key terms from the document.'
    );
  }

  const candidateSentences: { sentence: string; source: string; score: number; order: number }[] =
    [];
  let order = 0;

  for (const item of nonZero) {
    const sentences = splitIntoSentences(item.chunk.text);
    for (const sentence of sentences) {
      const sTokens = new Set(tokenize(sentence, true));
      let matches = 0;
      for (const kw of fallbackKeywords) {
        if (sTokens.has(kw)) {
          matches += 1;
        } else {
          for (const st of sTokens) {
            if (st.startsWith(kw) || kw.startsWith(st)) {
              matches += 0.6;
              break;
            }
          }
        }
      }
      const coverage = matches / Math.max(1, fallbackKeywords.length);
      const combinedScore = coverage * 3 + item.score * 0.25;
      candidateSentences.push({
        sentence,
        source: item.chunk.source,
        score: combinedScore,
        order: order++,
      });
    }
  }

  if (candidateSentences.length === 0) {
    const top = nonZero[0].chunk;
    return `${top.text.slice(0, 500).trim()}\n\nSource: ${top.source}`;
  }

  candidateSentences.sort((a, b) => b.score - a.score || a.order - b.order);
  const selected = candidateSentences.slice(0, 4).sort((a, b) => a.order - b.order);
  const uniqueSentences: string[] = [];
  const seen = new Set<string>();
  const usedSources = new Set<string>();

  for (const item of selected) {
    const normalized = item.sentence.toLowerCase();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      uniqueSentences.push(item.sentence);
      usedSources.add(item.source);
    }
  }

  const sourceList = Array.from(usedSources).join(', ');
  return `${uniqueSentences.join(' ')}\n\nSource: ${sourceList}`;
}

async function generateOptionalLocalLlmAnswer(
  question: string,
  chunks: { text: string; source: string }[],
  history: ChatTurn[]
): Promise<string | null> {
  const baseUrl = process.env.LLM_API_URL?.trim();
  if (!baseUrl) {
    return null;
  }

  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl.replace(/\/+$/, '')}/v1/chat/completions`;
  const model = process.env.LLM_MODEL?.trim() || 'mistral-7b-instruct';
  const apiKey = process.env.LLM_API_KEY?.trim();

  const contextBlock = chunks
    .map((c, index) => `[Excerpt ${index + 1} - ${c.source}]\n${c.text}`)
    .join('\n\n---\n\n');

  const messages = [
    {
      role: 'system',
      content:
        'You are a helpful Multi-Document AI Assistant. Answer questions strictly based on the provided document excerpts.',
    },
    ...history.slice(-4).flatMap((turn) => [
      { role: 'user', content: turn.question },
      { role: 'assistant', content: turn.answer },
    ]),
    {
      role: 'user',
      content: `Document Context:\n${contextBlock}\n\nQuestion: ${question}`,
    },
  ];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    throw new Error(`Local LLM endpoint returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = payload.choices?.[0]?.message?.content?.trim();
  return content || null;
}

function escapeCsvField(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 200 * 1024 * 1024,
      files: 20,
    },
  });

  app.get('/api/documents', (req, res) => {
    const sessionId = String(req.query.sessionId ?? 'default');
    const session = getSession(sessionId);
    res.json({
      files: session.files.map((f) => ({
        id: f.id,
        name: f.name,
        size: f.size,
        chunkCount: f.chunks.length,
      })),
    });
  });

  app.post('/api/documents/upload', upload.array('files'), async (req, res) => {
    try {
      const sessionId = String(req.body?.sessionId ?? 'default');
      const session = getSession(sessionId);
      const uploadedFiles = (req.files as Express.Multer.File[]) ?? [];

      if (uploadedFiles.length === 0) {
        return res.status(400).json({ error: 'No files uploaded.' });
      }

      const addedFiles: { id: string; name: string; size: number; chunkCount: number }[] = [];

      for (const file of uploadedFiles) {
        const ext = path.extname(file.originalname).toLowerCase();
        let extractedLines: string[] = [];

        if (ext === '.pdf') {
          extractedLines = await extractTextFromPdf(file.buffer);
        } else if (ext === '.docx') {
          extractedLines = await extractTextFromDocx(file.buffer);
        } else if (ext === '.pptx') {
          extractedLines = await extractTextFromPptx(file.buffer);
        } else {
          return res.status(400).json({
            error: `Unsupported file type "${ext}". Please upload PDF, DOCX, or PPTX files.`,
          });
        }

        const chunks = splitTextIntoChunks(extractedLines, file.originalname, 1000, 10);
        const stored: StoredFile = {
          id: crypto.randomUUID(),
          name: file.originalname,
          size: file.size,
          chunks,
        };
        session.files.push(stored);
        addedFiles.push({
          id: stored.id,
          name: stored.name,
          size: stored.size,
          chunkCount: stored.chunks.length,
        });
      }

      return res.json({
        files: session.files.map((f) => ({
          id: f.id,
          name: f.name,
          size: f.size,
          chunkCount: f.chunks.length,
        })),
        added: addedFiles,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to process uploaded files.';
      return res.status(500).json({ error: message });
    }
  });

  app.delete('/api/documents/:fileId', (req, res) => {
    const sessionId = String(req.query.sessionId ?? 'default');
    const session = getSession(sessionId);
    const { fileId } = req.params;
    session.files = session.files.filter((f) => f.id !== fileId);
    res.json({
      files: session.files.map((f) => ({
        id: f.id,
        name: f.name,
        size: f.size,
        chunkCount: f.chunks.length,
      })),
    });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const sessionId = String(req.body?.sessionId ?? 'default');
      const rawQuestion = String(req.body?.question ?? '').trim();

      if (!rawQuestion) {
        return res.status(400).json({ error: 'Question is required.' });
      }

      const session = getSession(sessionId);
      const allChunks = session.files.flatMap((f) => f.chunks);

      if (allChunks.length === 0) {
        return res.status(400).json({
          error: 'No readable document content found. Please upload a PDF, DOCX, or PPTX file first.',
        });
      }

      const retrieved = retrieveTopChunks(rawQuestion, allChunks, 6);
      const topChunks = retrieved.map((item) => item.chunk);

      const llmAnswer = await generateOptionalLocalLlmAnswer(
        rawQuestion,
        topChunks,
        session.history
      );
      const answer = llmAnswer ?? buildLocalExtractiveAnswer(rawQuestion, retrieved);

      session.history.push({ question: rawQuestion, answer });
      return res.json({ answer });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate response.';
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/feedback', async (req, res) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const email = String(req.body?.email ?? '').trim();
      const rating = Number(req.body?.rating ?? 0);
      const easeOfUse = Number(req.body?.easeOfUse ?? 0);
      const featuresLiked = String(req.body?.featuresLiked ?? '').trim();
      const preferredFeatures = String(req.body?.preferredFeatures ?? '').trim();
      const recommendation = String(req.body?.recommendation ?? 'Yes');
      const returnUsage = String(req.body?.returnUsage ?? 'Yes');

      const row = [
        escapeCsvField(name),
        escapeCsvField(email),
        escapeCsvField(rating),
        escapeCsvField(easeOfUse),
        escapeCsvField(featuresLiked),
        escapeCsvField(preferredFeatures),
        escapeCsvField(recommendation),
        escapeCsvField(returnUsage),
      ].join(',');

      const fileExists = fs.existsSync(FEEDBACK_CSV_PATH);
      if (!fileExists) {
        const header =
          'Name,Email,Rating,Ease of Use,Features Liked,Preferred Features,Recommendation,Return Usage\n';
        await fs.promises.writeFile(FEEDBACK_CSV_PATH, header + row + '\n', 'utf-8');
      } else {
        await fs.promises.appendFile(FEEDBACK_CSV_PATH, row + '\n', 'utf-8');
      }

      let statusType: 'success' | 'warning' | 'info' = 'info';
      let feedbackMessage = 'Thank you for your feedback!';
      if (rating >= 8) {
        statusType = 'success';
        feedbackMessage = `Thank you, ${name}! We're glad you had a great experience! 😊`;
      } else if (rating <= 4) {
        statusType = 'warning';
        feedbackMessage = `Sorry to hear that, ${name}. We’ll work on improving the chatbot. 😔`;
      }

      return res.json({
        success: true,
        statusType,
        feedbackMessage,
        savedMessage: 'Your feedback has been successfully saved!',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save feedback.';
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
