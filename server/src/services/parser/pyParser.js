import Parser from "tree-sitter";
import Python from "tree-sitter-python";

/**
 * Strips quotes from string literals
 * @param {string} str
 */
const stripQuotes = (str) => {
  if (!str) return "";
  return str.replace(/^['"`]|['"`]$/g, "").trim();
};

/**
 * Extracts callee function name from a Python call node
 * @param {Parser.SyntaxNode} node
 */
const getCalleeName = (node) => {
  if (!node) return null;
  const functionNode = node.childForFieldName ? node.childForFieldName("function") : node.namedChild(0);
  if (!functionNode) return null;

  if (functionNode.type === "identifier") {
    return functionNode.text;
  }

  if (functionNode.type === "attribute") {
    const attrNode = functionNode.childForFieldName
      ? functionNode.childForFieldName("attribute")
      : functionNode.namedChild(1);
    return attrNode ? attrNode.text : functionNode.text;
  }

  return functionNode.text;
};

/**
 * Parses Python source code using Tree-sitter
 * @param {string} sourceCode
 * @param {string} filePath
 * @returns {{ functions: Array, classes: Array, calls: Array, imports: Array }}
 */
export const parsePython = (sourceCode, filePath = "") => {
  const parser = new Parser();
  parser.setLanguage(Python);
  const tree = parser.parse(sourceCode);

  const functions = [];
  const classes = [];
  const calls = [];
  const imports = [];

  // Scope stacks to track enclosing functions and classes
  const scopeStack = [];
  const classStack = [];

  const getCurrentCaller = () => {
    return scopeStack.length > 0 ? scopeStack[scopeStack.length - 1] : null;
  };

  const getCurrentClass = () => {
    return classStack.length > 0 ? classStack[classStack.length - 1] : null;
  };

  const visitNode = (node) => {
    let pushedScope = false;
    let pushedClass = false;

    // 1. Class definition
    if (node.type === "class_definition") {
      const nameNode = node.childForFieldName ? node.childForFieldName("name") : node.namedChild(0);
      const className = nameNode ? nameNode.text : "AnonymousClass";

      classes.push({
        name: className,
        lineStart: node.startPosition.row + 1,
        lineEnd: node.endPosition.row + 1,
        type: "class",
        subtype: "class",
      });

      classStack.push(className);
      pushedClass = true;
    }

    // 2. Function definition (including class methods)
    if (node.type === "function_definition") {
      const nameNode = node.childForFieldName ? node.childForFieldName("name") : node.namedChild(0);
      const funcName = nameNode ? nameNode.text : "anonymous";
      const parentClass = getCurrentClass();
      const isAsync = node.text?.trimStart().startsWith("async ") || false;

      functions.push({
        name: funcName,
        lineStart: node.startPosition.row + 1,
        lineEnd: node.endPosition.row + 1,
        type: "function",
        subtype: parentClass ? "method" : "function",
        isAsync,
        parentClass,
      });

      scopeStack.push(funcName);
      pushedScope = true;
    }

    // 3. Call expressions
    else if (node.type === "call") {
      const callee = getCalleeName(node);
      if (callee) {
        calls.push({
          callerName: getCurrentCaller(),
          calleeName: callee,
          line: node.startPosition.row + 1,
        });
      }
    }

    // 4. Import statements
    else if (node.type === "import_statement") {
      const specifiers = [];
      for (let i = 0; i < node.namedChildCount; i++) {
        const child = node.namedChild(i);
        if (child.type === "dotted_name") {
          specifiers.push(child.text);
          imports.push({
            source: child.text,
            specifiers: [child.text],
            type: "import",
            line: node.startPosition.row + 1,
          });
        }
      }
    }

    // 5. From ... import statements
    else if (node.type === "import_from_statement") {
      let sourceName = "";
      const moduleNameNode = node.childForFieldName ? node.childForFieldName("module_name") : null;
      const specifiers = [];

      if (moduleNameNode) {
        sourceName = moduleNameNode.text;
      }

      for (let i = 0; i < node.namedChildCount; i++) {
        const child = node.namedChild(i);
        if (!sourceName && (child.type === "relative_import" || child.type === "dotted_name")) {
          sourceName = child.text;
        } else if (child.type === "import_specifier" || child.type === "dotted_name" || child.type === "identifier") {
          if (child.text !== sourceName && child.text !== "import" && child.text !== "from") {
            specifiers.push(child.text);
          }
        }
      }

      if (sourceName) {
        imports.push({
          source: sourceName,
          specifiers,
          type: "import_from",
          line: node.startPosition.row + 1,
        });
      }
    }

    // Traverse children
    for (let i = 0; i < node.namedChildCount; i++) {
      visitNode(node.namedChild(i));
    }

    if (pushedScope) {
      scopeStack.pop();
    }
    if (pushedClass) {
      classStack.pop();
    }
  };

  visitNode(tree.rootNode);

  return {
    functions,
    classes,
    calls,
    imports,
  };
};

export default parsePython;
