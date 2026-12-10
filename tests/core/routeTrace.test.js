import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createGraph, withEdgeUp } from '../../src/core/graph.js';
import {
  applyChangeDistanceVector,
  getDistanceVectorTable,
  initDistanceVector,
  isDistanceVectorConverged,
  stepDistanceVector,
} from '../../src/core/distanceVector.js';
import { getLinkStateTable, initLinkState } from '../../src/core/linkState.js';
import { traceRoute } from '../../src/core/routeTrace.js';
import { getTopology } from '../../src/data/topologies.js';

describe('core/routeTrace', () => {
  it('identifica status ok, no-table, unreachable e link-down', () => {
    const graph = createGraph({
      nodes: [
        { id: 'A', label: 'A', position: { x: 0, y: 0 } },
        { id: 'B', label: 'B', position: { x: 10, y: 0 } },
        { id: 'C', label: 'C', position: { x: 20, y: 0 } },
      ],
      edges: [
        { id: 'A-B', source: 'A', target: 'B', cost: 1, up: true },
        { id: 'B-C', source: 'B', target: 'C', cost: 1, up: false },
      ],
    });

    const lsInit = initLinkState(graph);
    assert.equal(
      traceRoute({
        graph,
        getTable: (id) => getLinkStateTable(lsInit, id),
        source: 'A',
        destination: 'B',
      }).status,
      'no-table',
    );

    const dvInit = initDistanceVector(graph);
    assert.deepEqual(
      traceRoute({
        graph,
        getTable: (id) => getDistanceVectorTable(dvInit, id),
        source: 'A',
        destination: 'B',
      }),
      { status: 'ok', hops: ['A', 'B'], cost: 1 },
    );

    assert.equal(
      traceRoute({
        graph,
        getTable: (id) => getDistanceVectorTable(dvInit, id),
        source: 'A',
        destination: 'C',
      }).status,
      'unreachable',
    );

    const mockLinkDown = () => ({
      owner: 'A',
      algorithm: 'dv',
      entries: [{ destination: 'C', cost: 2, nextHop: 'C' }],
    });
    assert.equal(
      traceRoute({ graph, getTable: mockLinkDown, source: 'A', destination: 'C' }).status,
      'link-down',
    );
  });

  it('detecta loop no DV durante contagem ao infinito no loop5 (CA-07)', () => {
    const loop = getTopology('loop5');
    const g0 = createGraph({ nodes: loop.nodes, edges: loop.edges });
    let dv = initDistanceVector(g0);
    while (!isDistanceVectorConverged(dv)) {
      dv = stepDistanceVector(dv, g0).state;
    }

    const gDown = withEdgeUp(g0, 'C-D', false);
    dv = applyChangeDistanceVector(dv, gDown, { type: 'down', edgeId: 'C-D' });

    let sawLoop = false;
    while (!isDistanceVectorConverged(dv)) {
      const trace = traceRoute({
        graph: gDown,
        getTable: (id) => getDistanceVectorTable(dv, id),
        source: 'A',
        destination: 'D',
      });
      if (trace.status === 'loop') {
        sawLoop = true;
        break;
      }
      dv = stepDistanceVector(dv, gDown).state;
    }

    assert.equal(sawLoop, true);
  });
});
