# Antigravity Batch Blog Editor

A powerful 3-Agent AI system for batch processing and polishing blog posts.

## 🚀 Features
- **Agent 1 (De-fluffer)**: Removes fluff and banned words (Gemini 3 Pro).
- **Agent 2 (Fact Checker)**: Verifies claims via Brave Search (Last 8 months) & Client Website.
- **Agent 3 (Guideline Checker)**: Enforces Brand Guidelines from your Desktop.
- **Dual Output**: View Clean HTML or a Change Log.

## 🛠 Setup

### 1. API Keys
Open `.env.local` and add your keys:
- `GOOGLE_API_KEY`: For Gemini 3 Pro.
- `BRAVE_SEARCH_API_KEY`: For Fact Checking.

### 2. Knowledge Base (Local)
The app reads files from the `knowledge_base` folder inside the project.
- Location: `/home/alejandra/Desktop/Fred V6/knowledge_base`
- **Banned Words**: Create a file named `banned.txt` inside. List 1 word/phrase per line.
- **Brand Guidelines**: Process looks for files containing the Brand Name (e.g., "Acme Corp Guidelines.pdf" or .txt).

### 3. Running the App
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## ⚠️ Important Note
This app must run LOCALLY to verify files on your Desktop. If deployed to Vercel, the "Local Knowledge Base" feature will need modification to support file uploads.
