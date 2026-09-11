import path from "path";

/**
 * Normalizes path to forward slashes without leading/trailing slashes
 */
const normalize = (p) => {
  return p.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
};

/**
 * Resolves an import source string against the known files in the project
 * @param {string} sourceFile - Relative path of the importing file
 * @param {string} importSource - The raw import specifier (e.g. './utils', '../math')
 * @param {Map<string, object>} fileMap - Map of normalized filePath -> fileNode
 * @returns {object|null} The matching target file node if internal, else null
 */
const resolveInternalImport = (sourceFile, importSource, fileMap) => {
  if (!importSource) return null;

  const sourceDir = path.posix.dirname(normalize(sourceFile));

  const isExplicitlyRelative =
    importSource.startsWith("./") ||
    importSource.startsWith("../") ||
    importSource.startsWith(".");

  const candidateBases = [];

  if (isExplicitlyRelative) {
    const cleanedImport = importSource.replace(/^\.+/, "");

    const resolved = path.posix.normalize(path.posix.join(sourceDir, importSource));
    candidateBases.push(normalize(resolved));

    if (cleanedImport) {
      const pyResolved = path.posix.normalize(path.posix.join(sourceDir, cleanedImport));
      candidateBases.push(normalize(pyResolved));
    }
  } else {
    candidateBases.push(normalize(importSource));
    candidateBases.push(normalize(path.posix.join(sourceDir, importSource)));
  }

  const extensions = [
    "",
    ".js",
    ".ts",
    ".jsx",
    ".tsx",
    ".py",
    "/index.js",
    "/index.ts",
    "/index.jsx",
    "/index.tsx",
  ];

  for (const base of candidateBases) {
    for (const ext of extensions) {
      const candidate = normalize(base + ext);
      if (fileMap.has(candidate)) {
        return fileMap.get(candidate);
      }
    }
  }

  return null;
};

// Common built-ins to never treat as cross-file calls
const BUILTINS = new Set([
  "log",
  "warn",
  "error",
  "info",
  "debug",
  "push",
  "pop",
  "shift",
  "unshift",
  "splice",
  "slice",
  "map",
  "filter",
  "reduce",
  "forEach",
  "find",
  "findIndex",
  "includes",
  "indexOf",
  "join",
  "split",
  "trim",
  "replace",
  "toLowerCase",
  "toUpperCase",
  "toFixed",
  "toString",
  "json",
  "send",
  "status",
  "listen",
  "use",
  "get",
  "post",
  "put",
  "delete",
  "require",
  "import",
  "exit",
  "print",
  "len",
  "range",
  "dict",
  "set",
  "list",
  "int",
  "str",
  "float",
  "bool",
  "open",
  "items",
  "keys",
  "values",
  "append",
  "extend",
  "strip",
  "split",
]);

/**
 * Builds nodes and edges for the interactive AST graph
 * @param {Array<{ filePath: string, content: string, functions: Array, classes: Array, calls: Array, imports: Array }>} parsedFiles
 * @returns {{ nodes: Array, edges: Array }}
 */
export const buildGraph = (parsedFiles = []) => {
  const nodes = [];
  const edges = [];

  const fileMap = new Map(); // normalized filePath -> fileNode
  const functionMap = new Map(); // normalized filePath -> Map(funcName -> funcNode)
  const classMap = new Map(); // normalized filePath -> Map(className -> classNode)
  const allFunctionsByName = new Map(); // funcName -> Array of funcNode
  const edgeIdSet = new Set();

  const addEdge = (id, source, target, type) => {
    if (!source || !target || source === target) return;
    if (edgeIdSet.has(id)) return;
    edgeIdSet.add(id);
    edges.push({
      id,
      source,
      target,
      type,
    });
  };

  // 1. Build File Nodes
  for (const item of parsedFiles) {
    const normalizedFilePath = normalize(item.filePath);
    const lineCount = item.content ? item.content.split("\n").length : 1;
    const ext = path.posix.extname(normalizedFilePath).toLowerCase().replace(".", "");

    const fileNode = {
      id: `file:${normalizedFilePath}`,
      type: "file",
      subtype: "file",
      language: ext || "txt",
      label: path.basename(normalizedFilePath),
      filePath: normalizedFilePath,
      lineStart: 1,
      lineEnd: lineCount,
      memberCount:
        (Array.isArray(item.classes) ? item.classes.length : 0) +
        (Array.isArray(item.functions) ? item.functions.length : 0),
      externalDeps: [],
    };

    nodes.push(fileNode);
    fileMap.set(normalizedFilePath, fileNode);
    functionMap.set(normalizedFilePath, new Map());
    classMap.set(normalizedFilePath, new Map());
  }

  // 2. Build Function and Class Nodes + "contains" Edges
  for (const item of parsedFiles) {
    const normalizedFilePath = normalize(item.filePath);
    const fileNode = fileMap.get(normalizedFilePath);
    const fileFuncMap = functionMap.get(normalizedFilePath);
    const fileClassMap = classMap.get(normalizedFilePath);

    // Count methods per class
    const methodsByClass = new Map();
    if (Array.isArray(item.functions)) {
      for (const fn of item.functions) {
        if (fn.parentClass) {
          methodsByClass.set(fn.parentClass, (methodsByClass.get(fn.parentClass) || 0) + 1);
        }
      }
    }

    // Classes
    if (Array.isArray(item.classes)) {
      for (const cls of item.classes) {
        const classNode = {
          id: `class:${normalizedFilePath}:${cls.name}:${cls.lineStart}`,
          type: "class",
          subtype: cls.subtype || "class",
          label: cls.name,
          filePath: normalizedFilePath,
          parentFileId: fileNode?.id || null,
          methodCount: methodsByClass.get(cls.name) || 0,
          lineStart: cls.lineStart,
          lineEnd: cls.lineEnd,
        };
        nodes.push(classNode);
        fileClassMap.set(cls.name, classNode);

        if (fileNode) {
          addEdge(
            `e:contains:${fileNode.id}->${classNode.id}`,
            fileNode.id,
            classNode.id,
            "contains"
          );
        }
      }
    }

    // Functions, Methods & React Components
    if (Array.isArray(item.functions)) {
      for (const fn of item.functions) {
        const funcNode = {
          id: `func:${normalizedFilePath}:${fn.name}:${fn.lineStart}`,
          type: "function",
          subtype: fn.subtype || "function",
          isAsync: Boolean(fn.isAsync),
          parentClass: fn.parentClass || null,
          parentFileId: fileNode?.id || null,
          label: fn.name,
          filePath: normalizedFilePath,
          lineStart: fn.lineStart,
          lineEnd: fn.lineEnd,
        };
        nodes.push(funcNode);
        fileFuncMap.set(fn.name, funcNode);

        if (!allFunctionsByName.has(fn.name)) {
          allFunctionsByName.set(fn.name, []);
        }
        allFunctionsByName.get(fn.name).push(funcNode);

        const parentClassNode = fn.parentClass ? fileClassMap.get(fn.parentClass) : null;
        if (parentClassNode) {
          addEdge(
            `e:contains:${parentClassNode.id}->${funcNode.id}`,
            parentClassNode.id,
            funcNode.id,
            "contains"
          );
        } else if (fileNode) {
          addEdge(
            `e:contains:${fileNode.id}->${funcNode.id}`,
            fileNode.id,
            funcNode.id,
            "contains"
          );
        }
      }
    }
  }

  // 3. Build "imports" Edges (file -> file) and record external package dependencies
  for (const item of parsedFiles) {
    const normalizedFilePath = normalize(item.filePath);
    const fileNode = fileMap.get(normalizedFilePath);
    if (!fileNode || !Array.isArray(item.imports)) continue;

    const extSet = new Set();
    for (const imp of item.imports) {
      const targetFileNode = resolveInternalImport(normalizedFilePath, imp.source, fileMap);
      if (targetFileNode && targetFileNode.id !== fileNode.id) {
        addEdge(
          `e:imports:${fileNode.id}->${targetFileNode.id}`,
          fileNode.id,
          targetFileNode.id,
          "imports"
        );
      } else if (!targetFileNode && imp.source && !imp.source.startsWith(".")) {
        // Normalize scoped package (@scope/pkg/sub -> @scope/pkg) or bare package (lodash/debounce -> lodash)
        const parts = imp.source.split("/");
        const pkgName = imp.source.startsWith("@") && parts.length >= 2
          ? `${parts[0]}/${parts[1]}`
          : parts[0];
        if (pkgName) extSet.add(pkgName);
      }
    }
    fileNode.externalDeps = Array.from(extSet);
  }

  // 4. Build "calls" Edges with STRICT symbol resolution
  for (const item of parsedFiles) {
    const normalizedFilePath = normalize(item.filePath);
    const fileFuncMap = functionMap.get(normalizedFilePath);
    const fileClassMap = classMap.get(normalizedFilePath);
    if (!Array.isArray(item.calls)) continue;

    // Collect imported symbols in this file: symbol -> targetFileNode
    const importedSymbols = new Map();
    if (Array.isArray(item.imports)) {
      for (const imp of item.imports) {
        const targetFileNode = resolveInternalImport(normalizedFilePath, imp.source, fileMap);
        if (targetFileNode && Array.isArray(imp.specifiers)) {
          for (const sym of imp.specifiers) {
            importedSymbols.set(sym, targetFileNode);
          }
        }
      }
    }

    for (const call of item.calls) {
      if (!call.calleeName || BUILTINS.has(call.calleeName)) continue;

      // Determine caller node (function or class method)
      let callerNode = null;
      if (call.callerName && fileFuncMap.has(call.callerName)) {
        callerNode = fileFuncMap.get(call.callerName);
      } else if (call.callerName) {
        const candidates = (allFunctionsByName.get(call.callerName) || []).filter(
          (f) => f.filePath === normalizedFilePath
        );
        if (candidates.length > 0) {
          callerNode = candidates[0];
        }
      }

      if (!callerNode) continue;

      let calleeNode = null;

      // 1. Check if callee is in the SAME file (local call)
      if (fileFuncMap.has(call.calleeName)) {
        calleeNode = fileFuncMap.get(call.calleeName);
      } else if (fileClassMap.has(call.calleeName)) {
        calleeNode = fileClassMap.get(call.calleeName);
      }
      // 2. Check if callee was explicitly imported from another internal file
      else if (importedSymbols.has(call.calleeName)) {
        const targetFile = importedSymbols.get(call.calleeName);
        const targetFuncMap = functionMap.get(targetFile.filePath);
        const targetClassMap = classMap.get(targetFile.filePath);

        if (targetFuncMap && targetFuncMap.has(call.calleeName)) {
          calleeNode = targetFuncMap.get(call.calleeName);
        } else if (targetClassMap && targetClassMap.has(call.calleeName)) {
          calleeNode = targetClassMap.get(call.calleeName);
        }
      }

      // ONLY add calls edge if callee was strictly resolved!
      if (calleeNode && calleeNode.id !== callerNode.id) {
        addEdge(
          `e:calls:${callerNode.id}->${calleeNode.id}:${call.line}`,
          callerNode.id,
          calleeNode.id,
          "calls"
        );
      }
    }
  }

  // 5. Enrich nodes with call/import degree metrics (Hub & Unreferenced flags)
  const inCount = new Map();
  const outCount = new Map();
  for (const edge of edges) {
    if (edge.type === "calls" || edge.type === "imports") {
      outCount.set(edge.source, (outCount.get(edge.source) || 0) + 1);
      inCount.set(edge.target, (inCount.get(edge.target) || 0) + 1);
    }
  }

  for (const n of nodes) {
    const incoming = inCount.get(n.id) || 0;
    const outgoing = outCount.get(n.id) || 0;
    n.inDegree = incoming;
    n.outDegree = outgoing;
    n.isHub = incoming + outgoing >= 4;
    n.isUnused =
      n.type === "function" &&
      n.subtype !== "component" &&
      incoming === 0 &&
      outgoing === 0;
  }

  return {
    nodes,
    edges,
  };
};

export default buildGraph;
