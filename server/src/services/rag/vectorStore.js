/**
 * Vector Store service interfacing directly with ChromaDB via HTTP REST API
 */

const getChromaUrl = () => {
  return (process.env.CHROMA_URL || "http://localhost:8000").replace(/\/+$/, "");
};

/**
 * Checks if a collection exists for a given sessionId in ChromaDB
 * @param {string} sessionId
 * @returns {Promise<boolean>}
 */
export const collectionExists = async (sessionId) => {
  try {
    const url = `${getChromaUrl()}/api/v1/collections/session_${sessionId}`;
    const res = await fetch(url, { method: "GET" });
    return res.status === 200;
  } catch (err) {
    // ChromaDB service might not be running or unreachable
    return false;
  }
};

/**
 * Retrieves the internal ChromaDB collection ID for a given sessionId
 * @param {string} sessionId
 * @returns {Promise<string|null>}
 */
export const getCollectionId = async (sessionId) => {
  try {
    const url = `${getChromaUrl()}/api/v1/collections/session_${sessionId}`;
    const res = await fetch(url, { method: "GET" });
    if (res.status === 200) {
      const data = await res.json();
      return data.id || null;
    }
    return null;
  } catch (err) {
    return null;
  }
};

/**
 * Creates a new ChromaDB collection for a session
 * @param {string} sessionId
 * @returns {Promise<object>}
 */
export const createCollection = async (sessionId) => {
  const url = `${getChromaUrl()}/api/v1/collections`;
  const body = {
    name: `session_${sessionId}`,
    metadata: { sessionId },
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (res.status === 200 || res.status === 201) {
      return await res.json();
    }

    // If collection already exists, fetch and return it
    if (res.status === 409 || res.status === 400) {
      const getRes = await fetch(`${url}/session_${sessionId}`, { method: "GET" });
      if (getRes.status === 200) {
        return await getRes.json();
      }
    }

    const errText = await res.text();
    throw new Error(`ChromaDB createCollection failed (${res.status}): ${errText}`);
  } catch (err) {
    console.warn(`[WARN] ChromaDB createCollection: ${err.message}`);
    throw err;
  }
};

/**
 * Adds embedded code chunks to a session's ChromaDB collection
 * @param {string} sessionId
 * @param {Array<{ id: string, text: string, metadata: object, embedding: number[] }>} chunks
 */
export const addChunks = async (sessionId, chunks = []) => {
  if (!chunks || chunks.length === 0) return;

  let collectionId = await getCollectionId(sessionId);
  if (!collectionId) {
    const col = await createCollection(sessionId);
    collectionId = col.id;
  }

  const url = `${getChromaUrl()}/api/v1/collections/${collectionId}/add`;
  const payload = {
    ids: chunks.map((c) => c.id),
    embeddings: chunks.map((c) => c.embedding),
    documents: chunks.map((c) => c.text),
    metadatas: chunks.map((c) => c.metadata),
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`ChromaDB addChunks error (${res.status}): ${errText}`);
    }

    return true;
  } catch (err) {
    console.warn(`[WARN] ChromaDB addChunks failed: ${err.message}`);
    throw err;
  }
};

/**
 * Queries the session collection for the most relevant chunks using vector similarity
 * @param {string} sessionId
 * @param {number[]} queryEmbedding
 * @param {number} nResults
 * @returns {Promise<Array<{ text: string, metadata: object, distance?: number }>>}
 */
export const queryCollection = async (sessionId, queryEmbedding, nResults = 5) => {
  try {
    const collectionId = await getCollectionId(sessionId);
    if (!collectionId) {
      return [];
    }

    const url = `${getChromaUrl()}/api/v1/collections/${collectionId}/query`;
    const payload = {
      query_embeddings: [queryEmbedding],
      n_results: nResults,
      include: ["documents", "metadatas", "distances"],
    };

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return [];
    }

    const data = await res.json();
    const documents = data.documents?.[0] || [];
    const metadatas = data.metadatas?.[0] || [];
    const distances = data.distances?.[0] || [];

    const results = [];
    for (let i = 0; i < documents.length; i++) {
      results.push({
        text: documents[i],
        metadata: metadatas[i] || {},
        distance: distances[i],
      });
    }

    return results;
  } catch (err) {
    console.warn(`[WARN] ChromaDB queryCollection failed: ${err.message}`);
    return [];
  }
};

/**
 * Selectively deletes all vector chunks belonging to a specific file in a session collection
 * @param {string} sessionId
 * @param {string} filePath
 * @returns {Promise<boolean>}
 */
export const deleteChunksForFile = async (sessionId, filePath) => {
  if (!sessionId || !filePath) return false;

  try {
    const collectionId = await getCollectionId(sessionId);
    if (!collectionId) return false;

    const chromaUrl = getChromaUrl();
    const normPath = filePath.replace(/\\/g, "/");

    // 1. First retrieve all existing chunk IDs for this file
    const getUrl = `${chromaUrl}/api/v1/collections/${collectionId}/get`;
    let idsToDelete = [];

    // Check with raw filePath
    try {
      const getRes = await fetch(getUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          where: { filePath: filePath },
        }),
      });
      if (getRes.ok) {
        const data = await getRes.json();
        if (Array.isArray(data.ids)) {
          idsToDelete.push(...data.ids);
        }
      }
    } catch (e) {
      // Ignore fetch error
    }

    // If normalized path differs, query with normalized path as well
    if (normPath !== filePath) {
      try {
        const getResNorm = await fetch(getUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            where: { filePath: normPath },
          }),
        });
        if (getResNorm.ok) {
          const dataNorm = await getResNorm.json();
          if (Array.isArray(dataNorm.ids)) {
            idsToDelete.push(...dataNorm.ids);
          }
        }
      } catch (e) {
        // Ignore fetch error
      }
    }

    // Deduplicate IDs
    idsToDelete = [...new Set(idsToDelete)];

    const deleteUrl = `${chromaUrl}/api/v1/collections/${collectionId}/delete`;

    if (idsToDelete.length > 0) {
      const delRes = await fetch(deleteUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: idsToDelete }),
      });
      return delRes.ok;
    } else {
      // Fallback: direct delete with where clause
      const delRes = await fetch(deleteUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ where: { filePath: filePath } }),
      });
      return delRes.ok;
    }
  } catch (err) {
    console.warn(`[WARN] ChromaDB deleteChunksForFile failed: ${err.message}`);
    return false;
  }
};

/**
 * Deletes a session collection from ChromaDB
 * @param {string} sessionId
 */
export const deleteCollection = async (sessionId) => {
  try {
    const url = `${getChromaUrl()}/api/v1/collections/session_${sessionId}`;
    await fetch(url, { method: "DELETE" });
  } catch (err) {
    // Ignore error on deletion
  }
};

export default {
  collectionExists,
  getCollectionId,
  createCollection,
  addChunks,
  queryCollection,
  deleteChunksForFile,
  deleteCollection,
};
