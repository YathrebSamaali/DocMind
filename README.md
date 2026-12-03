# Multi-Document AI Chatbot

An AI-powered **Retrieval-Augmented Generation (RAG)** chatbot built to answer questions across multiple **PDF**, **DOCX**, and **PPTX** documents through an interactive conversational workspace.

![Multi-Document AI Chatbot Workspace Preview](src/assets/images/chat_app_preview_1796251775809.jpg)

---

## Project Overview

This project enables users to upload multiple documents simultaneously and query their combined contents using natural language. It integrates multi-format document parsing, vector embeddings, fast similarity search, and local large language model inference to deliver grounded, context-aware answers without sending sensitive documents to external cloud APIs.

---

## Architecture & RAG Pipeline

![Multi-Document AI Chatbot RAG System Architecture](src/assets/images/rag_python_architecture_1796252474198.jpg)

1. **Interface Layer (Streamlit):** Provides a multi-page web workspace featuring a sidebar document uploader, conversational chat view, transcript download, FAQ center, and user feedback form.
2. **Document Extraction & Chunking:** Extracts raw text from PDF, Word, and PowerPoint files and splits content into overlapping chunks for fine-grained indexing.
3. **Vectorization & Indexing (HuggingFace + FAISS):** Converts document chunks into dense semantic embeddings (`distilbert-base-nli-mean-tokens`) and stores them in a FAISS vector index for low-latency similarity search.
4. **Conversational Retrieval (LangChain + LlamaCpp):** Combines query preprocessing, conversation buffer memory, and top-k FAISS retrieval to pass relevant context to a local `LlamaCpp` Mistral-7B model for grounded answer generation.
5. **Transcript & Feedback Storage:** Allows users to export chat transcripts and records ratings and feedback entries to `chatbot_feedback.csv`.

---

## Technologies & Tools

- **Python 3.9+** – Core programming language
- **Streamlit** – Interactive multi-page web interface (`App.py`, `FAQ.py`, `Feedback.py`)
- **LangChain** – Conversation management, text splitting, and retrieval chain orchestration
- **FAISS** – Fast vector similarity search across multi-document collections
- **RAG (Retrieval-Augmented Generation)** – Grounded, context-aware question answering
- **PyPDFLoader, python-docx, python-pptx** – Multi-format text extraction from PDF, DOCX, and PPTX files
- **HuggingFaceEmbeddings** – Sentence embedding generation (`distilbert-base-nli-mean-tokens`)
- **LlamaCpp** – Local LLM inference (`mistral-7b-instruct-v0.1.Q4_K_M.gguf`)

---

## Key Features

- **Multi-Document Support:** Upload and query multiple `.pdf`, `.docx`, and `.pptx` files together in one session.
- **Contextual Vector Search:** Retrieves the most relevant passages across all uploaded documents via FAISS.
- **Conversation Memory:** Maintains multi-turn context throughout the active session.
- **Transcript Export:** Download the full conversation history as `conversation.txt`.
- **FAQ & Feedback Collection:** Built-in interactive FAQ accordion and feedback submission form saved to CSV.

---

## Installation & Usage (Python / Streamlit)

### 1. Clone the Repository

```bash
git clone https://github.com/YathrebSamaali/multi-document-chatbot.git
cd multi-document-chatbot
```

### 2. Create a Virtual Environment

```bash
python -m venv venv
# macOS / Linux
source venv/bin/activate
# Windows
.\venv\Scripts\activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Download the Local Model

Download `mistral-7b-instruct-v0.1.Q4_K_M.gguf` from Hugging Face and configure `model_path` in `App.py`.

### 5. Run the Application

```bash
streamlit run App.py
```

Open `http://localhost:8501` in your browser, upload one or more PDF, DOCX, or PPTX documents in the sidebar, and start asking questions.
