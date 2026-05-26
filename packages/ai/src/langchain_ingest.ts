import fs from 'fs';
import path from 'path';
import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { HNSWLib } from '@langchain/community/vectorstores/hnswlib';

// BM25 dependencies (no TS types usually, hence require)
const winkBm25 = require('wink-bm25-text-search');
const nlp = require('wink-nlp-utils');

const STORE_PATH = path.resolve(__dirname, '../store');
const HNSW_PATH = path.join(STORE_PATH, 'hnswlib');
const BM25_PATH = path.join(STORE_PATH, 'bm25_docs.json');

export async function ingestFile(filePath: string) {
  try {
    console.log(`Loading PDF from ${filePath}...`);
    const loader = new PDFLoader(filePath);
    const rawDocs = await loader.load();

    console.log('Splitting text...');
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });
    const docs = await textSplitter.splitDocuments(rawDocs);

    // Filter out extremely short chunks
    const validDocs = docs.filter(d => d.pageContent.trim().length > 10);
    console.log(`Generated ${validDocs.length} valid chunks.`);

    // 1. Vector Store (HNSWLib)
    console.log('Generating embeddings and saving to HNSWLib...');
    const embeddings = new GoogleGenerativeAIEmbeddings({
      apiKey: process.env.GEMINI_API_KEY || '',
      model: 'gemini-embedding-2', 
    });

    // Check if store exists to append or create new
    let vectorStore: HNSWLib;
    if (fs.existsSync(HNSW_PATH)) {
      console.log('Loading existing HNSWLib vector store...');
      vectorStore = await HNSWLib.load(HNSW_PATH, embeddings);
      await vectorStore.addDocuments(validDocs);
    } else {
      console.log('Creating new HNSWLib vector store...');
      if (!fs.existsSync(STORE_PATH)) fs.mkdirSync(STORE_PATH, { recursive: true });
      vectorStore = await HNSWLib.fromDocuments(validDocs, embeddings);
    }
    await vectorStore.save(HNSW_PATH);

    // 2. BM25 Store (save chunks to JSON)
    console.log('Saving chunks for BM25...');
    let existingChunks: any[] = [];
    if (fs.existsSync(BM25_PATH)) {
      existingChunks = JSON.parse(fs.readFileSync(BM25_PATH, 'utf-8'));
    }
    const newChunks = validDocs.map(d => ({
      pageContent: d.pageContent,
      metadata: d.metadata
    }));
    existingChunks.push(...newChunks);
    fs.writeFileSync(BM25_PATH, JSON.stringify(existingChunks, null, 2));

    console.log('Ingestion complete!');
    return { chunks: validDocs.length };
  } catch (err) {
    console.error('Ingestion failed:', err);
    throw err;
  }
}
