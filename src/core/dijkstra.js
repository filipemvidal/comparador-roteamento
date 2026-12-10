import { compareIds } from './graph.js';

/** @import { LSA } from './types.js' */

/**
 * Constrói lista de adjacência bidirecional a partir de um LSDB usando verificação mútua (two-way check).
 * Uma aresta u–v só entra no grafo se o LSA de u listar v E o LSA de v listar u.
 *
 * @param {Object<string, LSA>} lsdb
 * @returns {Object<string, { id: string, cost: number }[]>}
 */
export function buildAdjacencyFromLsdb(lsdb) {
  const origins = Object.keys(lsdb).sort(compareIds);
  /** @type {Object<string, { id: string, cost: number }[]>} */
  const adjacency = {};

  for (const u of origins) {
    const lsaU = lsdb[u];
    const neighbors = [];
    for (const link of lsaU.links) {
      const v = link.neighbor;
      const lsaV = lsdb[v];
      if (!lsaV) continue;
      if (lsaV.links.some((other) => other.neighbor === u)) {
        neighbors.push({ id: v, cost: link.cost });
      }
    }
    neighbors.sort((a, b) => compareIds(a.id, b.id));
    adjacency[u] = neighbors;
  }

  return adjacency;
}

/**
 * Executa o algoritmo de Dijkstra a partir de `source` sobre a lista de adjacência.
 * Desempata distâncias iguais pelo menor ID de próximo salto (`firstHop`).
 *
 * @param {Object<string, { id: string, cost: number }[]>} adjacency
 * @param {string} source
 * @returns {{
 *   dist: Object<string, number>,
 *   firstHop: Object<string, string | null>,
 *   prev: Object<string, string | null>,
 *   order: string[]
 * }}
 */
export function dijkstra(adjacency, source) {
  const nodes = Object.keys(adjacency).sort(compareIds);
  /** @type {Object<string, number>} */
  const dist = {};
  /** @type {Object<string, string | null>} */
  const firstHop = {};
  /** @type {Object<string, string | null>} */
  const prev = {};
  /** @type {string[]} */
  const order = [];

  if (!Object.hasOwn(adjacency, source)) {
    return { dist, firstHop, prev, order };
  }

  for (const id of nodes) {
    dist[id] = Infinity;
    firstHop[id] = null;
    prev[id] = null;
  }
  dist[source] = 0;

  const visited = new Set();

  while (true) {
    let u = null;
    for (const candidate of nodes) {
      if (visited.has(candidate) || !Number.isFinite(dist[candidate])) continue;
      if (
        u === null ||
        dist[candidate] < dist[u] ||
        (dist[candidate] === dist[u] && compareIds(candidate, u) < 0)
      ) {
        u = candidate;
      }
    }

    if (u === null) break;

    visited.add(u);
    order.push(u);

    for (const edge of adjacency[u] ?? []) {
      const v = edge.id;
      if (visited.has(v)) continue;
      const newDist = dist[u] + edge.cost;
      const newFirstHop = u === source ? v : firstHop[u];

      if (
        newDist < dist[v] ||
        (newDist === dist[v] &&
          firstHop[v] !== null &&
          newFirstHop !== null &&
          compareIds(newFirstHop, firstHop[v]) < 0)
      ) {
        dist[v] = newDist;
        firstHop[v] = newFirstHop;
        prev[v] = u;
      }
    }
  }

  return { dist, firstHop, prev, order };
}
