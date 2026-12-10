/**
 * Stylesheet centralizado do Cytoscape.js (regras visuais de .agents/rules/interface.md).
 */
export const cyStyles = [
  {
    selector: 'node',
    style: {
      width: 46,
      height: 46,
      'background-color': '#334155',
      label: 'data(label)',
      color: '#ffffff',
      'font-size': 12,
      'font-weight': 600,
      'text-valign': 'center',
      'text-halign': 'center',
      'text-wrap': 'wrap',
      'text-max-width': 44,
      'border-width': 2,
      'border-color': '#1e293b',
    },
  },
  {
    selector: 'node.route-source',
    style: {
      'border-width': 4,
      'border-color': '#10b981',
    },
  },
  {
    selector: 'node.route-target',
    style: {
      'border-width': 4,
      'border-color': '#e11d48',
    },
  },
  {
    selector: 'node.selected-router',
    style: {
      'border-width': 4,
      'border-color': '#f59e0b',
    },
  },
  {
    selector: 'node.pending-edge-source',
    style: {
      'border-width': 4,
      'border-color': '#6366f1',
    },
  },
  {
    selector: 'node.changed-dv',
    style: {
      'overlay-color': '#2563eb',
      'overlay-opacity': 0.25,
      'overlay-padding': 6,
    },
  },
  {
    selector: 'edge',
    style: {
      'curve-style': 'straight',
      'line-color': '#94a3b8',
      width: 3,
      label: 'data(displayLabel)',
      'font-size': 12,
      'font-weight': 600,
      color: '#1e293b',
      'text-background-color': '#ffffff',
      'text-background-opacity': 1,
      'text-background-padding': '2px',
      'text-border-width': 1,
      'text-border-color': '#e2e8f0',
      'text-border-opacity': 1,
    },
  },
  {
    selector: 'edge.down',
    style: {
      'line-style': 'dashed',
      'line-color': '#ef4444',
      color: '#b91c1c',
      opacity: 0.6,
    },
  },
  {
    selector: 'edge.selected-edge',
    style: {
      width: 6,
      'line-color': '#f59e0b',
    },
  },
  {
    selector: 'edge.flash-dv',
    style: {
      'line-color': '#60a5fa',
      width: 6,
    },
  },
  {
    selector: 'edge.flash-ls',
    style: {
      'line-color': '#fb923c',
      width: 6,
    },
  },
  {
    selector: 'edge.route-overlay',
    style: {
      events: 'no',
      width: 4,
      'curve-style': 'unbundled-bezier',
      'control-point-weights': 0.5,
      'target-arrow-shape': 'triangle',
      'arrow-scale': 1.1,
      label: '',
      'text-background-opacity': 0,
      'text-border-opacity': 0,
      'z-index': 20,
    },
  },
  {
    selector: 'edge.ov-dv',
    style: {
      'line-color': '#2563eb',
      'target-arrow-color': '#2563eb',
      'line-style': 'solid',
      'control-point-distances': 14,
    },
  },
  {
    selector: 'edge.ov-ls',
    style: {
      'line-color': '#f97316',
      'target-arrow-color': '#f97316',
      'line-style': 'dashed',
      'control-point-distances': -14,
    },
  },
];
