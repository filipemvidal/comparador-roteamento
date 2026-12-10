import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildAdjacencyFromLsdb, dijkstra } from '../../src/core/dijkstra.js';

describe('core/dijkstra', () => {
  it('aplica two-way check ao construir adjacência a partir do LSDB', () => {
    const lsdb = {
      A: {
        origin: 'A',
        seq: 1,
        links: [
          { neighbor: 'B', cost: 2 },
          { neighbor: 'C', cost: 3 },
        ],
      },
      B: {
        origin: 'B',
        seq: 1,
        links: [{ neighbor: 'A', cost: 2 }],
      },
      C: {
        origin: 'C',
        seq: 1,
        links: [],
      },
    };

    const adj = buildAdjacencyFromLsdb(lsdb);
    assert.deepEqual(adj.A, [{ id: 'B', cost: 2 }]);
    assert.deepEqual(adj.B, [{ id: 'A', cost: 2 }]);
    assert.deepEqual(adj.C, []);
  });

  it('desempata caminhos iguais pelo menor firstHop e registra ordem de fixação', () => {
    const adj = {
      R1: [
        { id: 'R2', cost: 2 },
        { id: 'R10', cost: 2 },
      ],
      R2: [
        { id: 'R1', cost: 2 },
        { id: 'R5', cost: 3 },
      ],
      R10: [
        { id: 'R1', cost: 2 },
        { id: 'R5', cost: 3 },
      ],
      R5: [
        { id: 'R2', cost: 3 },
        { id: 'R10', cost: 3 },
      ],
    };

    const spt = dijkstra(adj, 'R1');
    assert.equal(spt.dist.R5, 5);
    assert.equal(spt.firstHop.R5, 'R2');
    assert.deepEqual(spt.order, ['R1', 'R2', 'R10', 'R5']);
  });
});
