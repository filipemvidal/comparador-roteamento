import cytoscape from 'cytoscape';
import { edgeId } from '../core/graph.js';
import { cyStyles } from './cyStyles.js';

/**
 * Monta e sincroniza o grafo interativo Cytoscape.js com o estado do store.
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('./store.js').createStore>} store
 */
export function mountGraphView(container, store) {
  const cy = cytoscape({
    container,
    elements: [],
    style: cyStyles,
    layout: { name: 'preset' },
    boxSelectionEnabled: false,
    minZoom: 0.3,
    maxZoom: 3,
  });

  let lastTopologyLoadId = -1;
  let lastStepTick = 0;
  let flashTimer = null;

  function clearFlashes() {
    if (flashTimer !== null) {
      clearTimeout(flashTimer);
      flashTimer = null;
    }
    cy.elements().removeClass('flash-dv flash-ls changed-dv');
  }

  function sync(state) {
    const { graph, simulation, routes, selectedRouterId, selectedEdgeId, pendingEdgeSource } =
      state;
    const totalRouters = graph.nodes.length;
    const showLsdb = simulation.ls.phase === 'flooding' && simulation.status !== 'idle';

    const desiredNodeIds = new Set(graph.nodes.map((n) => n.id));
    const desiredEdgeIds = new Set(graph.edges.map((e) => e.id));

    cy.batch(() => {
      // Remove apenas elementos estruturais excluídos (mantém sincronia incremental)
      cy.edges('.route-overlay').remove();
      cy.edges().forEach((edge) => {
        if (!desiredEdgeIds.has(edge.id())) edge.remove();
      });
      cy.nodes().forEach((node) => {
        if (!desiredNodeIds.has(node.id())) node.remove();
      });

      // Sincroniza nós
      for (const node of graph.nodes) {
        const lsCount = Object.keys(simulation.ls.routers[node.id]?.lsdb ?? {}).length;
        const label = showLsdb ? `${node.id}\nLSDB ${lsCount}/${totalRouters}` : node.id;

        const existing = cy.getElementById(node.id);
        if (existing.length > 0) {
          existing.data('label', label);
          const pos = existing.position();
          if (
            Math.abs(pos.x - node.position.x) > 0.5 ||
            Math.abs(pos.y - node.position.y) > 0.5
          ) {
            existing.position({ x: node.position.x, y: node.position.y });
          }
        } else {
          cy.add({
            group: 'nodes',
            data: { id: node.id, label },
            position: { x: node.position.x, y: node.position.y },
          });
        }

        const el = cy.getElementById(node.id);
        el.toggleClass('selected-router', selectedRouterId === node.id);
        el.toggleClass('route-source', state.routeSource === node.id);
        el.toggleClass('route-target', state.routeDestination === node.id);
        el.toggleClass('pending-edge-source', pendingEdgeSource === node.id);
      }

      // Sincroniza arestas base
      for (const edge of graph.edges) {
        const displayLabel = edge.up ? String(edge.cost) : `✕ ${edge.cost}`;
        const existing = cy.getElementById(edge.id);
        if (existing.length > 0) {
          existing.data({ cost: edge.cost, displayLabel });
        } else {
          cy.add({
            group: 'edges',
            data: {
              id: edge.id,
              source: edge.source,
              target: edge.target,
              cost: edge.cost,
              displayLabel,
            },
          });
        }

        const el = cy.getElementById(edge.id);
        el.toggleClass('down', !edge.up);
        el.toggleClass('selected-edge', selectedEdgeId === edge.id);
      }

      // Sobreposição visual das rotas Origem -> Destino
      const overlayElements = [];
      if (routes.dv.hops.length >= 2) {
        for (let i = 0; i < routes.dv.hops.length - 1; i += 1) {
          overlayElements.push({
            group: 'edges',
            data: {
              id: `ov-dv-${i}`,
              source: routes.dv.hops[i],
              target: routes.dv.hops[i + 1],
            },
            classes: 'route-overlay ov-dv',
          });
        }
      }
      if (routes.ls.hops.length >= 2) {
        for (let i = 0; i < routes.ls.hops.length - 1; i += 1) {
          overlayElements.push({
            group: 'edges',
            data: {
              id: `ov-ls-${i}`,
              source: routes.ls.hops[i],
              target: routes.ls.hops[i + 1],
            },
            classes: 'route-overlay ov-ls',
          });
        }
      }
      if (overlayElements.length > 0) {
        cy.add(overlayElements);
      }
    });

    if (state.topologyLoadId !== lastTopologyLoadId) {
      lastTopologyLoadId = state.topologyLoadId;
      clearFlashes();
      cy.fit(undefined, 40);
    }

    if (state.stepTick !== lastStepTick) {
      lastStepTick = state.stepTick;
      clearFlashes();

      const { dv, ls } = simulation.lastSteps;
      const showDv = state.animFilter === 'both' || state.animFilter === 'dv';
      const showLs = state.animFilter === 'both' || state.animFilter === 'ls';

      if (showDv && dv) {
        for (const tx of dv.transmissions) {
          cy.getElementById(edgeId(tx.from, tx.to)).addClass('flash-dv');
        }
        for (const routerId of dv.changedRouters) {
          cy.getElementById(routerId).addClass('changed-dv');
        }
      }
      if (showLs && ls) {
        for (const tx of ls.transmissions) {
          cy.getElementById(edgeId(tx.from, tx.to)).addClass('flash-ls');
        }
      }

      flashTimer = setTimeout(() => {
        cy.elements().removeClass('flash-dv flash-ls changed-dv');
        flashTimer = null;
      }, 700);
    }
  }

  cy.on('tap', 'node', (evt) => {
    const id = evt.target.id();
    const { mode } = store.getState();
    if (mode === 'add-edge') {
      store.handleAddEdgeClick(id);
    } else if (mode === 'remove') {
      store.removeNode(id);
    } else {
      store.selectRouter(id);
    }
  });

  cy.on('tap', 'edge', (evt) => {
    if (evt.target.hasClass('route-overlay')) return;
    const id = evt.target.id();
    const { mode } = store.getState();
    if (mode === 'remove') {
      store.removeEdge(id);
    } else {
      store.selectEdge(id);
    }
  });

  cy.on('tap', (evt) => {
    if (evt.target !== cy) return;
    const { mode } = store.getState();
    if (mode === 'add-node') {
      store.addNode(evt.position);
    } else {
      store.clearSelection();
    }
  });

  cy.on('free', 'node', (evt) => {
    store.updateNodePosition(evt.target.id(), evt.target.position());
  });

  sync(store.getState());
  store.subscribe(sync);

  return { cy };
}
