import { INFINITY_COST } from './constants.js';
import { activeNeighbors, compareIds, findEdge } from './graph.js';

/** @import { DVRouterState, DVState, Graph, RoutingTable, SimulationStep, TopologyChange } from './types.js' */

/**
 * Recomputa a tabela de roteamento de um roteador a partir dos vetores armazenados dos vizinhos.
 *
 * @param {Graph} graph
 * @param {DVRouterState} routerState
 * @param {string} routerId
 * @returns {{ table: Object<string, { cost: number, nextHop: string | null }>, changed: boolean }}
 */
function recomputeRouter(graph, routerState, routerId) {
  const neighbors = activeNeighbors(graph, routerId);
  const newTable = {};
  let changed = false;

  for (const node of graph.nodes) {
    const dest = node.id;
    let nextEntry;
    if (dest === routerId) {
      nextEntry = { cost: 0, nextHop: routerId };
    } else {
      let best = { cost: INFINITY_COST, nextHop: null };
      for (const neighbor of neighbors) {
        const vectorCost =
          dest === neighbor.id
            ? 0
            : (routerState.neighborVectors[neighbor.id]?.[dest] ?? INFINITY_COST);
        const total = Math.min(INFINITY_COST, neighbor.cost + vectorCost);
        if (total < best.cost) {
          best = { cost: total, nextHop: neighbor.id };
        }
      }
      nextEntry = best;
    }

    const prevEntry = routerState.table[dest];
    if (
      !prevEntry ||
      prevEntry.cost !== nextEntry.cost ||
      prevEntry.nextHop !== nextEntry.nextHop
    ) {
      changed = true;
    }
    newTable[dest] = nextEntry;
  }

  return { table: newTable, changed };
}

/**
 * Inicializa o estado do algoritmo Vetor de Distância no passo 0 (sem mensagens trocadas).
 *
 * @param {Graph} graph
 * @returns {DVState}
 */
export function initDistanceVector(graph) {
  /** @type {Object<string, DVRouterState>} */
  const routers = {};

  for (const node of graph.nodes) {
    const baseState = { table: {}, neighborVectors: {}, dirty: true };
    const { table } = recomputeRouter(graph, baseState, node.id);
    routers[node.id] = {
      table,
      neighborVectors: {},
      dirty: true,
    };
  }

  return {
    routers,
    stepIndex: 0,
    epoch: { steps: 0, messages: 0 },
    totals: { steps: 0, messages: 0 },
  };
}

/**
 * Verifica se o algoritmo Vetor de Distância já convergiu (nenhum roteador sujo).
 *
 * @param {DVState} state
 * @returns {boolean}
 */
export function isDistanceVectorConverged(state) {
  return !Object.values(state.routers).some((router) => router.dirty);
}

/**
 * Executa uma rodada discreta síncrona de Vetor de Distância com triggered updates.
 *
 * @param {DVState} state
 * @param {Graph} graph
 * @returns {{ state: DVState, step: SimulationStep | null }}
 */
export function stepDistanceVector(state, graph) {
  const routerIds = graph.nodes.map((node) => node.id).sort(compareIds);
  const senders = routerIds.filter((id) => state.routers[id]?.dirty);

  if (senders.length === 0) {
    return { state, step: null };
  }

  /** @type {DVState} */
  const next = structuredClone(state);
  const snapshots = {};

  for (const senderId of senders) {
    const costVector = {};
    for (const dest of routerIds) {
      costVector[dest] = state.routers[senderId].table[dest]?.cost ?? INFINITY_COST;
    }
    snapshots[senderId] = costVector;
  }

  for (const id of routerIds) {
    next.routers[id].dirty = false;
  }

  /** @type {import('./types.js').Transmission[]} */
  const transmissions = [];
  const receivers = new Set();

  for (const senderId of senders) {
    for (const neighbor of activeNeighbors(graph, senderId)) {
      transmissions.push({ from: senderId, to: neighbor.id, kind: 'vector' });
      next.routers[neighbor.id].neighborVectors[senderId] = structuredClone(
        snapshots[senderId],
      );
      receivers.add(neighbor.id);
    }
  }

  transmissions.sort((a, b) => compareIds(a.from, b.from) || compareIds(a.to, b.to));

  const changedRouters = [];
  for (const receiverId of [...receivers].sort(compareIds)) {
    const { table, changed } = recomputeRouter(graph, next.routers[receiverId], receiverId);
    next.routers[receiverId].table = table;
    if (changed) {
      next.routers[receiverId].dirty = true;
      changedRouters.push(receiverId);
    }
  }

  const msgCount = transmissions.length;
  next.stepIndex += 1;
  next.epoch.steps += 1;
  next.epoch.messages += msgCount;
  next.totals.steps += 1;
  next.totals.messages += msgCount;

  const converged = isDistanceVectorConverged(next);
  const senderLabel = senders.join(', ');
  const msgLabel = msgCount === 1 ? '1 vetor' : `${msgCount} vetores`;
  const changedLabel =
    changedRouters.length === 0
      ? 'nenhuma tabela mudou (convergido)'
      : `${changedRouters.length} ${changedRouters.length === 1 ? 'tabela mudou' : 'tabelas mudaram'} (${changedRouters.join(', ')})`;

  /** @type {SimulationStep} */
  const step = {
    algorithm: 'dv',
    index: next.stepIndex,
    phase: 'dv-round',
    messages: msgCount,
    transmissions,
    changedRouters,
    converged,
    description: `DV rodada ${next.stepIndex}: ${senderLabel} ${senders.length === 1 ? 'enviou' : 'enviaram'} ${msgLabel}; ${changedLabel}.`,
  };

  return { state: next, step };
}

/**
 * Aplica um evento de alteração em enlace (custo, queda ou reativação) ao estado DV atual.
 * O grafo passado já deve refletir a alteração.
 *
 * @param {DVState} state
 * @param {Graph} graph
 * @param {TopologyChange} change
 * @returns {DVState}
 */
export function applyChangeDistanceVector(state, graph, change) {
  const edge = findEdge(graph, change.edgeId);
  if (!edge) {
    throw new Error(`Enlace "${change.edgeId}" não encontrado para atualizar DV.`);
  }

  /** @type {DVState} */
  const next = structuredClone(state);
  next.epoch = { steps: 0, messages: 0 };

  const endpoints = [edge.source, edge.target].sort(compareIds);
  if (change.type === 'down') {
    delete next.routers[edge.source].neighborVectors[edge.target];
    delete next.routers[edge.target].neighborVectors[edge.source];
  }

  for (const endpoint of endpoints) {
    const { table, changed } = recomputeRouter(graph, next.routers[endpoint], endpoint);
    next.routers[endpoint].table = table;
    if (change.type === 'up' || changed) {
      next.routers[endpoint].dirty = true;
    }
  }

  return next;
}

/**
 * Retorna a tabela de roteamento formatada de um roteador no Vetor de Distância.
 *
 * @param {DVState} state
 * @param {string} routerId
 * @returns {RoutingTable}
 */
export function getDistanceVectorTable(state, routerId) {
  const router = state.routers[routerId];
  if (!router) {
    return { owner: routerId, algorithm: 'dv', entries: [] };
  }

  const entries = Object.keys(router.table)
    .sort(compareIds)
    .map((destination) => ({
      destination,
      cost: router.table[destination].cost,
      nextHop: router.table[destination].nextHop,
    }));

  return { owner: routerId, algorithm: 'dv', entries };
}
