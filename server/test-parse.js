import fs from "fs";
import path from "path";
import AdmZip from "adm-zip";

const SERVER_URL = process.env.SERVER_URL || "http://localhost:5000";
const UPLOAD_ENDPOINT = `${SERVER_URL}/api/parse/upload`;

/**
 * Generates a sample project ZIP containing JS, TS, and Python files for testing
 */
const createSampleZip = (zipFilePath) => {
  const zip = new AdmZip();

  const mathJs = `
import { logger } from './utils/logger';

export function calculateSum(a, b) {
  logger('Adding numbers');
  return a + b;
}

export const multiply = (x, y) => {
  return x * y;
};
`;

  const loggerJs = `
export function logger(msg) {
  console.log('[LOG]: ' + msg);
}

export class AppLogger {
  logEvent(event) {
    logger('Event: ' + event);
  }
}
`;

  const mainTs = `
import { calculateSum, multiply } from './math';
import { AppLogger } from './utils/logger';

class Application {
  start() {
    const loggerInstance = new AppLogger();
    loggerInstance.logEvent('starting');
    const result = calculateSum(5, 10);
    const product = multiply(result, 2);
    return product;
  }
}

export function main() {
  const app = new Application();
  app.start();
}
`;

  const servicePy = `
from .utils.logger import logger

class DataProcessor:
    def process_data(self, data):
        validate(data)
        return {"status": "ok", "data": data}

def validate(item):
    if not item:
        raise ValueError("Empty data")
    return True
`;

  zip.addFile("src/math.js", Buffer.from(mathJs, "utf8"));
  zip.addFile("src/utils/logger.js", Buffer.from(loggerJs, "utf8"));
  zip.addFile("src/main.ts", Buffer.from(mainTs, "utf8"));
  zip.addFile("src/service.py", Buffer.from(servicePy, "utf8"));

  zip.writeZip(zipFilePath);
  console.log(`📦 Created sample test ZIP at: ${zipFilePath}`);
};

async function runTest() {
  console.log("🧪 Starting AST Parser Endpoint Test...");
  console.log(`🌐 Target: ${UPLOAD_ENDPOINT}`);

  const sampleZipPath = path.join(process.cwd(), "sample-test.zip");

  // Create sample ZIP if not present
  if (!fs.existsSync(sampleZipPath)) {
    createSampleZip(sampleZipPath);
  }

  const zipBuffer = fs.readFileSync(sampleZipPath);
  const blob = new Blob([zipBuffer], { type: "application/zip" });
  const formData = new FormData();
  formData.append("file", blob, "sample-test.zip");

  try {
    const response = await fetch(UPLOAD_ENDPOINT, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(`❌ Request failed (${response.status}):`, data);
      process.exit(1);
    }

    console.log("\n================ PARSER RESULT ================");
    console.log(`✅ Session ID: ${data.sessionId}`);
    console.log(`📁 Files Parsed (${data.files?.length || 0}):`);
    data.files?.forEach((f) => console.log(`   - ${f.path}`));

    console.log(`\n🔵 Nodes Count: ${data.nodes?.length || 0}`);
    const nodeTypes = {};
    data.nodes?.forEach((n) => {
      nodeTypes[n.type] = (nodeTypes[n.type] || 0) + 1;
    });
    console.log("   Node Types:", nodeTypes);

    console.log(`\n🔗 Edges Count: ${data.edges?.length || 0}`);
    const edgeTypes = {};
    data.edges?.forEach((e) => {
      edgeTypes[e.type] = (edgeTypes[e.type] || 0) + 1;
    });
    console.log("   Edge Types:", edgeTypes);

    console.log("\n--- Sample Nodes (first 4) ---");
    console.log(JSON.stringify(data.nodes?.slice(0, 4), null, 2));

    console.log("\n--- Sample Edges (first 6) ---");
    console.log(JSON.stringify(data.edges?.slice(0, 6), null, 2));

    console.log("\n🎉 Phase 1 Code Parsing & AST Generation Test Passed!\n");
  } catch (err) {
    console.error("❌ Connection or runtime error:", err.message);
    process.exit(1);
  } finally {
    // Clean up sample zip file
    if (fs.existsSync(sampleZipPath)) {
      fs.unlinkSync(sampleZipPath);
    }
  }
}

runTest();

