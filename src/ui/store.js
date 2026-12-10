import { MAX_STEPS_PER_RUN } from '../core/constants.js';
import { getDistanceVectorTable } from '../core/distanceVector.js';
import {
  compareIds,
  createGraph,
  findEdge,
  nextRouterId,
  withEdgeAdded,
  withEdgeCost,
  withEdgeRemoved,
  withEdgeUp,
  withNodeAdded,
  withNodeRemoved,
} from '../core/graph.js';
import { getLinkStateTable } from '../core/linkState.js';
import { traceRoute } from '../core/routeTrace.js';
import {
  applyEdgeChange,
  createSimulation,
  runToConvergence,
  stepSimulation,
} from '../core/simulation.js';
import { getTopology } from '../data/topologies.js';

function computeRoutes(simulation, source, destination) {
  if (!source || !destination) {
    const empty = { status: 'unreachable', hops: [], cost: null };
    return { dv: empty, ls: empty };
  }
  return {
    dv: traceRoute({
      graph: simulation.graph,
      getTable: (id) => getDistanceVectorTable(simulation.dv, id),
      source,
      destination,
    }),
    ls: traceRoute({
      graph: simulation.graph,
      getTable: (id) => getLinkStateTable(simulation.ls, id),
      source,
      destination,
    }),
  };
}

function defaultRouteEndpoints(graph) {
  const ids = graph.nodes.map((n) => n.id).sort(compareIds);
  if (ids.length === 0) return { source: '', destination: '' };
  if (ids.length === 1) return { source: ids[0], destination: ids[0] };
  return { source: ids[0], destination: ids[ids.length - 1] };
}

function snapshotTables(simulation) {
  const dv = {};
  const ls = {};
  for (const node of simulation.graph.nodes) {
    dv[node.id] = getDistanceVectorTable(simulation.dv, node.id).entries;
    ls[node.id] = getLinkStateTable(simulation.ls, node.id).entries;
  }
  return { dv, ls };
}

/**
 * Cria o store reativo da sessão (apenas em memória).
 * @param {string} [initialTopologyId='ospf7']
 */
export function createStore(initialTopologyId = 'ospf7') {
  const listeners = new Set();
  let autoRunTimer = null;

  const topo = getTopology(initialTopologyId);
  const initialGraph = createGraph({ nodes: topo.nodes, edges: topo.edges });
  const initialSim = createSimulation(initialGraph);
  const initialEndpoints = defaultRouteEndpoints(initialGraph);

  let state = {
    topologyId: topo.id,
    topology: topo,
    topologyLoadId: 1,
    graph: initialGraph,
    simulation: initialSim,
    previousTables: snapshotTables(initialSim),
    selectedRouterId: initialEndpoints.source || null,
    selectedEdgeId: null,
    routeSource: initialEndpoints.source,
    routeDestination: initialEndpoints.destination,
    routes: computeRoutes(initialSim, initialEndpoints.source, initialEndpoints.destination),
    mode: 'select', // 'select' | 'add-node' | 'add-edge' | 'remove'
    pendingEdgeSource: null,
    autoRunning: false,
    speedMs: 400,
    animFilter: 'both', // 'both' | 'dv' | 'ls'
    stepTick: 0,
    notice: null, // { type: 'info' | 'error', text: string } | null
  };

  function notify() {
    for (const fn of listeners) {
      fn(state);
    }
  }

  function stopAutoRun() {
    if (autoRunTimer !== null) {
      clearTimeout(autoRunTimer);
      autoRunTimer = null;
    }
    state.autoRunning = false;
  }

  function scheduleNextTick() {
    if (!state.autoRunning) return;
    if (state.simulation.status === 'converged') {
      stopAutoRun();
      notify();
      return;
    }
    autoRunTimer = setTimeout(() => {
      autoRunTimer = null;
      if (!state.autoRunning) return;
      executeOneStep();
      if (state.simulation.status === 'converged') {
        stopAutoRun();
        notify();
      } else {
        scheduleNextTick();
      }
    }, state.speedMs);
  }

  function executeOneStep() {
    if (state.simulation.status === 'converged') return;
    const prevTables = snapshotTables(state.simulation);
    const nextSim = stepSimulation(state.simulation);
    state = {
      ...state,
      previousTables: prevTables,
      simulation: nextSim,
      routes: computeRoutes(nextSim, state.routeSource, state.routeDestination),
      stepTick: state.stepTick + 1,
      notice: null,
    };
    notify();
  }

  function resetWithGraph(newGraph, notice = null, bumpTopologyLoad = false) {
    stopAutoRun();
    const nextSim = createSimulation(newGraph);
    const nodeIds = new Set(newGraph.nodes.map((n) => n.id));
    const defaults = defaultRouteEndpoints(newGraph);
    const routeSource = nodeIds.has(state.routeSource) ? state.routeSource : defaults.source;
    const routeDestination = nodeIds.has(state.routeDestination)
      ? state.routeDestination
      : defaults.destination;
    const selectedRouterId = nodeIds.has(state.selectedRouterId) ? state.selectedRouterId : null;
    const selectedEdgeId = findEdge(newGraph, state.selectedEdgeId)
      ? state.selectedEdgeId
      : null;

    state = {
      ...state,
      topologyLoadId: bumpTopologyLoad ? state.topologyLoadId + 1 : state.topologyLoadId,
      graph: newGraph,
      simulation: nextSim,
      previousTables: snapshotTables(nextSim),
      selectedRouterId,
      selectedEdgeId,
      routeSource,
      routeDestination,
      routes: computeRoutes(nextSim, routeSource, routeDestination),
      pendingEdgeSource: null,
      notice,
    };
    notify();
  }

  return {
    getState() {
      return state;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    loadTopology(topologyId) {
      stopAutoRun();
      const nextTopo = getTopology(topologyId);
      const graph = createGraph({ nodes: nextTopo.nodes, edges: nextTopo.edges });
      const sim = createSimulation(graph);
      const defaults = defaultRouteEndpoints(graph);
      state = {
        ...state,
        topologyId: nextTopo.id,
        topology: nextTopo,
        topologyLoadId: state.topologyLoadId + 1,
        graph,
        simulation: sim,
        previousTables: snapshotTables(sim),
        selectedRouterId: defaults.source || null,
        selectedEdgeId: null,
        routeSource: defaults.source,
        routeDestination: defaults.destination,
        routes: computeRoutes(sim, defaults.source, defaults.destination),
        mode: 'select',
        pendingEdgeSource: null,
        notice: null,
      };
      notify();
    },

    step() {
      if (state.autoRunning) return;
      executeOneStep();
    },

    toggleRunAll() {
      if (state.autoRunning) {
        stopAutoRun();
        notify();
        return;
      }
      if (state.simulation.status === 'converged') return;

      if (state.speedMs === 0) {
        const prevTables = snapshotTables(state.simulation);
        const { simulation: nextSim, stepsExecuted, limitReached } = runToConvergence(
          state.simulation,
          MAX_STEPS_PER_RUN,
        );
        state = {
          ...state,
          previousTables: prevTables,
          simulation: nextSim,
          routes: computeRoutes(nextSim, state.routeSource, state.routeDestination),
          stepTick: stepsExecuted > 0 ? state.stepTick + 1 : state.stepTick,
          notice: limitReached
            ? {
                type: 'error',
                text: `Limite de ${MAX_STEPS_PER_RUN} passos atingido antes da convergência total.`,
              }
            : null,
        };
        notify();
        return;
      }

      state = { ...state, autoRunning: true, notice: null };
      notify();
      executeOneStep();
      if (state.simulation.status === 'converged') {
        stopAutoRun();
        notify();
      } else {
        scheduleNextTick();
      }
    },

    pause() {
      stopAutoRun();
      notify();
    },

    reset() {
      resetWithGraph(state.graph, null, false);
    },

    setSpeed(speedMs) {
      state = { ...state, speedMs: Number(speedMs) };
      notify();
    },

    setAnimFilter(animFilter) {
      state = { ...state, animFilter };
      notify();
    },

    setMode(mode) {
      state = { ...state, mode, pendingEdgeSource: null, notice: null };
      notify();
    },

    selectRouter(id) {
      state = {
        ...state,
        selectedRouterId: id,
        selectedEdgeId: null,
        pendingEdgeSource: null,
      };
      notify();
    },

    selectEdge(id) {
      state = {
        ...state,
        selectedEdgeId: id,
        pendingEdgeSource: null,
      };
      notify();
    },

    clearSelection() {
      state = {
        ...state,
        selectedRouterId: null,
        selectedEdgeId: null,
        pendingEdgeSource: null,
      };
      notify();
    },

    setRoute(source, destination) {
      state = {
        ...state,
        routeSource: source,
        routeDestination: destination,
        routes: computeRoutes(state.simulation, source, destination),
      };
      notify();
    },

    editEdgeCost(edgeId, cost) {
      try {
        const nextGraph = withEdgeCost(state.graph, edgeId, cost);
        const nextSim = applyEdgeChange(state.simulation, nextGraph, {
          type: 'cost',
          edgeId,
          cost,
        });
        state = {
          ...state,
          graph: nextGraph,
          simulation: nextSim,
          previousTables: snapshotTables(nextSim),
          routes: computeRoutes(nextSim, state.routeSource, state.routeDestination),
          notice: {
            type: 'info',
            text: `Custo do enlace ${edgeId} alterado para ${cost}.`,
          },
        };
        notify();
      } catch (err) {
        state = { ...state, notice: { type: 'error', text: err.message } };
        notify();
      }
    },

    toggleEdgeUp(edgeId) {
      const edge = findEdge(state.graph, edgeId);
      if (!edge) return;
      try {
        const nextUp = !edge.up;
        const nextGraph = withEdgeUp(state.graph, edgeId, nextUp);
        const nextSim = applyEdgeChange(state.simulation, nextGraph, {
          type: nextUp ? 'up' : 'down',
          edgeId,
        });
        state = {
          ...state,
          graph: nextGraph,
          simulation: nextSim,
          previousTables: snapshotTables(nextSim),
          routes: computeRoutes(nextSim, state.routeSource, state.routeDestination),
          notice: {
            type: 'info',
            text: nextUp ? `Enlace ${edgeId} reativado.` : `Enlace ${edgeId} derrubado.`,
          },
        };
        notify();
      } catch (err) {
        state = { ...state, notice: { type: 'error', text: err.message } };
        notify();
      }
    },

    addNode(position) {
      try {
        const id = nextRouterId(state.graph);
        const nextGraph = withNodeAdded(state.graph, {
          id,
          label: id,
          position: { x: Math.round(position.x), y: Math.round(position.y) },
        });
        resetWithGraph(nextGraph, {
          type: 'info',
          text: `Roteador ${id} adicionado. Topologia alterada estruturalmente — simulação reiniciada.`,
        });
      } catch (err) {
        state = { ...state, notice: { type: 'error', text: err.message } };
        notify();
      }
    },

    removeNode(id) {
      try {
        const nextGraph = withNodeRemoved(state.graph, id);
        resetWithGraph(nextGraph, {
          type: 'info',
          text: `Roteador ${id} removido. Topologia alterada estruturalmente — simulação reiniciada.`,
        });
      } catch (err) {
        state = { ...state, notice: { type: 'error', text: err.message } };
        notify();
      }
    },

    handleAddEdgeClick(nodeId) {
      if (!state.pendingEdgeSource) {
        state = {
          ...state,
          pendingEdgeSource: nodeId,
          notice: {
            type: 'info',
            text: `Origem do enlace: ${nodeId}. Clique em outro roteador para conectar.`,
          },
        };
        notify();
        return;
      }

      const source = state.pendingEdgeSource;
      if (source === nodeId) {
        state = {
          ...state,
          pendingEdgeSource: null,
          notice: { type: 'error', text: 'Não é permitido criar laço no mesmo roteador.' },
        };
        notify();
        return;
      }

      try {
        const nextGraph = withEdgeAdded(state.graph, { source, target: nodeId, cost: 1, up: true });
        resetWithGraph(nextGraph, {
          type: 'info',
          text: `Enlace ${source}–${nodeId} adicionado (custo 1). Topologia alterada estruturalmente — simulação reiniciada.`,
        });
      } catch (err) {
        state = {
          ...state,
          pendingEdgeSource: null,
          notice: { type: 'error', text: err.message },
        };
        notify();
      }
    },

    removeEdge(edgeId) {
      try {
        const nextGraph = withEdgeRemoved(state.graph, edgeId);
        resetWithGraph(nextGraph, {
          type: 'info',
          text: `Enlace ${edgeId} removido. Topologia alterada estruturalmente — simulação reiniciada.`,
        });
      } catch (err) {
        state = { ...state, notice: { type: 'error', text: err.message } };
        notify();
      }
    },

    updateNodePosition(id, position) {
      const nextGraph = {
        ...state.graph,
        nodes: state.graph.nodes.map((node) =>
          node.id === id ? { ...node, position: { x: position.x, y: position.y } } : node,
        ),
      };
      state = { ...state, graph: nextGraph };
    },

    clearNotice() {
      state = { ...state, notice: null };
      notify();
    },
  };
}
