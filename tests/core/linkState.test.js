import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createGraph, withEdgeCost, withEdgeUp } from '../../src/core/graph.js';
import {
  applyChangeLinkState,
  getLinkStateTable,
  initLinkState,
  isLinkStateConverged,
  stepLinkState,
} from '../../src/core/linkState.js';
import { INFINITY_COST } from '../../src/core/constants.js';
import { getTopology } from '../../src/data/topologies.js';

function runLs(state, graph, limit = 100) {
  let current = state;
  let guard = 0;
  while (!isLinkStateConverged(current) && guard < limit) {
    const res = stepLinkState(current, graph);
    current = res.state;
    guard += 1;
  }
  return current;
}

describe('core/linkState', () => {
  it('inundação inicial respeita N*(2E-N+1) e converge com 1 passo SPF (CA-04, CA-05, CA-12)', () => {
    const expected = [
      ['ospf7', 5, 98],
      ['loop5', 5, 30],
      ['kurose6', 4, 90],
    ];

    for (const [id, steps, messages] of expected) {
      const topo = getTopology(id);
      const graph = createGraph({ nodes: topo.nodes, edges: topo.edges });
      const n = graph.nodes.length;
      const e = graph.edges.length;
      assert.equal(n * (2 * e - n + 1), messages);

      const init = initLinkState(graph);
      const initSnapshot = structuredClone(init);
      assert.deepEqual(getLinkStateTable(init, graph.nodes[0].id).entries, []);

      const finalState = runLs(init, graph);

      assert.deepEqual(init, initSnapshot);
      assert.equal(isLinkStateConverged(finalState), true);
      assert.equal(finalState.epoch.steps, steps);
      assert.equal(finalState.epoch.messages, messages);
    }
  });

  it('reconvergência após queda/custo e sincronização de LSDB ao reativar (CA-07, CA-08, CA-09, CA-11)', () => {
    // loop5 C-D down e reativação
    const loop = getTopology('loop5');
    const gLoop = createGraph({ nodes: loop.nodes, edges: loop.edges });
    let sLoop = runLs(initLinkState(gLoop), gLoop);
    const gLoopDown = withEdgeUp(gLoop, 'C-D', false);
    sLoop = applyChangeLinkState(sLoop, gLoopDown, { type: 'down', edgeId: 'C-D' });
    sLoop = runLs(sLoop, gLoopDown);
    assert.equal(sLoop.epoch.steps, 3);
    assert.equal(sLoop.epoch.messages, 5);
    assert.deepEqual(
      getLinkStateTable(sLoop, 'A').entries.find((e) => e.destination === 'D'),
      { destination: 'D', cost: INFINITY_COST, nextHop: null },
    );

    const gLoopUp = withEdgeUp(gLoopDown, 'C-D', true);
    sLoop = applyChangeLinkState(sLoop, gLoopUp, { type: 'up', edgeId: 'C-D' });
    sLoop = runLs(sLoop, gLoopUp);
    assert.deepEqual(
      getLinkStateTable(sLoop, 'A').entries.find((e) => e.destination === 'E'),
      { destination: 'E', cost: 3, nextHop: 'C' },
    );

    // ospf7 R3-R5 down
    const ospf = getTopology('ospf7');
    const gOspf = createGraph({ nodes: ospf.nodes, edges: ospf.edges });
    let sOspf = runLs(initLinkState(gOspf), gOspf);
    const gOspfDown = withEdgeUp(gOspf, 'R3-R5', false);
    sOspf = applyChangeLinkState(sOspf, gOspfDown, { type: 'down', edgeId: 'R3-R5' });
    sOspf = runLs(sOspf, gOspfDown);
    assert.equal(sOspf.epoch.steps, 6);
    assert.equal(sOspf.epoch.messages, 24);
    assert.deepEqual(
      getLinkStateTable(sOspf, 'R1').entries.find((e) => e.destination === 'R7'),
      { destination: 'R7', cost: 13, nextHop: 'R2' },
    );

    // kurose6 x-y = 15
    const kur = getTopology('kurose6');
    const gKur = createGraph({ nodes: kur.nodes, edges: kur.edges });
    let sKur = runLs(initLinkState(gKur), gKur);
    const gKurCost = withEdgeCost(gKur, 'x-y', 15);
    sKur = applyChangeLinkState(sKur, gKurCost, { type: 'cost', edgeId: 'x-y', cost: 15 });
    sKur = runLs(sKur, gKurCost);
    assert.equal(sKur.epoch.steps, 4);
    assert.equal(sKur.epoch.messages, 30);
    assert.deepEqual(
      getLinkStateTable(sKur, 'u').entries.find((e) => e.destination === 'z'),
      { destination: 'z', cost: 7, nextHop: 'x' },
    );
  });
});
