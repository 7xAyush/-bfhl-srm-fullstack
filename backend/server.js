const PORT = process.env.PORT || 3000;

const IDENTITY = {
  user_id: "ayushrai_07122004",
  email_id: "ar8906@srmist.edu.in",
  college_roll_number: "RA2311003011893",
};

const EDGE_PATTERN = /^[A-Z]->[A-Z]$/;

function normalizeEntry(value) {
  return typeof value === "string" ? value.trim() : "";
}

function buildNestedTree(node, childrenMap) {
  const nestedChildren = {};
  const children = childrenMap.get(node) || [];

  for (const child of children) {
    nestedChildren[child] = buildNestedTree(child, childrenMap);
  }

  return nestedChildren;
}

function calculateDepth(node, childrenMap) {
  const children = childrenMap.get(node) || [];

  if (children.length === 0) {
    return 1;
  }

  let deepestChild = 0;
  for (const child of children) {
    deepestChild = Math.max(deepestChild, calculateDepth(child, childrenMap));
  }

  return deepestChild + 1;
}

function detectCycle(root, childrenMap, groupNodes) {
  const visiting = new Set();
  const visited = new Set();

  function walk(node) {
    if (visiting.has(node)) {
      return true;
    }

    if (visited.has(node)) {
      return false;
    }

    visiting.add(node);

    for (const child of childrenMap.get(node) || []) {
      if (!groupNodes.has(child)) {
        continue;
      }

      if (walk(child)) {
        return true;
      }
    }

    visiting.delete(node);
    visited.add(node);
    return false;
  }

  for (const node of groupNodes) {
    if (walk(node)) {
      return true;
    }
  }

  return false;
}

function getConnectedGroups(nodes, adjacency, orderedNodes) {
  const visited = new Set();
  const groups = [];
  const traversalOrder = [
    ...orderedNodes.filter((node) => nodes.has(node)),
    ...[...nodes].sort().filter((node) => !orderedNodes.includes(node)),
  ];

  for (const start of traversalOrder) {
    if (visited.has(start)) {
      continue;
    }

    const stack = [start];
    const group = new Set();
    visited.add(start);

    while (stack.length > 0) {
      const current = stack.pop();
      group.add(current);

      for (const neighbor of adjacency.get(current) || []) {
        if (visited.has(neighbor)) {
          continue;
        }

        visited.add(neighbor);
        stack.push(neighbor);
      }
    }

    groups.push(group);
  }

  return groups;
}

function processHierarchy(rawData) {
  const invalidEntries = [];
  const duplicateEdges = [];
  const duplicateTracker = new Set();
  const seenEdges = new Set();
  const parentByChild = new Map();
  const acceptedEdges = [];
  const allNodes = new Set();
  const nodeEncounterOrder = [];

  function trackNode(node) {
    if (!allNodes.has(node)) {
      nodeEncounterOrder.push(node);
    }
    allNodes.add(node);
  }

  for (const rawEntry of rawData) {
    const entry = normalizeEntry(rawEntry);

    if (!EDGE_PATTERN.test(entry)) {
      invalidEntries.push(entry);
      continue;
    }

    const [parent, child] = entry.split("->");

    if (parent === child) {
      invalidEntries.push(entry);
      continue;
    }

    if (seenEdges.has(entry)) {
      if (!duplicateTracker.has(entry)) {
        duplicateEdges.push(entry);
        duplicateTracker.add(entry);
      }
      continue;
    }

    seenEdges.add(entry);

    if (parentByChild.has(child)) {
      continue;
    }

    parentByChild.set(child, parent);
    acceptedEdges.push([parent, child]);
    trackNode(parent);
    trackNode(child);
  }

  const childrenMap = new Map();
  const undirectedAdjacency = new Map();

  function ensureMapEntry(map, key) {
    if (!map.has(key)) {
      map.set(key, []);
    }
  }

  for (const node of allNodes) {
    ensureMapEntry(childrenMap, node);
    ensureMapEntry(undirectedAdjacency, node);
  }

  for (const [parent, child] of acceptedEdges) {
    childrenMap.get(parent).push(child);
    undirectedAdjacency.get(parent).push(child);
    undirectedAdjacency.get(child).push(parent);
  }

  for (const children of childrenMap.values()) {
    children.sort();
  }

  for (const neighbors of undirectedAdjacency.values()) {
    neighbors.sort();
  }

  const childNodes = new Set(parentByChild.keys());
  const groups = getConnectedGroups(allNodes, undirectedAdjacency, nodeEncounterOrder);
  const hierarchies = [];

  let totalTrees = 0;
  let totalCycles = 0;
  let largestTreeRoot = "";
  let largestDepth = 0;

  for (const group of groups) {
    const nodesInGroup = [...group].sort();
    const roots = nodesInGroup.filter((node) => !childNodes.has(node));
    const root = roots.length > 0 ? roots[0] : nodesInGroup[0];
    const hasCycle = detectCycle(root, childrenMap, group);

    if (hasCycle) {
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true,
      });
      totalCycles += 1;
      continue;
    }

    const tree = {
      [root]: buildNestedTree(root, childrenMap),
    };
    const depth = calculateDepth(root, childrenMap);

    hierarchies.push({
      root,
      tree,
      depth,
    });

    totalTrees += 1;

    if (
      depth > largestDepth ||
      (depth === largestDepth && (largestTreeRoot === "" || root < largestTreeRoot))
    ) {
      largestDepth = depth;
      largestTreeRoot = root;
    }
  }

  return {
    ...IDENTITY,
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot,
    },
  };
}

function createServer() {
  const express = require("express");
  const cors = require("cors");
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/", (_req, res) => {
    res.json({
      success: true,
      message: "BFHL API is running.",
      available_routes: ["GET /", "GET /health", "POST /bfhl"],
    });
  });

  app.get("/health", (_req, res) => {
    res.json({
      success: true,
      status: "ok",
    });
  });

  app.post("/bfhl", (req, res) => {
    const { data } = req.body || {};

    if (!Array.isArray(data)) {
      return res.status(400).json({
        success: false,
        message: "Request body must contain a 'data' array.",
      });
    }

    return res.status(200).json(processHierarchy(data));
  });

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  });

  return app;
}

if (require.main === module) {
  const app = createServer();
  app.listen(PORT, () => {
    console.log(`BFHL backend listening on port ${PORT}`);
  });
}

module.exports = {
  createServer,
  processHierarchy,
};
