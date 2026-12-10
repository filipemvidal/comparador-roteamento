import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createGraph, withEdgeCost, withEdgeUp } from '../../src/core/graph.js';
import {
  applyChangeDistanceVector,
  getDistanceVectorTable,
  initDistanceVector,
  isDistanceVectorConverged,
  stepDistanceVector,
} from '../../src/core/distanceVector.js';
import { INFINITY_COST } from '../../src/core/constants.js';
import { getTopology } from '../../src/data/topologies.js';

function runDv(state, graph, limit = 100) {
  let current = state;
  let guard = 0;
  while (!isDistanceVectorConverged(current) && guard < limit) {
    const res = stepDistanceVector(current, graph);
    current = res.state;
    guard += 1;
  }
  return current;
}

describe('core/distanceVector', () => {
  it('convergência inicial nas 3 topologias (CA-04) e sem mutação de entrada (CA-12)', () => {
    const expected = [
      ['ospf7', 5, 80],
      ['loop5', 3, 25],
      ['kurose6', 3, 53],
    ];

    for (const [id, steps, messages] of expected) {
      const topo = getTopology(id);
      const graph = createGraph({ nodes: topo.nodes, edges: topo.edges });
      const init = initDistanceVector(graph);
      const initSnapshot = structuredClone(init);
      const graphSnapshot = structuredClone(graph);

      const finalState = runDv(init, graph);

      assert.deepEqual(init, initSnapshot);
      assert.deepEqual(graph, graphSnapshot);
      assert.equal(isDistanceVectorConverged(finalState), true);
      assert.equal(finalState.epoch.steps, steps);
      assert.equal(finalState.epoch.messages, messages);
    }
  });

  it('loop5 com queda de C–D evidencia contagem ao infinito até 16 (CA-07, CA-10, CA-11)', () => {
    const topo = getTopology('loop5');
    const graph0 = createGraph({ nodes: topo.nodes, edges: topo.edges });
    let state = runDv(initDistanceVector(graph0), graph0);

    const graphDown = withEdgeUp(graph0, 'C-D', false);
    state = applyChangeDistanceVector(state, graphDown, { type: 'down', edgeId: 'C-D' });
    state = runDv(state, graphDown);

    assert.equal(state.epoch.steps, 15);
    assert.equal(state.epoch.messages, 99);

    for (const routerId of ['A', 'B', 'C']) {
      const table = getDistanceVectorTable(state, routerId);
      for (const entry of table.entries) {
        assert.ok(entry.cost <= INFINITY_COST);
        assert.equal(entry.cost === INFINITY_COST, entry.nextHop === null);
      }
      const toD = table.entries.find((e) => e.destination === 'D');
      const toE = table.entries.find((e) => e.destination === 'E');
      assert.deepEqual(toD, { destination: 'D', cost: INFINITY_COST, nextHop: null });
      assert.deepEqual(toE, { destination: 'E', cost: INFINITY_COST, nextHop: null });
    }

    // Reativar C–D deve reconvergir para as tabelas originais (CA-11)
    const graphUp = withEdgeUp(graphDown, 'C-D', true);
    state = applyChangeDistanceVector(state, graphUp, { type: 'up', edgeId: 'C-D' });
    state = runDv(state, graphUp);

    const tableA = getDistanceVectorTable(state, 'A');
    assert.deepEqual(tableA.entries, [
      { destination: 'A', cost: 0, nextHop: 'A' },
      { destination: 'B', cost: 1, nextHop: 'B' },
      { destination: 'C', cost: 1, nextHop: 'C' },
      { destination: 'D', cost: 2, nextHop: 'C' },
      { destination: 'E', cost: 3, nextHop: 'C' },
    ]);
  });

  it('ospf7 queda R3–R5 (CA-08) e kurose6 aumento x–y=15 (CA-09)', () => {
    const ospf = getTopology('ospf7');
    const gOspf = createGraph({ nodes: ospf.nodes, edges: ospf.edges });
    let sOspf = runDv(initDistanceVector(gOspf), gOspf);
    const gOspfDown = withEdgeUp(gOspf, 'R3-R5', false);
    sOspf = applyChangeDistanceVector(sOspf, gOspfDown, { type: 'down', edgeId: 'R3-R5' });
    sOspf = runDv(sOspf, gOspfDown);
    assert.equal(sOspf.epoch.steps, 7);
    assert.equal(sOspf.epoch.messages, 54);
    assert.deepEqual(
      getDistanceVectorTable(sOspf, 'R1').entries.find((e) => e.destination === 'R7'),
      { destination: 'R7', cost: 13, nextHop: 'R2' },
    );

    const kur = getTopology('kurose6');
    const gKur = createGraph({ nodes: kur.nodes, edges: kur.edges });
    let sKur = runDv(initDistanceVector(gKur), gKur);
    const gKurCost = withEdgeCost(gKur, 'x-y', 15);
    sKur = applyChangeDistanceVector(sKur, gKurCost, { type: 'cost', edgeId: 'x-y', cost: 15 });
    sKur = runDv(sKur, gKurCost);
    assert.equal(sKur.epoch.steps, 4);
    assert.equal(sKur.epoch.messages, 35);
    assert.deepEqual(
      getDistanceVectorTable(sKur, 'u').entries.find((e) => e.destination === 'z'),
      { destination: 'z', cost: 7, nextHop: 'x' },
    );
  });
});
