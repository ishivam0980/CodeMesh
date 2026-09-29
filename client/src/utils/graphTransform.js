import { MarkerType } from "reactflow";
import dagre from "dagre";

const NODE_WIDTH = 214;
const NODE_HEIGHT = 72;

/**
 * Enriches nodes with semantic AST metadata (handles both new server payloads
 * and legacy saved sessions cleanly).
 */
const enrichGraphSemantics = (rawNodes = [], rawEdges = []) => {
  const nodeById = new Map(rawNodes.map((n) => [n.id, n]));
  const containsParent = new Map();
  const childrenByFile = new Map();
  const inDegree = new Map();
  const outDegree = new Map();

  for (const edge of rawEdges) {
    if (edge.type === "contains") {
      containsParent.set(edge.target, edge.source);
    } else if (edge.type === "calls" || edge.type === "imports") {
      outDegree.set(edge.source, (outDegree.get(edge.source) || 0) + 1);
      inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
    }
  }

  // Group children by filePath for fallback member counting
  for (const n of rawNodes) {
    if (n.type !== "file" && n.filePath) {
      const fId = n.parentFileId || `file:${n.filePath}`;
      childrenByFile.set(fId, (childrenByFile.get(fId) || 0) + 1);
    }
  }

  return rawNodes.map((node) => {
    const filePath = node.filePath || "";
    const parentId = containsParent.get(node.id);
    const parentNode = parentId ? nodeById.get(parentId) : null;

    let subtype = node.subtype || node.type;
    if (node.type === "function" && (!node.subtype || node.subtype === "function")) {
      if (parentNode?.type === "class" || node.parentClass) {
        subtype = "method";
      } else if (/\.(jsx|tsx)$/i.test(filePath) && /^[A-Z]/.test(node.label || "")) {
        subtype = "component";
      }
    }

    const inc = node.inDegree ?? (inDegree.get(node.id) || 0);
    const out = node.outDegree ?? (outDegree.get(node.id) || 0);
    const isHub = node.isHub ?? inc + out >= 4;
    const isUnused =
      node.isUnused ??
      (node.type === "function" && subtype !== "component" && inc === 0 && out === 0);

    const ext = filePath.includes(".")
      ? filePath.slice(filePath.lastIndexOf(".") + 1).toLowerCase()
      : "";

    return {
      ...node,
      subtype,
      language: node.language || ext || "txt",
      parentFileId: node.parentFileId || (node.type !== "file" && filePath ? `file:${filePath}` : null),
      memberCount: node.memberCount ?? (node.type === "file" ? childrenByFile.get(node.id) || 0 : 0),
      inDegree: inc,
      outDegree: out,
      isHub,
      isUnused,
    };
  });
};

/**
 * Splits active nodes and edges into connected components so unrelated files
 * pack into a balanced 2D grid instead of a 10,000px-wide 1D horizontal ribbon.
 */
const layoutConnectedComponents = (activeNodes, activeEdges, direction) => {
  const nodeIds = new Set(activeNodes.map((n) => n.id));
  const adjacency = new Map();
  activeNodes.forEach((n) => adjacency.set(n.id, new Set()));

  activeEdges.forEach((edge) => {
    if (nodeIds.has(edge.source) && nodeIds.has(edge.target)) {
      adjacency.get(edge.source).add(edge.target);
      adjacency.get(edge.target).add(edge.source);
    }
  });

  const visited = new Set();
  const components = [];

  for (const node of activeNodes) {
    if (visited.has(node.id)) continue;
    const queue = [node.id];
    const compNodeIds = [];
    visited.add(node.id);

    while (queue.length > 0) {
      const curr = queue.shift();
      compNodeIds.push(curr);
      for (const next of adjacency.get(curr) || []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }

    const compSet = new Set(compNodeIds);
    const compNodes = activeNodes.filter((n) => compSet.has(n.id));
    const compEdges = activeEdges.filter((e) => compSet.has(e.source) && compSet.has(e.target));
    components.push({ nodes: compNodes, edges: compEdges });
  }

  // Largest architecture clusters first; single isolated nodes last
  components.sort((a, b) => b.nodes.length - a.nodes.length);

  // Layout each component individually with Dagre
  const laidOutBoxes = components.map((comp) => {
    if (comp.nodes.length === 1) {
      return {
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        positions: new Map([[comp.nodes[0].id, { x: 0, y: 0 }]]),
      };
    }

    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({
      rankdir: direction,
      nodesep: 56,
      ranksep: 92,
      marginx: 16,
      marginy: 16,
    });

    comp.nodes.forEach((n) => g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT }));
    comp.edges.forEach((e) => {
      const weight = e.type === "calls" ? 3 : e.type === "imports" ? 2 : 1;
      g.setEdge(e.source, e.target, { minlen: 1, weight });
    });

    dagre.layout(g);

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const rawPos = new Map();

    comp.nodes.forEach((n) => {
      const pos = g.node(n.id);
      const x = (pos?.x ?? 0) - NODE_WIDTH / 2;
      const y = (pos?.y ?? 0) - NODE_HEIGHT / 2;
      rawPos.set(n.id, { x, y });
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + NODE_WIDTH);
      maxY = Math.max(maxY, y + NODE_HEIGHT);
    });

    const normPos = new Map();
    rawPos.forEach((pos, id) => {
      normPos.set(id, { x: pos.x - minX, y: pos.y - minY });
    });

    return {
      width: Math.max(NODE_WIDTH, maxX - minX),
      height: Math.max(NODE_HEIGHT, maxY - minY),
      positions: normPos,
    };
  });

  // Pack component bounding boxes into a balanced 2D grid (aspect ratio ~1.45)
  const totalArea = laidOutBoxes.reduce(
    (sum, b) => sum + (b.width + 64) * (b.height + 64),
    0
  );
  const maxBoxWidth = Math.max(...laidOutBoxes.map((b) => b.width), NODE_WIDTH);
  const targetRowWidth = Math.max(maxBoxWidth, Math.sqrt(totalArea * 1.45));

  const finalPositions = new Map();
  let cursorX = 0;
  let cursorY = 0;
  let rowHeight = 0;
  const GAP_X = 64;
  const GAP_Y = 72;

  for (const box of laidOutBoxes) {
    if (cursorX > 0 && cursorX + box.width > targetRowWidth) {
      cursorX = 0;
      cursorY += rowHeight + GAP_Y;
      rowHeight = 0;
    }

    box.positions.forEach((pos, id) => {
      finalPositions.set(id, {
        x: Math.round(cursorX + pos.x),
        y: Math.round(cursorY + pos.y),
      });
    });

    cursorX += box.width + GAP_X;
    rowHeight = Math.max(rowHeight, box.height);
  }

  return finalPositions;
};

/**
 * Transforms raw backend AST nodes & edges into an interactive, well-proportioned React Flow graph.
 */
export const transformGraphData = (
  rawNodes = [],
  rawEdges = [],
  direction = "TB",
  filterView = "all",
  options = {}
) => {
  if (!rawNodes || rawNodes.length === 0) {
    return { nodes: [], edges: [], enrichedNodes: [] };
  }

  const {
    collapsedFiles = new Set(),
    showContains = true,
    isDark = false,
  } = options;

  const enrichedNodes = enrichGraphSemantics(rawNodes, rawEdges);

  let activeNodes = [...enrichedNodes];
  let activeEdges = [...rawEdges];

  if (filterView === "calls") {
    activeEdges = rawEdges.filter((e) => e.type === "calls");
    activeNodes = enrichedNodes.filter((n) => n.type === "function" || n.type === "class");
  } else if (filterView === "modules") {
    activeEdges = rawEdges.filter((e) => e.type === "imports");
    activeNodes = enrichedNodes.filter((n) => n.type === "file");
  } else {
    // Filter out children of collapsed file modules
    if (collapsedFiles && collapsedFiles.size > 0) {
      activeNodes = activeNodes.filter(
        (n) => n.type === "file" || !collapsedFiles.has(n.parentFileId)
      );
    }
    if (!showContains) {
      activeEdges = activeEdges.filter((e) => e.type !== "contains");
    }
  }

  const visibleIdSet = new Set(activeNodes.map((n) => n.id));
  activeEdges = activeEdges.filter(
    (e) => visibleIdSet.has(e.source) && visibleIdSet.has(e.target)
  );

  // Use 2D island packing for clear readable viewport fit
  const positions = layoutConnectedComponents(activeNodes, activeEdges, direction);

  const callsColor = isDark ? "#38bdf8" : "#0284c7";
  const importsColor = isDark ? "#f59e0b" : "#d97706";
  const containsColor = isDark ? "rgba(100, 116, 139, 0.35)" : "rgba(100, 116, 139, 0.42)";

  const reactFlowEdges = activeEdges.map((edge) => {
    const isCalls = edge.type === "calls";
    const isImports = edge.type === "imports";
    const isContains = edge.type === "contains";

    let strokeColor = containsColor;
    let strokeDasharray = "3,3";
    let strokeWidth = 1.1;
    let markerEnd;
    let zIndex = 0;

    if (isCalls) {
      strokeColor = callsColor;
      strokeDasharray = "none";
      strokeWidth = 2.2;
      zIndex = 10;
      markerEnd = {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
        color: callsColor,
      };
    } else if (isImports) {
      strokeColor = importsColor;
      strokeDasharray = "5,4";
      strokeWidth = 1.9;
      zIndex = 8;
      markerEnd = {
        type: MarkerType.ArrowClosed,
        width: 13,
        height: 13,
        color: importsColor,
      };
    } else if (isContains) {
      strokeColor = containsColor;
      strokeDasharray = "2,3";
      strokeWidth = 1.1;
      zIndex = 0;
    }

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: "default",
      animated: isCalls,
      zIndex,
      markerEnd,
      style: {
        stroke: strokeColor,
        strokeWidth,
        strokeDasharray,
      },
      data: {
        type: edge.type,
      },
    };
  });

  const layoutedNodes = activeNodes.map((node) => ({
    id: node.id,
    type: node.type,
    position: positions.get(node.id) || { x: 0, y: 0 },
    data: {
      label: node.label,
      filePath: node.filePath,
      lineStart: node.lineStart,
      lineEnd: node.lineEnd,
      type: node.type,
      subtype: node.subtype,
      language: node.language,
      isAsync: node.isAsync,
      parentClass: node.parentClass,
      parentFileId: node.parentFileId,
      memberCount: node.memberCount,
      methodCount: node.methodCount,
      externalDeps: node.externalDeps,
      inDegree: node.inDegree,
      outDegree: node.outDegree,
      isHub: node.isHub,
      isUnused: node.isUnused,
      isCollapsed: collapsedFiles?.has(node.id) || false,
      direction,
      isDark,
    },
  }));

  return {
    nodes: layoutedNodes,
    edges: reactFlowEdges,
    enrichedNodes,
  };
};

export default transformGraphData;
