import { MAX_EDGE_COST, MIN_EDGE_COST } from '../core/constants.js';
import { findEdge } from '../core/graph.js';

/**
 * Monta o painel de edição do enlace selecionado (custo 1–15 e queda/reativação).
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('./store.js').createStore>} store
 */
export function mountEdgePanel(container, store) {
  function render(state) {
    const edge = state.selectedEdgeId ? findEdge(state.graph, state.selectedEdgeId) : null;

    if (!edge) {
      container.innerHTML = `<div data-testid="edge-panel" class="hidden"></div>`;
      return;
    }

    container.innerHTML = `
      <div
        data-testid="edge-panel"
        class="bg-white rounded-xl shadow-sm border border-amber-300 p-4"
      >
        <div class="flex items-center justify-between mb-2.5">
          <h2 class="text-sm font-bold text-slate-900">
            Enlace selecionado: <span class="text-amber-600">${edge.source} — ${edge.target}</span>
          </h2>
          <span
            class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              edge.up ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
            }"
          >
            ${edge.up ? 'Ativo' : 'Inativo'}
          </span>
        </div>

        <form class="flex flex-wrap items-end gap-2" data-form="edge-cost">
          <div class="flex-1 min-w-[110px]">
            <label for="edge-cost-input" class="block text-xs font-medium text-slate-600 mb-1">
              Custo (${MIN_EDGE_COST}–${MAX_EDGE_COST})
            </label>
            <input
              id="edge-cost-input"
              data-testid="edge-cost-input"
              type="number"
              min="${MIN_EDGE_COST}"
              max="${MAX_EDGE_COST}"
              step="1"
              value="${edge.cost}"
              class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            data-testid="btn-edge-apply"
            class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg px-3 py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Aplicar custo
          </button>

          <button
            type="button"
            data-testid="btn-edge-toggle"
            class="${
              edge.up
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            } text-xs font-semibold rounded-lg px-3 py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            ${edge.up ? 'Derrubar enlace' : 'Reativar enlace'}
          </button>
        </form>
        <p data-edge-error class="mt-2 text-xs text-red-600 hidden"></p>
      </div>
    `;

    const form = container.querySelector('[data-form="edge-cost"]');
    const input = container.querySelector('#edge-cost-input');
    const errorEl = container.querySelector('[data-edge-error]');
    const toggleBtn = container.querySelector('[data-testid="btn-edge-toggle"]');

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const parsed = Number(input.value);
      if (!Number.isInteger(parsed) || parsed < MIN_EDGE_COST || parsed > MAX_EDGE_COST) {
        errorEl.textContent = `Informe um custo inteiro entre ${MIN_EDGE_COST} e ${MAX_EDGE_COST}.`;
        errorEl.classList.remove('hidden');
        return;
      }
      errorEl.classList.add('hidden');
      store.editEdgeCost(edge.id, parsed);
    });

    toggleBtn?.addEventListener('click', () => {
      store.toggleEdgeUp(edge.id);
    });
  }

  render(store.getState());
  store.subscribe(render);
}
