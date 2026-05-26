# ChatWithDocs Architecture

This project is built as a highly modular monorepo using `pnpm`. It isolates the AI orchestration logic from the frontend UI and the backend API gateway.

## Monorepo Structure

- **`packages/ai` (@chatwithdocs/ai)**
  - This is the core engine of the RAG application.
  - **Orchestration:** Built purely on `Langchain.js`.
  - **Ingestion Pipeline:** Uses `pdf-parse` for text extraction, Langchain's `RecursiveCharacterTextSplitter` for chunking, and Google Generative AI for embeddings.
  - **Local Storage:** Chunks and embeddings are stored locally using an in-memory `HNSWLib` vector store, and a serialized JSON store for BM25 text search.
  - **Hybrid Search Loop:** Implements an ensemble strategy. It retrieves top chunks using cosine similarity from HNSWLib (dense) and keyword matches using `wink-bm25-text-search` (sparse), then deduplicates them.
  - **Generation:** Uses the `ChatGoogleGenerativeAI` model (Gemini) prompted strictly with the hybrid retrieved context.

- **`apps/api` (Express Backend)**
  - Acts as a lightweight API gateway exposing `/ingest` and `/query`.
  - Handles the raw multipart/form-data PDF file uploads using `multer`.
  - Passes the file paths and queries to the `@chatwithdocs/ai` package for processing.

- **`apps/web` (React + Vite Frontend)**
  - A modern Single Page Application providing a beautiful, premium chat interface.
  - Styled with TailwindCSS v4 and Lucide React icons.
  - Uses manual React State for chat tracking, mimicking the patterns of the Vercel AI SDK to gracefully handle streaming interactions and loading states.

- **`packages/eval` (Python RAGAS Evaluation)**
  - A standalone evaluation environment.
  - Uses the Python `ragas` library alongside `langchain` to rigorously test the RAG pipeline's output against a dataset, providing metrics like Context Precision, Context Recall, Faithfulness, and Answer Relevance.
