import AdmZip from "adm-zip";
import fs from "fs";
import os from "os";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const ALLOWED_EXTENSIONS = new Set([".js", ".ts", ".jsx", ".tsx", ".py"]);
const IGNORED_DIRS = [
  "node_modules",
  ".git",
  "dist",
  "build",
  "__pycache__",
  ".vscode",
  ".idea",
];

/**
 * Normalizes file path to forward slashes
 */
export const normalizePath = (filePath) => {
  return filePath.replace(/\\/g, "/");
};

/**
 * Checks if a path belongs to an ignored directory
 */
const isIgnoredPath = (relativePath) => {
  const parts = normalizePath(relativePath).split("/");
  return parts.some((part) => IGNORED_DIRS.includes(part));
};

/**
 * Checks if a file has an allowed extension
 */
const isAllowedExtension = (filename) => {
  const ext = path.extname(filename).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext);
};

/**
 * Extracts a ZIP buffer into a temporary directory and collects valid source files
 * @param {Buffer} zipBuffer - Uploaded ZIP file buffer
 * @returns {Promise<{ tempDir: string, files: Array<{ relativePath: string, absolutePath: string }> }>}
 */
export const extractZip = async (zipBuffer) => {
  const uniqueId = uuidv4();
  const tempDir = path.join(os.tmpdir(), "codeastra", uniqueId);

  // Ensure temp directory exists
  fs.mkdirSync(tempDir, { recursive: true });

  const zip = new AdmZip(zipBuffer);
  zip.extractAllTo(tempDir, true);

  const matchedFiles = [];

  const walkDir = (currentDir, baseDir) => {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relativePath = normalizePath(path.relative(baseDir, fullPath));

      if (isIgnoredPath(relativePath)) {
        continue;
      }

      if (entry.isDirectory()) {
        walkDir(fullPath, baseDir);
      } else if (entry.isFile() && isAllowedExtension(entry.name)) {
        matchedFiles.push({
          relativePath,
          absolutePath: fullPath,
        });
      }
    }
  };

  walkDir(tempDir, tempDir);

  return {
    tempDir,
    files: matchedFiles,
  };
};

/**
 * Cleans up temporary directory after parsing
 * @param {string} dirPath
 */
export const cleanupTempDir = async (dirPath) => {
  if (!dirPath) return;
  try {
    if (fs.existsSync(dirPath)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
    }
  } catch (err) {
    console.warn(`[WARN] Failed to clean up temp dir ${dirPath}:`, err.message);
  }
};

export default {
  extractZip,
  cleanupTempDir,
  normalizePath,
};

