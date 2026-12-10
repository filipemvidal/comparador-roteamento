import { MAX_STEPS_PER_RUN } from './constants.js';
import {
  applyChangeDistanceVector,
  initDistanceVector,
  isDistanceVectorConverged,
  stepDistanceVector,
} from './distanceVector.js';
import {
  applyChangeLinkState,
  initLinkState,
  isLinkStateConverged,
  stepLinkState,
} from './linkState.js';

/** @import { Graph, Simulation, TopologyChange } from './types.js' */

/**
 * Cria uma nova simulação no passo 0 (ociosa) para o grafo informado.
 *
 * @param {Graph} graph
 * @returns {Simulation}
 */
export function createSimulation(graph) {
  const clonedGraph = structuredClone(graph);
  return {
    graph: clonedGraph,
    dv: initDistanceVector(clonedGraph),
    ls: initLinkState(clonedGraph),
    status: 'idle',
    lastSteps: { dv: null, ls: null },
    history: [],
  };
}

/**
 * Avança 1 passo em lockstep: executa 1 passo de cada algoritmo que ainda não convergiu.
 *
 * @param {Simulation} simulation
 * @returns {Simulation}
 */
export function stepSimulation(simulation) {
  const dvDoneBefore = isDistanceVectorConverged(simulation.dv);
  const lsDoneBefore = isLinkStateConverged(simulation.ls);

  if (dvDoneBefore && lsDoneBefore) {
    return simulation;
  }

  const dvResult = dvDoneBefore
    ? { state: simulation.dv, step: null }
    : stepDistanceVector(simulation.dv, simulation.graph);

  const lsResult = lsDoneBefore
    ? { state: simulation.ls, step: null }
    : stepLinkState(simulation.ls, simulation.graph);

  const bothConverged =
    isDistanceVectorConverged(dvResult.state) && isLinkStateConverged(lsResult.state);

  const newHistory = [...simulation.history];
  if (dvResult.step) newHistory.push(dvResult.step);
  if (lsResult.step) newHistory.push(lsResult.step);

  return {
    graph: structuredClone(simulation.graph),
    dv: dvResult.state,
    ls: lsResult.state,
    status: bothConverged ? 'converged' : 'running',
    lastSteps: { dv: dvResult.step, ls: lsResult.step },
    history: newHistory,
  };
}

/**
 * Aplica alteração de custo, queda ou reativação de enlace à simulação.
 * No passo 0 (`idle`), recria a simulação; após pelo menos 1 passo, recalcula a partir do estado atual.
 *
 * @param {Simulation} simulation
 * @param {Graph} newGraph
 * @param {TopologyChange} change
 * @returns {Simulation}
 */
export function applyEdgeChange(simulation, newGraph, change) {
  if (simulation.status === 'idle') {
    return createSimulation(newGraph);
  }

  const clonedGraph = structuredClone(newGraph);
  const dv = applyChangeDistanceVector(simulation.dv, clonedGraph, change);
  const ls = applyChangeLinkState(simulation.ls, clonedGraph, change);

  return {
    graph: clonedGraph,
    dv,
    ls,
    status: 'running',
    lastSteps: { dv: null, ls: null },
    history: structuredClone(simulation.history),
  };
}

/**
 * Executa passos até ambos os algoritmos convergirem ou atingir `maxSteps`.
 *
 * @param {Simulation} simulation
 * @param {number} [maxSteps]
 * @returns {{ simulation: Simulation, stepsExecuted: number, limitReached: boolean }}
 */
export function runToConvergence(simulation, maxSteps = MAX_STEPS_PER_RUN) {
  let current = simulation;
  let stepsExecuted = 0;

  while (current.status !== 'converged' && stepsExecuted < maxSteps) {
    const next = stepSimulation(current);
    if (next === current) break;
    current = next;
    stepsExecuted += 1;
  }

  return {
    simulation: current,
    stepsExecuted,
    limitReached: current.status !== 'converged' && stepsExecuted >= maxSteps,
  };
}
