import fs from 'fs';
import path from 'path';
import { HNSWLib } from '@langchain/community/vectorstores/hnswlib';
import { GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { Document } from '@langchain/core/documents';

const winkBm25 = require('wink-bm25-text-search');
const nlp = require('wink-nlp-utils');

const STORE_PATH = path.resolve(__dirname, '../store');
const HNSW_PATH = path.join(STORE_PATH, 'hnswlib');
const BM25_PATH = path.join(STORE_PATH, 'bm25_docs.json');

// Initialize a simple BM25 engine
function initBM25(docs: any[]) {
  const engine = winkBm25();
  engine.defineConfig({ fldWeights: { content: 1 } });
  engine.definePrepTasks([
    nlp.string.lowerCase,
    nlp.string.tokenize0,
    nlp.tokens.removeWords,
    nlp.tokens.stem
  ]);

  docs.forEach((doc, idx) => {
    engine.addDoc({ content: doc.pageContent }, idx);
  });
  engine.consolidate();
  return engine;
}

export async function ragQuery(question: string) {
  try {
    if (!fs.existsSync(HNSW_PATH)) {
      throw new Error('Vector store not found. Please ingest a document first.');
    }

    const embeddings = new GoogleGenerativeAIEmbeddings({
      apiKey: process.env.GEMINI_API_KEY || '',
      model: 'gemini-embedding-2',
    });

    const vectorStore = await HNSWLib.load(HNSW_PATH, embeddings);

    // 1. Vector Search
    const vectorResults = await vectorStore.similaritySearch(question, 3);

    // 2. BM25 Search
    let bm25Results: Document[] = [];
    if (fs.existsSync(BM25_PATH)) {
      const storedDocs = JSON.parse(fs.readFileSync(BM25_PATH, 'utf-8'));
      const engine = initBM25(storedDocs);
      const results = engine.search(question, 3);
      bm25Results = results.map((r: any) => new Document({
        pageContent: storedDocs[r[0]].pageContent,
        metadata: storedDocs[r[0]].metadata
      }));
    }

    // Hybrid combination (simple deduplication based on content)
    const allResults = [...vectorResults, ...bm25Results];
    const uniqueMap = new Map();
    allResults.forEach(doc => {
      // Use snippet as simple hash to dedupe
      uniqueMap.set(doc.pageContent.slice(0, 100), doc);
    });
    
    // Top 4 combined results
    const combinedDocs = Array.from(uniqueMap.values()).slice(0, 4);
    const contextText = combinedDocs.map(d => d.pageContent).join('\n\n');

    // 3. Generation Loop
    const llm = new ChatGoogleGenerativeAI({
      apiKey: process.env.GEMINI_API_KEY || '',
      model: 'gemini-2.5-flash',
      temperature: 0,
    });

    const prompt = PromptTemplate.fromTemplate(`
      You are an AI assistant helping developers chat with their codebase and docs.
      Use the following retrieved context to answer the user's question. 
      If the context doesn't contain the answer, say "I don't know based on the provided documents".

      Context:
      {context}

      Question: {question}

      Answer:
    `);

    const chain = prompt.pipe(llm).pipe(new StringOutputParser());
    
    const responseText = await chain.invoke({
      context: contextText,
      question: question
    });

    return {
      answer: responseText,
      context: combinedDocs
    };
  } catch (err) {
    console.error('Query failed:', err);
    throw err;
  }
}
