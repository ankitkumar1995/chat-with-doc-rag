# Testing the RAG Application

This document provides a step-by-step guide to testing the RAG "ChatWithDocs" application.

## 1. Prerequisites

Before testing, ensure you have set up your API keys.
Create a `.env` file in the root directory (if you haven't already):

```env
GEMINI_API_KEY=your_actual_gemini_api_key
```

Make sure all dependencies are installed from the root directory:
```bash
pnpm install
```

## 2. Start the Development Servers

From the root directory of the project, run the concurrent dev script:

```bash
pnpm dev
```

This command will start:
- **The API Backend** on `http://localhost:3001`
- **The Web Frontend** on `http://localhost:5173`

## 3. End-to-End Test (UI)

1. Open a browser and navigate to `http://localhost:5173`.
2. **Ingest a Document:**
   - In the left sidebar, click the **"Upload Document"** button.
   - Select a `.pdf`, `.txt`, or `.md` file from your computer.
   - The button will show a loading spinner. The backend is currently parsing the document, splitting it into chunks, generating embeddings with Gemini, and saving it to the local vector and BM25 databases.
   - Once complete, you should see a success message in the sidebar.
3. **Ask a Question:**
   - In the main chat area, type a question specifically related to the document you just uploaded.
   - Press **Enter** or click the send icon.
   - The AI should respond using *only* the context from your uploaded document. It will also indicate how many source chunks were retrieved below its answer.

## 4. API Endpoint Testing (Optional)

If you prefer to test the backend directly without the UI:

**Test Document Ingestion (via cURL):**
```bash
curl -X POST -F "file=@/path/to/your/document.pdf" http://localhost:3001/ingest
```
*Expected Response:* `{"success":true,"filename":"document.pdf","chunks":42}`

**Test RAG Query (via cURL):**
```bash
curl -X POST -H "Content-Type: application/json" -d '{"question":"What is this document about?"}' http://localhost:3001/query
```
*Expected Response:* A JSON object containing the `answer` and the `context` chunks retrieved.

## 5. RAGAS Quality Evaluation Testing

To test the *quality* of the RAG pipeline using RAGAS (a Python framework):

1. Open a new terminal and navigate to the evaluation folder:
   ```bash
   cd packages/eval
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate
   ```
3. Install the requirements:
   ```bash
   pip install -r requirements.txt
   ```
4. Set your API key for Python:
   ```bash
   export GEMINI_API_KEY=your_actual_gemini_api_key
   ```
5. Run the evaluation script:
   ```bash
   python evaluate.py
   ```
   This will test a mock dataset of generated answers against ground truth using RAGAS metrics (Faithfulness, Answer Relevance) and generate an `eval_results.json` file.
