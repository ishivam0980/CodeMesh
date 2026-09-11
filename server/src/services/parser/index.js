import fs from "fs";
import path from "path";
import { extractZip, cleanupTempDir } from "./extractZip.js";
import { parseJavaScript } from "./jsParser.js";
import { parsePython } from "./pyParser.js";
import { buildGraph } from "./graphBuilder.js";

/**
 * Orchestrates extracting ZIP, parsing supported files, and building the AST graph
 * @param {Buffer} zipBuffer - Uploaded ZIP buffer
 * @returns {Promise<{ nodes: Array, edges: Array, files: Array<{ path: string, content: string }>, tempDir: string }>}
 */
export const parseCodebaseZip = async (zipBuffer) => {
  const { tempDir, files } = await extractZip(zipBuffer);

  if (!files || files.length === 0) {
    await cleanupTempDir(tempDir);
    const error = new Error("No valid source files found in ZIP archive (.js, .ts, .jsx, .tsx, .py)");
    error.statusCode = 400;
    throw error;
  }

  const parsedFiles = [];
  const filesList = [];

  for (const file of files) {
    try {
      const content = fs.readFileSync(file.absolutePath, "utf-8");
      const ext = path.extname(file.relativePath).toLowerCase();

      let parsedData = { functions: [], classes: [], calls: [], imports: [] };

      if (ext === ".py") {
        parsedData = parsePython(content, file.relativePath);
      } else if ([".js", ".ts", ".jsx", ".tsx"].includes(ext)) {
        parsedData = parseJavaScript(content, file.relativePath);
      } else {
        continue;
      }

      parsedFiles.push({
        filePath: file.relativePath,
        content,
        ...parsedData,
      });

      filesList.push({
        path: file.relativePath,
        content,
      });
    } catch (err) {
      console.warn(`[WARN] Failed to parse file ${file.relativePath}:`, err.message);
      // Continue parsing other files
    }
  }

  if (parsedFiles.length === 0) {
    await cleanupTempDir(tempDir);
    const error = new Error("All source files failed to parse or were empty");
    error.statusCode = 400;
    throw error;
  }

  const { nodes, edges } = buildGraph(parsedFiles);

  return {
    nodes,
    edges,
    files: filesList,
    tempDir,
  };
};

export { extractZip, cleanupTempDir, parseJavaScript, parsePython, buildGraph };
export default parseCodebaseZip;

