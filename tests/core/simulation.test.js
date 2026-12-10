import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createGraph, withEdgeUp } from '../../src/core/graph.js';
import { getDistanceVectorTable } from '../../src/core/distanceVector.js';
import { getLinkStateTable } from '../../src/core/linkState.js';
import { dijkstra } from '../../src/core/dijkstra.js';
import { traceRoute } from '../../src/core/routeTrace.js';
import {
  applyEdgeChange,
  createSimulation,
  runToConvergence,
  stepSimulation,
} from '../../src/core/simulation.js';
import { getTopology } from '../../src/data/topologies.js';

function toAdjacency(graph) {
  const adj = Object.fromEntries(graph.nodes.map((n) => [n.id, []]));
  for (const edge of graph.edges) {
    if (!edge.up) continue;
    adj[edge.source].push({ id: edge.target, cost: edge.cost });
    adj[edge.target].push({ id: edge.source, cost: edge.cost });
  }
  return adj;
}

describe('core/simulation', () => {
  it('converge em lockstep com DV == LS == Dijkstra e confere tabelas esperadas (CA-06)', () => {
    for (const topoId of ['ospf7', 'loop5', 'kurose6']) {
      const topo = getTopology(topoId);
      const graph = createGraph({ nodes: topo.nodes, edges: topo.edges });
      const sim0 = createSimulation(graph);
      assert.equal(sim0.status, 'idle');

      const { simulation, limitReached } = runToConvergence(sim0);
      assert.equal(limitReached, false);
      assert.equal(simulation.status, 'converged');

      const adj = toAdjacency(graph);
      for (const node of graph.nodes) {
        const dvTable = getDistanceVectorTable(simulation.dv, node.id);
        const lsTable = getLinkStateTable(simulation.ls, node.id);
        const ref = dijkstra(adj, node.id);

        assert.deepEqual(dvTable.entries, lsTable.entries);
        for (const entry of dvTable.entries) {
          if (entry.destination === node.id) {
            assert.equal(entry.cost, 0);
            assert.equal(entry.nextHop, node.id);
          } else {
            assert.equal(entry.cost, ref.dist[entry.destination]);
            assert.equal(entry.nextHop, ref.firstHop[entry.destination]);
          }
        }
      }
    }

    // Tabela de R1 (ospf7)
    const ospf = getTopology('ospf7');
    const simOspf = runToConvergence(
      createSimulation(createGraph({ nodes: ospf.nodes, edges: ospf.edges })),
    ).simulation;
    assert.deepEqual(getDistanceVectorTable(simOspf.dv, 'R1').entries, [
      { destination: 'R1', cost: 0, nextHop: 'R1' },
      { destination: 'R2', cost: 2, nextHop: 'R2' },
      { destination: 'R3', cost: 2, nextHop: 'R3' },
      { destination: 'R4', cost: 7, nextHop: 'R3' },
      { destination: 'R5', cost: 5, nextHop: 'R3' },
      { destination: 'R6', cost: 8, nextHop: 'R3' },
      { destination: 'R7', cost: 11, nextHop: 'R3' },
    ]);

    // Tabela de u (kurose6)
    const kur = getTopology('kurose6');
    const simKur = runToConvergence(
      createSimulation(createGraph({ nodes: kur.nodes, edges: kur.edges })),
    ).simulation;
    assert.deepEqual(getDistanceVectorTable(simKur.dv, 'u').entries, [
      { destination: 'u', cost: 0, nextHop: 'u' },
      { destination: 'v', cost: 2, nextHop: 'v' },
      { destination: 'w', cost: 3, nextHop: 'x' },
      { destination: 'x', cost: 1, nextHop: 'x' },
      { destination: 'y', cost: 2, nextHop: 'x' },
      { destination: 'z', cost: 4, nextHop: 'x' },
    ]);
  });

  it('recalcula a partir do estado atual após evento de enlace e acumula totais (CA-08)', () => {
    const ospf = getTopology('ospf7');
    const g0 = createGraph({ nodes: ospf.nodes, edges: ospf.edges });
    let sim = runToConvergence(createSimulation(g0)).simulation;

    const gDown = withEdgeUp(g0, 'R3-R5', false);
    sim = applyEdgeChange(sim, gDown, { type: 'down', edgeId: 'R3-R5' });
    assert.equal(sim.status, 'running');
    assert.equal(sim.dv.epoch.steps, 0);
    assert.equal(sim.ls.epoch.steps, 0);

    sim = runToConvergence(sim).simulation;
    assert.equal(sim.dv.epoch.steps, 7);
    assert.equal(sim.dv.epoch.messages, 54);
    assert.equal(sim.dv.totals.steps, 12);
    assert.equal(sim.dv.totals.messages, 134);

    assert.equal(sim.ls.epoch.steps, 6);
    assert.equal(sim.ls.epoch.messages, 24);
    assert.equal(sim.ls.totals.steps, 11);
    assert.equal(sim.ls.totals.messages, 122);

    const dvRoute = traceRoute({
      graph: sim.graph,
      getTable: (id) => getDistanceVectorTable(sim.dv, id),
      source: 'R1',
      destination: 'R7',
    });
    const lsRoute = traceRoute({
      graph: sim.graph,
      getTable: (id) => getLinkStateTable(sim.ls, id),
      source: 'R1',
      destination: 'R7',
    });
    assert.deepEqual(dvRoute, { status: 'ok', hops: ['R1', 'R2', 'R4', 'R6', 'R7'], cost: 13 });
    assert.deepEqual(lsRoute, dvRoute);

    // Passo após convergência não muda estado
    assert.equal(stepSimulation(sim), sim);
  });
});
