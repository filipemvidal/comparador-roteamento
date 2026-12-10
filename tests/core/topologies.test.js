import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createGraph } from '../../src/core/graph.js';
import { TOPOLOGIES, getTopology } from '../../src/data/topologies.js';

describe('data/topologies', () => {
  it('possui 3 topologias congeladas e válidas perante createGraph', () => {
    assert.equal(TOPOLOGIES.length, 3);
    assert.equal(Object.isFrozen(TOPOLOGIES), true);

    for (const topo of TOPOLOGIES) {
      assert.equal(Object.isFrozen(topo), true);
      assert.equal(Object.isFrozen(topo.nodes), true);
      assert.equal(Object.isFrozen(topo.edges), true);
      assert.ok(topo.scenarios.length >= 1);

      const graph = createGraph({ nodes: topo.nodes, edges: topo.edges });
      assert.equal(graph.nodes.length, topo.nodes.length);
      assert.equal(graph.edges.length, topo.edges.length);

      const copy = getTopology(topo.id);
      assert.equal(Object.isFrozen(copy), false);
      assert.deepEqual(copy.id, topo.id);
    }

    assert.throws(() => getTopology('inexistente'));
  });
});
