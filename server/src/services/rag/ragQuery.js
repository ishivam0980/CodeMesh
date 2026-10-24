import Groq from "groq-sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  embedSingleText,
  embedCodebaseFiles,
  embedSingleFileChunks,
} from "./embedder.js";
import {
  collectionExists,
  createCollection,
  addChunks,
  queryCollection,
  deleteChunksForFile,
} from "./vectorStore.js";

/**
 * Executes chat completion across available LLM providers (Groq ultra-fast LPU first, Gemini fallback)
 */
const generateResponse = async (systemPrompt, userPrompt) => {
  const groqApiKey = process.env.GROQ_API_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY;

  // 1. Try Groq (Ultra-fast, LPU-accelerated)
  if (groqApiKey && groqApiKey.trim()) {
    try {
      const groq = new Groq({ apiKey: groqApiKey.trim() });
      const candidateModels = ["qwen/qwen3.8-27b", "openai/gpt-oss-120b", "openai/gpt-oss-20b"];
      
      for (const model of candidateModels) {
        try {
          const res = await groq.chat.completions.create({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: 0.3,
          });
          const text = res.choices[0]?.message?.content;
          if (text) return text;
        } catch (mErr) {
          console.warn(`[Groq] Model ${model} failed (${mErr.message}), trying next model...`);
        }
      }
    } catch (groqErr) {
      console.warn("[Groq] Execution failed, falling back to Gemini:", groqErr.message);
    }
  }

  // 2. Fallback to Gemini if Groq is unavailable or failed
  if (geminiApiKey && geminiApiKey.trim()) {
    const genAI = new GoogleGenerativeAI(geminiApiKey.trim());
    const candidateModels = [
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-flash-latest",
      "gemini-3.8-flash",
      "gemini-3.7-flash",
    ];

    for (const mName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({ model: mName });
        const combinedPrompt = `${systemPrompt}\n\nUser Request:\n${userPrompt}`;
        const result = await model.generateContent(combinedPrompt);
        return result.response.text();
      } catch (err) {
        console.warn(`[Gemini] Model ${mName} failed (${err.message}), trying next...`);
      }
    }
  }

  throw new Error("No AI API keys configured or all providers (Groq/Gemini) failed.");
};

/**
 * Helper to ensure a session is embedded in ChromaDB
 */
export const ensureSessionEmbedded = async (sessionId, files = []) => {
  const exists = await collectionExists(sessionId);
  if (exists) return true;

  if (!files || files.length === 0) return false;

  try {
    const chunks = await embedCodebaseFiles(files, sessionId);
    await createCollection(sessionId);
    await addChunks(sessionId, chunks);
    return true;
  } catch (err) {
    console.warn(`[RAG] ensureSessionEmbedded warning: ${err.message}`);
    return false;
  }
};

/**
 * Fallback keyword-based snippet retriever when ChromaDB is not yet connected
 */
const findFallbackSnippets = (files = [], queryText = "", limit = 5) => {
  const words = queryText.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
  const scored = [];

  for (const f of files) {
    if (!f.content) continue;
    const lowerContent = f.content.toLowerCase();
    let score = 0;
    for (const w of words) {
      if (lowerContent.includes(w)) score++;
    }
    if (score > 0) {
      scored.push({
        file: f.path,
        text: `// From ${f.path}:\n${f.content.slice(0, 800)}`,
        score,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => ({
    text: s.text,
    metadata: { filePath: s.file },
  }));
};

/**
 * Generates an AI-powered explanation of a specific AST node
 * @param {string} sessionId
 * @param {object} node - { id, type, label, filePath, lineStart, lineEnd }
 * @param {Array} files
 * @returns {Promise<string>}
 */
export const explainNode = async (sessionId, node, files = []) => {
  if (!node) {
    return "No node was provided for explanation.";
  }

  // Normalize node properties whether passed as flat node or React Flow node (with .data)
  const nodeData = node.data || {};
  let label = node.label || nodeData.label || "";
  let type = node.type || nodeData.type || "node";
  let filePath = node.filePath || nodeData.filePath || "";
  let lineStart = node.lineStart !== undefined ? node.lineStart : nodeData.lineStart;
  let lineEnd = node.lineEnd !== undefined ? node.lineEnd : nodeData.lineEnd;

  // If label is still missing, extract it smartly from id (e.g. func:src/services/cart.js:addItem:10)
  if (!label && node.id) {
    const parts = node.id.split(":");
    if (parts.length >= 3) {
      label = parts[2];
      if (!filePath) filePath = parts[1];
    } else if (parts.length === 2) {
      label = parts[1];
      if (!filePath) filePath = parts[1];
    } else {
      label = node.id;
    }
  }

  // 1. Locate file and extract node code
  let nodeCode = "";
  const matchedFile = files.find(
    (f) =>
      f.path === filePath ||
      f.path.endsWith(filePath) ||
      filePath.endsWith(f.path)
  );

  if (matchedFile && matchedFile.content) {
    const lines = matchedFile.content.split("\n");
    const start = Math.max(0, (lineStart || 1) - 1);
    const end = Math.min(lines.length, lineEnd || lines.length);
    nodeCode = lines.slice(start, end).join("\n");
  }

  // 2. Embed query and retrieve relevant chunks
  const query = `Explain the ${type} named ${label} in file ${filePath}`;
  let retrievedChunks = [];

  try {
    const queryEmbedding = await embedSingleText(query);
    retrievedChunks = await queryCollection(sessionId, queryEmbedding, 5);
  } catch (err) {
    console.warn("[RAG] Chroma query failed, using fallback snippets:", err.message);
  }

  if (retrievedChunks.length === 0) {
    retrievedChunks = findFallbackSnippets(files, `${label} ${filePath}`, 4);
  }

  const contextText = retrievedChunks
    .map((c) => `// From ${c.metadata?.filePath || "codebase"}:\n${c.text}`)
    .join("\n\n");

  // 3. Check if any AI API key is configured
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!groqKey && !geminiKey) {
    return (
      `### ${label} (${type})\n\n` +
      `**File:** \`${filePath}\` (Lines ${lineStart || 1} - ${lineEnd || "end"})\n\n` +
      (nodeCode ? `\`\`\`javascript\n${nodeCode}\n\`\`\`\n\n` : "") +
      `> ℹ️ **AI API Key Required**\n>\n` +
      `> Set \`GROQ_API_KEY=gsk_...\` or \`GEMINI_API_KEY=...\` in \`server/.env\` to enable live code explanations.`
    );
  }

  // 4. Construct natural, flowing developer prompt
  const systemPrompt = `You are a concise software engineer explaining code to another developer.
Rules:
- Write 2-3 SHORT paragraphs in plain English. No rigid section headers.
- Do NOT wrap every function or variable name in backticks. Only use backticks for actual code snippets or file paths that need to be distinguished from prose. Write function and class names as plain text in the flow of the sentence.
- Only use a fenced code block (\`\`\`) for multi-line code examples, never for single words.
- Be direct, conversational, and to the point. No filler, no preamble.`;

  const userPrompt = `The developer is looking at the ${type} called ${label} in ${filePath || "the codebase"} (lines ${lineStart || 1}-${lineEnd || "end"}).

Here is the code:
\`\`\`
${nodeCode || "// Code snippet not available"}
\`\`\`

Related codebase context:
${contextText || "// No extra context"}

Explain what this does and how it connects to the rest of the app.`;

  try {
    return await generateResponse(systemPrompt, userPrompt);
  } catch (err) {
    console.error("❌ AI explanation failed:", err.message);
    return (
      `### ${label} (${type})\n\n` +
      `**File:** \`${filePath}\`\n\n` +
      (nodeCode ? `\`\`\`javascript\n${nodeCode}\n\`\`\`\n\n` : "") +
      `*Could not generate AI explanation (${err.message}). Check GROQ_API_KEY or GEMINI_API_KEY in server/.env.*`
    );
  }
};

/**
 * Answers arbitrary developer questions about the codebase
 * @param {string} sessionId
 * @param {string} question
 * @param {Array} files
 * @returns {Promise<string>}
 */
export const askQuestion = async (sessionId, question, files = []) => {
  if (!question || !question.trim()) {
    return "Please enter a question to ask about this codebase.";
  }

  // 1. Retrieve relevant context
  let retrievedChunks = [];
  try {
    const queryEmbedding = await embedSingleText(question);
    retrievedChunks = await queryCollection(sessionId, queryEmbedding, 5);
  } catch (err) {
    console.warn("[RAG] Chroma query failed in askQuestion:", err.message);
  }

  if (retrievedChunks.length === 0) {
    retrievedChunks = findFallbackSnippets(files, question, 5);
  }

  const contextText = retrievedChunks
    .map((c) => `// From ${c.metadata?.filePath || "codebase"}:\n${c.text}`)
    .join("\n\n");

  // 2. Check API keys
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!groqKey && !geminiKey) {
    return (
      `> ℹ️ **AI API Key Required**\n\n` +
      `To ask AI questions about your codebase, please add \`GROQ_API_KEY\` or \`GEMINI_API_KEY\` to \`server/.env\`:\n\n` +
      `\`\`\`env\nGROQ_API_KEY=gsk_...\n\`\`\``
    );
  }

  // 3. Build prompt and query LLM
  const systemPrompt = `You are a helpful software engineering assistant.
Rules:
- Answer clearly and concisely in plain English using markdown.
- Do NOT wrap every name in backticks. Only use backticks for file paths or actual code snippets.
- Use fenced code blocks only for multi-line code, not single words.
- Be direct and conversational. No filler.`;

  const userPrompt = `Context from codebase:
${contextText || "// No matching code chunks retrieved"}

Developer's Question:
${question}`;

  try {
    return await generateResponse(systemPrompt, userPrompt);
  } catch (err) {
    console.error("❌ AI askQuestion error:", err.message);
    return `*Failed to query AI: ${err.message}*`;
  }
};

/**
 * Selectively updates ChromaDB vectors for a single modified file:
 * 1. Invalidates and deletes old chunks for filePath
 * 2. Splits new content into overlapping chunks and generates embeddings
 * 3. Adds newly embedded chunks into ChromaDB
 * @param {string} sessionId
 * @param {{ path: string, content: string }} file
 * @returns {Promise<{ success: boolean, count: number }>}
 */
export const syncFileRagVectors = async (sessionId, file) => {
  if (!sessionId || !file || !file.path) {
    return { success: false, count: 0 };
  }

  try {
    // 1. Invalidate / delete stale vector chunks for this file
    await deleteChunksForFile(sessionId, file.path);

    // 2. Chunk and embed new content
    const newChunks = await embedSingleFileChunks(file, sessionId);

    // 3. Insert newly embedded chunks into ChromaDB collection
    if (newChunks && newChunks.length > 0) {
      await addChunks(sessionId, newChunks);
    }

    console.log(
      `✅ [RAG] Dynamically updated ${newChunks.length} chunks for "${file.path}" in session "${sessionId}"`
    );
    return { success: true, count: newChunks.length };
  } catch (err) {
    console.warn(`[WARN] syncFileRagVectors failed for ${file.path}:`, err.message);
    return { success: false, error: err.message, count: 0 };
  }
};

export default {
  embedSingleText,
  ensureSessionEmbedded,
  explainNode,
  askQuestion,
  syncFileRagVectors,
};
