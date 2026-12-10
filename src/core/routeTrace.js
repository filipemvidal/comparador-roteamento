import { INFINITY_COST } from './constants.js';
import { edgeId, findEdge } from './graph.js';

/** @import { Graph, RouteTrace, RoutingTable } from './types.js' */

/**
 * Traça a rota fim-a-fim salto a salto consultando a tabela de roteamento de cada roteador.
 *
 * @param {{
 *   graph: Graph,
 *   getTable: (routerId: string) => RoutingTable,
 *   source: string,
 *   destination: string
 * }} params
 * @returns {RouteTrace}
 */
export function traceRoute({ graph, getTable, source, destination }) {
  if (!source || !destination) {
    return { status: 'unreachable', hops: [], cost: null };
  }

  const sourceTable = getTable(source);
  const sourceEntry = sourceTable.entries.find((e) => e.destination === destination);
  const reportedCost =
    sourceTable.entries.length === 0
      ? null
      : (sourceEntry?.cost ?? INFINITY_COST);

  const hops = [source];
  const visited = new Set([source]);
  let current = source;
  const maxHops = graph.nodes.length + 2;

  for (let step = 0; step < maxHops; step += 1) {
    if (current === destination) {
      return { status: 'ok', hops, cost: reportedCost };
    }

    const table = getTable(current);
    if (table.entries.length === 0) {
      return { status: 'no-table', hops, cost: reportedCost };
    }

    const entry = table.entries.find((e) => e.destination === destination);
    if (!entry || entry.nextHop === null || (table.algorithm === 'dv' && entry.cost >= INFINITY_COST)) {
      return { status: 'unreachable', hops, cost: reportedCost };
    }

    const link = findEdge(graph, edgeId(current, entry.nextHop));
    if (!link || !link.up) {
      return { status: 'link-down', hops, cost: reportedCost };
    }

    if (visited.has(entry.nextHop)) {
      hops.push(entry.nextHop);
      return { status: 'loop', hops, cost: reportedCost };
    }

    visited.add(entry.nextHop);
    hops.push(entry.nextHop);
    current = entry.nextHop;
  }

  return { status: 'loop', hops, cost: reportedCost };
}
