import Parser from "tree-sitter";
import JavaScript from "tree-sitter-javascript";
import TypeScript from "tree-sitter-typescript";

/**
 * Returns a Tree-sitter Parser configured for the given file extension
 * @param {string} filePath
 */
const getParserForFile = (filePath = "") => {
  const parser = new Parser();
  const ext = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();

  if (ext === ".ts") {
    parser.setLanguage(TypeScript.typescript);
  } else if (ext === ".tsx") {
    parser.setLanguage(TypeScript.tsx);
  } else {
    // .js, .jsx, and fallback
    parser.setLanguage(JavaScript);
  }

  return parser;
};

/**
 * Cleans quotation marks from string literals
 * @param {string} str
 */
const stripQuotes = (str) => {
  if (!str) return "";
  return str.replace(/^['"`]|['"`]$/g, "").trim();
};

/**
 * Extracts callee function name from a call expression node
 * @param {Parser.SyntaxNode} node
 */
const getCalleeName = (node) => {
  if (!node) return null;
  const functionNode = node.childForFieldName ? node.childForFieldName("function") : node.namedChild(0);
  if (!functionNode) return null;

  if (functionNode.type === "identifier") {
    return functionNode.text;
  }

  if (functionNode.type === "member_expression") {
    const propertyNode = functionNode.childForFieldName
      ? functionNode.childForFieldName("property")
      : functionNode.namedChild(1);
    return propertyNode ? propertyNode.text : functionNode.text;
  }

  return functionNode.text;
};

/**
 * Parses JavaScript / TypeScript source code using Tree-sitter
 * @param {string} sourceCode
 * @param {string} filePath
 * @returns {{ functions: Array, classes: Array, calls: Array, imports: Array }}
 */
export const parseJavaScript = (sourceCode, filePath = "") => {
  const parser = getParserForFile(filePath);
  const tree = parser.parse(sourceCode);

  const functions = [];
  const classes = [];
  const calls = [];
  const imports = [];

  // Stacks to track enclosing functions and classes
  const scopeStack = [];
  const classStack = [];
  const isReactFile = /\.(jsx|tsx|js|ts)$/i.test(filePath);

  const getCurrentCaller = () => {
    return scopeStack.length > 0 ? scopeStack[scopeStack.length - 1] : null;
  };

  const getCurrentClass = () => {
    return classStack.length > 0 ? classStack[classStack.length - 1] : null;
  };

  const hasJsxDescendants = (root) => {
    if (!root) return false;
    const stack = [root];
    let visited = 0;
    while (stack.length > 0 && visited < 400) {
      const curr = stack.pop();
      visited += 1;
      if (
        curr.type === "jsx_element" ||
        curr.type === "jsx_self_closing_element" ||
        curr.type === "jsx_fragment"
      ) {
        return true;
      }
      for (let i = 0; i < curr.namedChildCount; i++) {
        stack.push(curr.namedChild(i));
      }
    }
    return false;
  };

  const detectFuncSubtype = (name, node, defaultSubtype = "function") => {
    if (defaultSubtype === "method") return "method";
    if (
      isReactFile &&
      /^[A-Z]/.test(name || "") &&
      hasJsxDescendants(node)
    ) {
      return "component";
    }
    return "function";
  };

  const visitNode = (node) => {
    let pushedScope = false;
    let pushedClass = false;

    // 1. Class declarations
    if (node.type === "class_declaration" || node.type === "class") {
      const nameNode = node.childForFieldName ? node.childForFieldName("name") : null;
      let className = nameNode ? nameNode.text : "AnonymousClass";

      if (className === "AnonymousClass" && node.parent && node.parent.type === "variable_declarator") {
        const idChild = node.parent.childForFieldName ? node.parent.childForFieldName("name") : node.parent.namedChild(0);
        if (idChild) className = idChild.text;
      }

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

    // 2. Function declarations
    if (
      node.type === "function_declaration" ||
      node.type === "generator_function_declaration"
    ) {
      const nameNode = node.childForFieldName ? node.childForFieldName("name") : null;
      const funcName = nameNode ? nameNode.text : "anonymous";
      const isAsync = node.text?.trimStart().startsWith("async ") || false;
      const subtype = detectFuncSubtype(funcName, node, "function");

      functions.push({
        name: funcName,
        lineStart: node.startPosition.row + 1,
        lineEnd: node.endPosition.row + 1,
        type: "function",
        subtype,
        isAsync,
        parentClass: getCurrentClass(),
      });

      scopeStack.push(funcName);
      pushedScope = true;
    }

    // 3. Arrow functions and function expressions assigned to variables
    else if (
      (node.type === "arrow_function" || node.type === "function_expression" || node.type === "function") &&
      node.parent &&
      node.parent.type === "variable_declarator"
    ) {
      const idChild = node.parent.childForFieldName
        ? node.parent.childForFieldName("name")
        : node.parent.namedChild(0);
      const funcName = idChild ? idChild.text : "anonymous";

      const startLine = node.parent.startPosition.row + 1;
      const endLine = node.endPosition.row + 1;
      const isAsync = node.text?.trimStart().startsWith("async ") || false;
      const subtype = detectFuncSubtype(funcName, node, "function");

      functions.push({
        name: funcName,
        lineStart: startLine,
        lineEnd: endLine,
        type: "function",
        subtype,
        isAsync,
        parentClass: getCurrentClass(),
      });

      scopeStack.push(funcName);
      pushedScope = true;
    }

    // 4. Method definitions inside classes / objects
    else if (node.type === "method_definition") {
      const nameNode = node.childForFieldName ? node.childForFieldName("name") : node.namedChild(0);
      const methodName = nameNode ? nameNode.text : "anonymousMethod";
      const isAsync = node.text?.trimStart().startsWith("async ") || false;

      functions.push({
        name: methodName,
        lineStart: node.startPosition.row + 1,
        lineEnd: node.endPosition.row + 1,
        type: "function",
        subtype: "method",
        isAsync,
        parentClass: getCurrentClass(),
      });

      scopeStack.push(methodName);
      pushedScope = true;
    }

    // 5. Function Call expressions
    else if (node.type === "call_expression" || node.type === "new_expression") {
      const callee = getCalleeName(node);

      if (callee === "require") {
        const argsNode = node.childForFieldName ? node.childForFieldName("arguments") : node.namedChild(1);
        if (argsNode && argsNode.namedChildCount > 0) {
          const firstArg = argsNode.namedChild(0);
          if (firstArg && (firstArg.type === "string" || firstArg.type === "string_fragment")) {
            imports.push({
              source: stripQuotes(firstArg.text),
              specifiers: [],
              type: "require",
              line: node.startPosition.row + 1,
            });
          }
        }
      } else if (callee) {
        calls.push({
          callerName: getCurrentCaller(),
          calleeName: callee,
          line: node.startPosition.row + 1,
        });
      }
    }

    // 6. Import statements (ESM)
    else if (node.type === "import_statement") {
      const sourceNode = node.childForFieldName ? node.childForFieldName("source") : null;
      let importSource = "";

      if (sourceNode) {
        importSource = stripQuotes(sourceNode.text);
      } else {
        for (let i = 0; i < node.namedChildCount; i++) {
          const child = node.namedChild(i);
          if (child.type === "string") {
            importSource = stripQuotes(child.text);
            break;
          }
        }
      }

      // Collect imported specifier names (e.g., { add, multiply }, Cart)
      const specifiers = [];
      const extractSpecifiers = (curr) => {
        if (!curr) return;
        if (curr.type === "import_specifier") {
          const nameChild = curr.childForFieldName ? curr.childForFieldName("name") : curr.namedChild(0);
          if (nameChild) specifiers.push(nameChild.text);
        } else if (curr.type === "identifier" && curr !== sourceNode && curr.parent?.type !== "import_statement") {
          specifiers.push(curr.text);
        }
        for (let j = 0; j < curr.namedChildCount; j++) {
          extractSpecifiers(curr.namedChild(j));
        }
      };
      extractSpecifiers(node);

      if (importSource) {
        imports.push({
          source: importSource,
          specifiers,
          type: "import",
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

export default parseJavaScript;
