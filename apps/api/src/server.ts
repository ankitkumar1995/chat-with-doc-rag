import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ingestFile, ragQuery } from '@chatwithdocs/ai';
import dotenv from 'dotenv';
dotenv.config({ path: path.join(__dirname, '../../../.env') });

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Ensure upload dir exists
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// File upload config
const upload = multer({
  dest: UPLOADS_DIR,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (_, file, cb) => {
    const ok = ['.pdf', '.txt', '.md'].includes(
      path.extname(file.originalname).toLowerCase(),
    );
    cb(null, ok);
  },
});

// ── POST /ingest ───────────────────────────────────────────────
app.post('/ingest', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file or unsupported type' });
  }
  try {
    const result = await ingestFile(req.file.path);
    res.json({ success: true, filename: req.file.originalname, ...result });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /query ────────────────────────────────────────────────
app.post('/query', async (req, res) => {
  const { question } = req.body;
  if (!question?.trim()) {
    return res.status(400).json({ error: 'question is required' });
  }
  try {
    const result = await ragQuery(question);
    res.json(result);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /documents — mock for now ───────────────────────
app.get('/documents', async (_, res) => {
  // Mocking this since we aren't using Postgres right now
  res.json([{ filename: 'Local Docs', title: 'Ingested Documents', chunks: 'N/A' }]);
});

// ── Health ─────────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log(`\nFree RAG server → http://localhost:${PORT}`);
  console.log('Endpoints:');
  console.log('  POST /ingest  — upload a document');
  console.log('  POST /query   — ask a question');
  console.log('  GET  /documents — list ingested files\n');
});
