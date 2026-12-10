import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  activeNeighbors,
  compareIds,
  createGraph,
  edgeId,
  findEdge,
  nextRouterId,
  withEdgeAdded,
  withEdgeCost,
  withEdgeRemoved,
  withEdgeUp,
  withNodeAdded,
  withNodeRemoved,
} from '../../src/core/graph.js';
import { MAX_ROUTERS } from '../../src/core/constants.js';

describe('core/graph', () => {
  it('ordena IDs numericamente (R2 < R10) e gera edgeId canônico', () => {
    const ids = ['R10', 'R2', 'R1'].sort(compareIds);
    assert.deepEqual(ids, ['R1', 'R2', 'R10']);
    assert.equal(edgeId('R10', 'R2'), 'R2-R10');
    assert.equal(edgeId('A', 'B'), 'A-B');
  });

  it('valida regras estruturais e ordena nós e arestas', () => {
    const g = createGraph({
      nodes: [
        { id: 'R10', label: 'R10', position: { x: 20, y: 0 } },
        { id: 'R2', label: 'R2', position: { x: 0, y: 0 } },
      ],
      edges: [{ source: 'R10', target: 'R2', cost: 4 }],
    });

    assert.deepEqual(
      g.nodes.map((n) => n.id),
      ['R2', 'R10'],
    );
    assert.equal(g.edges[0].id, 'R2-R10');
    assert.equal(g.edges[0].source, 'R2');
    assert.equal(g.edges[0].target, 'R10');
    assert.equal(g.edges[0].up, true);

    assert.throws(() =>
      createGraph({
        nodes: [{ id: 'A', label: 'A', position: { x: 0, y: 0 } }],
        edges: [{ source: 'A', target: 'A', cost: 1 }],
      }),
    );

    assert.throws(() =>
      createGraph({
        nodes: [
          { id: 'A', label: 'A', position: { x: 0, y: 0 } },
          { id: 'B', label: 'B', position: { x: 10, y: 0 } },
        ],
        edges: [
          { source: 'A', target: 'B', cost: 1 },
          { source: 'B', target: 'A', cost: 2 },
        ],
      }),
    );

    for (const invalidCost of [0, 16, 1.5, -1]) {
      assert.throws(() =>
        createGraph({
          nodes: [
            { id: 'A', label: 'A', position: { x: 0, y: 0 } },
            { id: 'B', label: 'B', position: { x: 10, y: 0 } },
          ],
          edges: [{ source: 'A', target: 'B', cost: invalidCost }],
        }),
      );
    }

    assert.throws(() =>
      createGraph({
        nodes: [{ id: 'R-1', label: 'R-1', position: { x: 0, y: 0 } }],
        edges: [],
      }),
    );
  });

  it('operação imutável em nós e enlaces respeita limite de roteadores', () => {
    const base = createGraph({
      nodes: [
        { id: 'R1', label: 'R1', position: { x: 0, y: 0 } },
        { id: 'R3', label: 'R3', position: { x: 100, y: 0 } },
      ],
      edges: [{ source: 'R1', target: 'R3', cost: 3, up: true }],
    });
    const snapshot = structuredClone(base);

    assert.equal(nextRouterId(base), 'R2');
    const g1 = withNodeAdded(base, { id: 'R2', label: 'R2', position: { x: 50, y: 0 } });
    const g2 = withEdgeAdded(g1, { source: 'R2', target: 'R3', cost: 2 });
    const g3 = withEdgeCost(g2, 'R1-R3', 5);
    const g4 = withEdgeUp(g3, 'R1-R3', false);
    const g5 = withNodeRemoved(g4, 'R3');
    const g6 = withEdgeRemoved(g3, 'R2-R3');

    assert.deepEqual(base, snapshot);
    assert.deepEqual(activeNeighbors(g3, 'R3'), [
      { id: 'R1', cost: 5 },
      { id: 'R2', cost: 2 },
    ]);
    assert.deepEqual(activeNeighbors(g4, 'R3'), [{ id: 'R2', cost: 2 }]);
    assert.equal(g5.edges.length, 0);
    assert.equal(findEdge(g6, 'R2-R3'), null);

    let full = createGraph({ nodes: [], edges: [] });
    for (let i = 1; i <= MAX_ROUTERS; i += 1) {
      full = withNodeAdded(full, { id: `R${i}`, label: `R${i}`, position: { x: i, y: 0 } });
    }
    assert.throws(() =>
      withNodeAdded(full, { id: 'R13', label: 'R13', position: { x: 0, y: 0 } }),
    );
  });
});
