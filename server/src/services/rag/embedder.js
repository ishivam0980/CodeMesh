import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * Returns a configured Google Generative AI text-embedding-004 model instance
 */
const getEmbeddingModel = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const genAI = new GoogleGenerativeAI(apiKey);
  // gemini-embedding-001 is supported by this API key
  return genAI.getGenerativeModel({ model: "gemini-embedding-001" });
};

/**
 * Deterministic pseudo-embedding fallback vector (3072 dimensions) when Gemini key is absent
 * Ensures ChromaDB and vector queries continue functioning gracefully without throwing errors
 */
const generateFallbackEmbedding = (text = "") => {
  const dim = 3072;
  const vec = new Array(dim).fill(0);
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }
  for (let j = 0; j < dim; j++) {
    vec[j] = Math.sin(hash + j) * 0.1;
  }
  return vec;
};

/**
 * Embeds a single text string using text-embedding-004
 * @param {string} text
 * @returns {Promise<number[]>}
 */
export const embedSingleText = async (text) => {
  const model = getEmbeddingModel();
  if (!model) {
    return generateFallbackEmbedding(text);
  }

  try {
    const result = await model.embedContent(text);
    return result.embedding.values;
  } catch (err) {
    console.warn("⚠️ Gemini embedContent failed, using fallback vector:", err.message);
    return generateFallbackEmbedding(text);
  }
};

/**
 * Chunks files into segments (max 60 lines, 10 lines overlap) and generates vector embeddings
 * @param {Array<{ path: string, content: string }>} files
 * @param {string} sessionId
 * @returns {Promise<Array<{ id: string, text: string, metadata: object, embedding: number[] }>>}
 */
export const embedCodebaseFiles = async (files = [], sessionId) => {
  const chunks = [];
  const MAX_LINES = 60;
  const OVERLAP = 10;
  const STEP = MAX_LINES - OVERLAP; // 50 lines per step

  for (const file of files) {
    if (!file || !file.content || typeof file.content !== "string") continue;
    const filePath = file.path;
    const safePath = filePath.replace(/[^a-zA-Z0-9_-]/g, "_");
    const lines = file.content.split("\n");

    if (lines.length <= MAX_LINES) {
      chunks.push({
        id: `${sessionId}-${safePath}-chunk0`,
        text: `// File: ${filePath} (lines 1-${lines.length})\n${file.content}`,
        metadata: {
          sessionId,
          filePath,
          chunkIndex: 0,
          startLine: 1,
          endLine: lines.length,
        },
      });
    } else {
      let start = 0;
      let index = 0;
      while (start < lines.length) {
        const end = Math.min(start + MAX_LINES, lines.length);
        const chunkText = lines.slice(start, end).join("\n");
        const startLine = start + 1;
        const endLine = end;

        chunks.push({
          id: `${sessionId}-${safePath}-chunk${index}`,
          text: `// File: ${filePath} (lines ${startLine}-${endLine})\n${chunkText}`,
          metadata: {
            sessionId,
            filePath,
            chunkIndex: index,
            startLine,
            endLine,
          },
        });

        if (end >= lines.length) break;
        start += STEP;
        index++;
      }
    }
  }

  // Embed chunks in batches of 6 with small delay to respect API rate limits
  const model = getEmbeddingModel();
  const embeddedChunks = [];
  const BATCH_SIZE = 6;

  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batch = chunks.slice(i, i + BATCH_SIZE);
    const batchPromises = batch.map(async (chunk) => {
      let embedding;
      if (model) {
        try {
          const res = await model.embedContent(chunk.text);
          embedding = res.embedding.values;
        } catch (e) {
          console.warn(`[WARN] Chunk embed error for ${chunk.id}:`, e.message);
          embedding = generateFallbackEmbedding(chunk.text);
        }
      } else {
        embedding = generateFallbackEmbedding(chunk.text);
      }
      return {
        ...chunk,
        embedding,
      };
    });

    const results = await Promise.all(batchPromises);
    embeddedChunks.push(...results);

    // Minor delay between batches if using live Gemini API
    if (model && i + BATCH_SIZE < chunks.length) {
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  return embeddedChunks;
};

/**
 * Chunks and embeds a single updated file
 * @param {{ path: string, content: string }} file
 * @param {string} sessionId
 * @returns {Promise<Array<{ id: string, text: string, metadata: object, embedding: number[] }>>}
 */
export const embedSingleFileChunks = async (file, sessionId) => {
  if (!file || !file.content || typeof file.content !== "string") return [];
  return embedCodebaseFiles([file], sessionId);
};

export default {
  embedSingleText,
  embedCodebaseFiles,
  embedSingleFileChunks,
};
