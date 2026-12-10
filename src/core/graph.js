import { MAX_EDGE_COST, MAX_ROUTERS, MIN_EDGE_COST } from './constants.js';

/** @import { Edge, Graph, Node } from './types.js' */

const ROUTER_ID_PATTERN = /^[A-Za-z0-9]+$/;

/**
 * Compara dois identificadores usando ordenação natural numérica (ex.: R2 < R10).
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function compareIds(a, b) {
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

/**
 * Gera o identificador canônico de um enlace não-direcionado (`menor-maior`).
 *
 * @param {string} a
 * @param {string} b
 * @returns {string}
 */
export function edgeId(a, b) {
  return compareIds(a, b) <= 0 ? `${a}-${b}` : `${b}-${a}`;
}

function validateRouterId(id) {
  if (typeof id !== 'string' || !ROUTER_ID_PATTERN.test(id)) {
    throw new Error(`ID de roteador inválido: "${String(id)}". Use apenas letras e números.`);
  }
}

function validateCost(cost) {
  if (!Number.isInteger(cost) || cost < MIN_EDGE_COST || cost > MAX_EDGE_COST) {
    throw new Error(
      `Custo do enlace inválido (${String(cost)}). Deve ser um inteiro entre ${MIN_EDGE_COST} e ${MAX_EDGE_COST}.`,
    );
  }
}

/**
 * Cria, valida e ordena um grafo não-direcionado imutável por convenção.
 *
 * @param {{ nodes: Node[], edges: Edge[] }} input
 * @returns {Graph}
 */
export function createGraph({ nodes = [], edges = [] }) {
  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    throw new Error('Estrutura de grafo inválida: nodes e edges devem ser listas.');
  }
  if (nodes.length > MAX_ROUTERS) {
    throw new Error(`Limite máximo de ${MAX_ROUTERS} roteadores excedido.`);
  }

  const nodeIds = new Set();
  const normalizedNodes = nodes.map((node) => {
    validateRouterId(node?.id);
    if (nodeIds.has(node.id)) {
      throw new Error(`Roteador duplicado: "${node.id}".`);
    }
    const x = Number(node?.position?.x);
    const y = Number(node?.position?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error(`Posição inválida para o roteador "${node.id}".`);
    }
    nodeIds.add(node.id);
    return {
      id: node.id,
      label: typeof node.label === 'string' && node.label.length > 0 ? node.label : node.id,
      position: { x, y },
    };
  });

  const seenEdgeIds = new Set();
  const normalizedEdges = edges.map((edge) => {
    const rawSource = edge?.source;
    const rawTarget = edge?.target;
    validateRouterId(rawSource);
    validateRouterId(rawTarget);
    if (!nodeIds.has(rawSource) || !nodeIds.has(rawTarget)) {
      throw new Error(`Enlace referencia roteador inexistente (${rawSource}–${rawTarget}).`);
    }
    if (rawSource === rawTarget) {
      throw new Error(`Laço não permitido no roteador "${rawSource}".`);
    }
    validateCost(edge?.cost);

    const [source, target] = compareIds(rawSource, rawTarget) <= 0
      ? [rawSource, rawTarget]
      : [rawTarget, rawSource];
    const id = edgeId(source, target);

    if (seenEdgeIds.has(id)) {
      throw new Error(`Enlace duplicado entre "${source}" e "${target}".`);
    }
    seenEdgeIds.add(id);

    return {
      id,
      source,
      target,
      cost: edge.cost,
      up: edge.up === undefined ? true : Boolean(edge.up),
    };
  });

  normalizedNodes.sort((a, b) => compareIds(a.id, b.id));
  normalizedEdges.sort((a, b) => compareIds(a.id, b.id));

  return { nodes: normalizedNodes, edges: normalizedEdges };
}

/**
 * Busca um enlace pelo ID no grafo.
 *
 * @param {Graph} graph
 * @param {string} id
 * @returns {Edge | null}
 */
export function findEdge(graph, id) {
  return graph.edges.find((edge) => edge.id === id) ?? null;
}

/**
 * Retorna os vizinhos com enlace ativo (`up: true`) de um roteador, ordenados por ID.
 *
 * @param {Graph} graph
 * @param {string} id
 * @returns {{ id: string, cost: number }[]}
 */
export function activeNeighbors(graph, id) {
  const neighbors = [];
  for (const edge of graph.edges) {
    if (!edge.up) continue;
    if (edge.source === id) {
      neighbors.push({ id: edge.target, cost: edge.cost });
    } else if (edge.target === id) {
      neighbors.push({ id: edge.source, cost: edge.cost });
    }
  }
  neighbors.sort((a, b) => compareIds(a.id, b.id));
  return neighbors;
}

/**
 * Retorna novo grafo com o custo de um enlace atualizado.
 *
 * @param {Graph} graph
 * @param {string} id
 * @param {number} cost
 * @returns {Graph}
 */
export function withEdgeCost(graph, id, cost) {
  validateCost(cost);
  if (!findEdge(graph, id)) {
    throw new Error(`Enlace "${id}" não encontrado.`);
  }
  return createGraph({
    nodes: graph.nodes,
    edges: graph.edges.map((edge) => (edge.id === id ? { ...edge, cost } : edge)),
  });
}

/**
 * Retorna novo grafo com o estado ativo/inativo de um enlace atualizado.
 *
 * @param {Graph} graph
 * @param {string} id
 * @param {boolean} up
 * @returns {Graph}
 */
export function withEdgeUp(graph, id, up) {
  if (!findEdge(graph, id)) {
    throw new Error(`Enlace "${id}" não encontrado.`);
  }
  return createGraph({
    nodes: graph.nodes,
    edges: graph.edges.map((edge) => (edge.id === id ? { ...edge, up: Boolean(up) } : edge)),
  });
}

/**
 * Retorna novo grafo com um roteador adicionado.
 *
 * @param {Graph} graph
 * @param {Node} node
 * @returns {Graph}
 */
export function withNodeAdded(graph, node) {
  if (graph.nodes.length >= MAX_ROUTERS) {
    throw new Error(`Limite máximo de ${MAX_ROUTERS} roteadores atingido.`);
  }
  return createGraph({
    nodes: [...graph.nodes, node],
    edges: graph.edges,
  });
}

/**
 * Retorna novo grafo sem o roteador informado e sem seus enlaces incidentes.
 *
 * @param {Graph} graph
 * @param {string} nodeId
 * @returns {Graph}
 */
export function withNodeRemoved(graph, nodeId) {
  if (!graph.nodes.some((node) => node.id === nodeId)) {
    throw new Error(`Roteador "${nodeId}" não encontrado.`);
  }
  return createGraph({
    nodes: graph.nodes.filter((node) => node.id !== nodeId),
    edges: graph.edges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
  });
}

/**
 * Retorna novo grafo com um enlace adicionado.
 *
 * @param {Graph} graph
 * @param {{ source: string, target: string, cost?: number, up?: boolean }} edgeInput
 * @returns {Graph}
 */
export function withEdgeAdded(graph, { source, target, cost = MIN_EDGE_COST, up = true }) {
  return createGraph({
    nodes: graph.nodes,
    edges: [...graph.edges, { id: edgeId(source, target), source, target, cost, up }],
  });
}

/**
 * Retorna novo grafo com um enlace removido.
 *
 * @param {Graph} graph
 * @param {string} id
 * @returns {Graph}
 */
export function withEdgeRemoved(graph, id) {
  if (!findEdge(graph, id)) {
    throw new Error(`Enlace "${id}" não encontrado.`);
  }
  return createGraph({
    nodes: graph.nodes,
    edges: graph.edges.filter((edge) => edge.id !== id),
  });
}

/**
 * Gera o menor ID no formato `R<n>` (n >= 1) ainda não utilizado no grafo.
 *
 * @param {Graph} graph
 * @returns {string}
 */
export function nextRouterId(graph) {
  const used = new Set(graph.nodes.map((node) => node.id));
  let index = 1;
  while (used.has(`R${index}`)) {
    index += 1;
  }
  return `R${index}`;
}
