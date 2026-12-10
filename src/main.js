import './style.css';
import { createStore } from './ui/store.js';
import { createLayout } from './ui/layout.js';
import { mountGraphView } from './ui/graphView.js';
import { mountEditorToolbar } from './ui/editorToolbar.js';
import { mountMetricsPanel } from './ui/metricsPanel.js';
import { mountControlsPanel } from './ui/controlsPanel.js';
import { mountRoutePanel } from './ui/routePanel.js';
import { mountEdgePanel } from './ui/edgePanel.js';
import { mountRouterTablesPanel } from './ui/routerTablesPanel.js';
import { mountStepLog } from './ui/stepLog.js';

const root = document.getElementById('app');
const store = createStore('ospf7');
const slots = createLayout(root);

const { cy } = mountGraphView(slots.cyContainer, store);
mountEditorToolbar(slots.editor, store, () => cy.fit(undefined, 40));
mountMetricsPanel(slots.metrics, store);
mountControlsPanel(slots.controls, store);
mountRoutePanel(slots.route, store);
mountEdgePanel(slots.edge, store);
mountRouterTablesPanel(slots.tables, store);
mountStepLog(slots.log, store);

if (import.meta.env.DEV) {
  window.__app = { store, cy };
}
