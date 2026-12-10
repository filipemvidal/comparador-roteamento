import { INFINITY_COST } from './constants.js';
import { buildAdjacencyFromLsdb, dijkstra } from './dijkstra.js';
import { activeNeighbors, compareIds, findEdge } from './graph.js';

/** @import { FloodItem, Graph, LSA, LSRouterState, LSState, RoutingTable, SimulationStep, TopologyChange, Transmission } from './types.js' */

function buildOwnLsa(graph, routerId, seq) {
  const links = activeNeighbors(graph, routerId).map((nb) => ({
    neighbor: nb.id,
    cost: nb.cost,
  }));
  return { origin: routerId, seq, links };
}

function compareFloodItems(a, b) {
  return (
    compareIds(a.at, b.at) ||
    compareIds(a.lsaOrigin, b.lsaOrigin) ||
    compareIds(a.only ?? '', b.only ?? '') ||
    compareIds(a.exclude ?? '', b.exclude ?? '')
  );
}

function tablesDiffer(prevTable, nextTable, routerIds) {
  if (!prevTable) return true;
  for (const dest of routerIds) {
    const a = prevTable[dest];
    const b = nextTable[dest];
    if (!a || !b || a.cost !== b.cost || a.nextHop !== b.nextHop) {
      return true;
    }
  }
  return false;
}

/**
 * Inicializa o estado do algoritmo Estado de Enlace no passo 0 (cada nó gera seu LSA seq=1).
 *
 * @param {Graph} graph
 * @returns {LSState}
 */
export function initLinkState(graph) {
  /** @type {Object<string, LSRouterState>} */
  const routers = {};
  /** @type {FloodItem[]} */
  const pending = [];

  for (const node of graph.nodes) {
    const lsa = buildOwnLsa(graph, node.id, 1);
    routers[node.id] = {
      lsdb: { [node.id]: lsa },
      seqOwn: 1,
      spt: null,
      table: null,
    };
    pending.push({ at: node.id, lsaOrigin: node.id, exclude: null, only: null });
  }

  pending.sort(compareFloodItems);

  return {
    routers,
    pending,
    phase: 'flooding',
    stepIndex: 0,
    epoch: { steps: 0, messages: 0 },
    totals: { steps: 0, messages: 0 },
  };
}

/**
 * Verifica se o algoritmo Estado de Enlace já concluiu inundação e cálculo SPF.
 *
 * @param {LSState} state
 * @returns {boolean}
 */
export function isLinkStateConverged(state) {
  return state.phase === 'converged';
}

/**
 * Executa um passo discreto do Estado de Enlace:
 * uma rodada de inundação de LSAs ou o passo paralelo de cálculo SPF (Dijkstra).
 *
 * @param {LSState} state
 * @param {Graph} graph
 * @returns {{ state: LSState, step: SimulationStep | null }}
 */
export function stepLinkState(state, graph) {
  if (state.phase === 'converged') {
    return { state, step: null };
  }

  /** @type {LSState} */
  const next = structuredClone(state);
  const routerIds = graph.nodes.map((node) => node.id).sort(compareIds);

  if (state.phase === 'flooding') {
    const sortedPending = [...state.pending].sort(compareFloodItems);
    /** @type {{ from: string, to: string, lsa: LSA }[]} */
    const arrivals = [];

    for (const item of sortedPending) {
      const lsa = state.routers[item.at]?.lsdb?.[item.lsaOrigin];
      if (!lsa) continue;

      for (const nb of activeNeighbors(graph, item.at)) {
        if (item.only !== null && nb.id !== item.only) continue;
        if (item.exclude !== null && nb.id === item.exclude) continue;
        arrivals.push({
          from: item.at,
          to: nb.id,
          lsa: structuredClone(lsa),
        });
      }
    }

    arrivals.sort(
      (a, b) =>
        compareIds(a.to, b.to) ||
        compareIds(a.from, b.from) ||
        compareIds(a.lsa.origin, b.lsa.origin),
    );

    const changedSet = new Set();
    /** @type {Map<string, FloodItem>} */
    const nextPendingMap = new Map();
    /** @type {Transmission[]} */
    const transmissions = [];

    for (const arrival of arrivals) {
      const existing = next.routers[arrival.to].lsdb[arrival.lsa.origin];
      const accepted = !existing || arrival.lsa.seq > existing.seq;

      transmissions.push({
        from: arrival.from,
        to: arrival.to,
        kind: 'lsa',
        lsaOrigin: arrival.lsa.origin,
        accepted,
      });

      if (accepted) {
        next.routers[arrival.to].lsdb[arrival.lsa.origin] = structuredClone(arrival.lsa);
        changedSet.add(arrival.to);
        const key = `${arrival.to}|${arrival.lsa.origin}`;
        nextPendingMap.set(key, {
          at: arrival.to,
          lsaOrigin: arrival.lsa.origin,
          exclude: arrival.from,
          only: null,
        });
      }
    }

    transmissions.sort(
      (a, b) =>
        compareIds(a.from, b.from) ||
        compareIds(a.to, b.to) ||
        compareIds(a.lsaOrigin ?? '', b.lsaOrigin ?? ''),
    );

    next.pending = [...nextPendingMap.values()].sort(compareFloodItems);
    if (next.pending.length === 0) {
      next.phase = 'spf';
    }

    const msgCount = transmissions.length;
    next.stepIndex += 1;
    next.epoch.steps += 1;
    next.epoch.messages += msgCount;
    next.totals.steps += 1;
    next.totals.messages += msgCount;

    const changedRouters = [...changedSet].sort(compareIds);
    const acceptedCount = transmissions.filter((t) => t.accepted).length;
    const droppedCount = msgCount - acceptedCount;

    const suffix = next.phase === 'spf' ? ' Inundação concluída (próximo passo: SPF).' : '';
    /** @type {SimulationStep} */
    const step = {
      algorithm: 'ls',
      index: next.stepIndex,
      phase: 'ls-flood',
      messages: msgCount,
      transmissions,
      changedRouters,
      converged: false,
      description: `LS inundação ${next.stepIndex}: ${msgCount} ${msgCount === 1 ? 'LSA enviado' : 'LSAs enviados'} (${acceptedCount} ${acceptedCount === 1 ? 'aceito' : 'aceitos'}, ${droppedCount} ${droppedCount === 1 ? 'duplicata' : 'duplicatas'}).${suffix}`,
    };

    return { state: next, step };
  }

  // Fase 'spf': todos os roteadores executam Dijkstra em paralelo (0 mensagens)
  const changedRouters = [];
  for (const id of routerIds) {
    const adjacency = buildAdjacencyFromLsdb(next.routers[id].lsdb);
    const spt = dijkstra(adjacency, id);
    const newTable = {};

    for (const dest of routerIds) {
      if (dest === id) {
        newTable[dest] = { cost: 0, nextHop: id };
      } else if (Number.isFinite(spt.dist[dest])) {
        newTable[dest] = { cost: spt.dist[dest], nextHop: spt.firstHop[dest] };
      } else {
        newTable[dest] = { cost: INFINITY_COST, nextHop: null };
      }
    }

    if (tablesDiffer(state.routers[id].table, newTable, routerIds)) {
      changedRouters.push(id);
    }

    next.routers[id].spt = spt;
    next.routers[id].table = newTable;
  }

  next.phase = 'converged';
  next.stepIndex += 1;
  next.epoch.steps += 1;
  next.totals.steps += 1;

  /** @type {SimulationStep} */
  const step = {
    algorithm: 'ls',
    index: next.stepIndex,
    phase: 'ls-spf',
    messages: 0,
    transmissions: [],
    changedRouters,
    converged: true,
    description: `LS passo ${next.stepIndex}: cálculo SPF (Dijkstra) concluído em todos os roteadores (0 mensagens).`,
  };

  return { state: next, step };
}

/**
 * Aplica evento de alteração de enlace (custo, queda ou reativação) ao estado LS atual.
 * Gera novos LSAs nos endpoints (`seq + 1`) e reinicia a fase de inundação.
 *
 * @param {LSState} state
 * @param {Graph} graph
 * @param {TopologyChange} change
 * @returns {LSState}
 */
export function applyChangeLinkState(state, graph, change) {
  const edge = findEdge(graph, change.edgeId);
  if (!edge) {
    throw new Error(`Enlace "${change.edgeId}" não encontrado para atualizar LS.`);
  }

  /** @type {LSState} */
  const next = structuredClone(state);
  next.epoch = { steps: 0, messages: 0 };

  const endpoints = [edge.source, edge.target].sort(compareIds);
  for (const endpoint of endpoints) {
    const router = next.routers[endpoint];
    router.seqOwn += 1;
    router.lsdb[endpoint] = buildOwnLsa(graph, endpoint, router.seqOwn);
    next.pending = next.pending.filter(
      (item) => !(item.at === endpoint && item.lsaOrigin === endpoint),
    );
    next.pending.push({
      at: endpoint,
      lsaOrigin: endpoint,
      exclude: null,
      only: null,
    });
  }

  if (change.type === 'up') {
    const pairs = [
      [edge.source, edge.target],
      [edge.target, edge.source],
    ];
    for (const [self, other] of pairs) {
      const origins = Object.keys(next.routers[self].lsdb).sort(compareIds);
      for (const origin of origins) {
        if (origin === self) continue;
        const alreadyScheduled = next.pending.some(
          (item) =>
            item.at === self && item.lsaOrigin === origin && item.only === other,
        );
        if (!alreadyScheduled) {
          next.pending.push({
            at: self,
            lsaOrigin: origin,
            exclude: null,
            only: other,
          });
        }
      }
    }
  }

  next.pending.sort(compareFloodItems);
  next.phase = 'flooding';
  return next;
}

/**
 * Retorna a tabela de roteamento formatada de um roteador no Estado de Enlace.
 * Antes do primeiro SPF, retorna `entries: []`.
 *
 * @param {LSState} state
 * @param {string} routerId
 * @returns {RoutingTable}
 */
export function getLinkStateTable(state, routerId) {
  const router = state.routers[routerId];
  if (!router || router.table === null) {
    return { owner: routerId, algorithm: 'ls', entries: [] };
  }

  const entries = Object.keys(router.table)
    .sort(compareIds)
    .map((destination) => ({
      destination,
      cost: router.table[destination].cost,
      nextHop: router.table[destination].nextHop,
    }));

  return { owner: routerId, algorithm: 'ls', entries };
}
