# ChatWithDocs - RAG Hybrid Search App

A complete, locally runnable Retrieval-Augmented Generation (RAG) application that allows you to upload documents and "Chat with your codebase" or "Chat with docs".

## Architecture & Technologies Used

This project is built as a monorepo using `pnpm` with the following structure:

- **`packages/ai` (Langchain + Hybrid Search):**
  - Uses `Langchain.js` for orchestration.
  - Implements **Document Ingestion**: Extracts text from PDFs using `pdf-parse`, chunks using `RecursiveCharacterTextSplitter`, and embeds using `@langchain/google-genai`.
  - Implements **Hybrid Search**: Combines a local `HNSWLib` Vector Store (dense search) with a custom `wink-bm25-text-search` JSON store (sparse search) to maximize retrieval accuracy.
  - Implements **Generation**: Uses the `ChatGoogleGenerativeAI` (Gemini 1.5 Pro) LLM to answer questions strictly based on retrieved context.
- **`apps/api` (Express Backend):**
  - Serves as the API gateway.
  - Endpoints: `/ingest` (File upload via `multer`) and `/query`.
- **`apps/web` (React + Vite + Tailwind Frontend):**
  - Uses the Vercel AI SDK patterns (via manual React state for simplicity and robust error handling) to provide a chat interface.
  - Styled with modern Tailwind CSS v4 and `lucide-react` for a premium UI.
- **`packages/eval` (RAGAS Evaluation):**
  - Python scripts using `ragas` and `langchain` to evaluate the Faithfulness, Answer Relevancy, Context Precision, and Context Recall of the pipeline.

## Prerequisites

1. **Node.js** (v18+) and **pnpm**.
2. **Python** (3.9+) for RAGAS evaluation.
3. A **Google Gemini API Key**.

## How to Setup and Run

### 1. Environment Setup

Create a `.env` file in the root of the project (if it doesn't exist) and add your Gemini API Key:

```env
GEMINI_API_KEY=your_gemini_key_here
```

### 2. Install Dependencies

From the root directory, install all monorepo dependencies:

```bash
pnpm install
```

### 3. Start the Application

You can start both the Express backend and the React frontend concurrently:

```bash
pnpm dev
```

- The UI will be available at: `http://localhost:5173`
- The API will be running at: `http://localhost:3001`

### 4. Testing the Application (Manual QA)

1. Open `http://localhost:5173` in your browser.
2. Click **"Upload Document"** in the left sidebar and select a PDF or Text file.
3. Wait for the ingestion to complete. The backend will parse the PDF, split it, generate embeddings, and save it to the local vector and BM25 stores.
4. Type a question in the chat input and hit send. The AI will retrieve the most relevant chunks using Hybrid Search and generate an answer with cited sources.

## RAGAS Quality Evaluation

To evaluate the quality of the retrieval and generation using RAGAS:

1. Navigate to the evaluation package:
   ```bash
   cd packages/eval
   ```
2. Set up a Python virtual environment and install requirements:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Export your Gemini API key in your terminal:
   ```bash
   export GEMINI_API_KEY=your_gemini_key_here
   ```
4. Run the evaluation script:
   ```bash
   python evaluate.py
   ```
This will run the Ragas metrics (Faithfulness, relevancy, etc.) on a sample mock dataset and output the results to `eval_results.json`.
