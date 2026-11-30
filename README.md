# CodeMesh

> **AI-Powered Collaborative Codebase Visualization Platform**

CodeMesh lets developers upload a software project (ZIP archive) and instantly explore its architecture as an interactive Abstract Syntax Tree (AST) graph — with bidirectional **Graph ↔ Monaco Editor** synchronization, **real-time multi-user collaboration** (Socket.io + Yjs CRDT + WebRTC Voice), and **RAG-powered AI code explanations** (ChromaDB + Groq).

---

## Key Features

- **AST-Based Architecture Graph**: Parses JavaScript, TypeScript, JSX/TSX, and Python codebases using **Tree-sitter** into files, classes, React components, methods, functions, and call/import edges, arranged with **Dagre** on **React Flow**.
- **Bidirectional Graph ↔ Code Sync**: Clicking any node in the graph opens the corresponding file in **Monaco Editor** and highlights the exact line range.
- **Real-Time Collaboration Rooms**: Shareable `/room/:roomId` sessions powered by **Socket.io** and **Yjs** CRDT for live presence, synchronized code editing, cursor/selection awareness, and **WebRTC VoiceDock** audio calling.
- **AI Code Comprehension (RAG)**: Indexes repository chunks into **ChromaDB** and answers node-level or codebase-wide questions using **Groq** LLMs.
- **Responsive Workspace & Themes**: Supports `Graph | Split | Code` layouts, independent AI dock, and Light/Dark themes.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19 (Vite), React Flow, Dagre, Monaco Editor, Tailwind CSS |
| **Backend** | Node.js, Express.js, Socket.io, Yjs (`y-websocket`) |
| **AST Parser** | Tree-sitter (`tree-sitter-javascript`, `tree-sitter-typescript`, `tree-sitter-python`) |
| **AI / RAG** | Groq SDK, ChromaDB, Google Generative AI |
| **Database & Auth** | MongoDB (Mongoose), JWT, bcryptjs |
| **Deployment** | Vercel (Frontend), Render / Railway (Backend) |

---

## Getting Started

### Prerequisites
- Node.js 20+
- MongoDB (local or MongoDB Atlas)
- *(Optional)* ChromaDB & Groq API key for AI RAG features

### 1. Clone & Install
```bash
git clone https://github.com/ishivam0980/CodeMesh.git
cd CodeMesh

# Install client dependencies
cd client && npm install

# Install server dependencies
cd ../server && npm install
```

### 2. Environment Variables
Create `server/.env`:
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
GROQ_API_KEY=your_groq_api_key
CHROMA_URL=http://localhost:8000
```

Create `client/.env`:
```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Run Locally
```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm run dev
```

---

## Deployment

- **Frontend (Vercel)**: Root Directory `client`, Build Command `npm run build`, Output Directory `dist`, with `VITE_API_URL` and `VITE_SOCKET_URL` set to your backend URL.
- **Backend (Render / Railway)**: Root Directory `server`, Build Command `npm install`, Start Command `npm start`, Health Check `/health`, with `CLIENT_URL` set to your Vercel URL.

---


