/**
 * Monta o histórico textual dos últimos 50 passos executados (mais recente no topo).
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('./store.js').createStore>} store
 */
export function mountStepLog(container, store) {
  function render(state) {
    const items = state.simulation.history.slice(-50).reverse();

    container.innerHTML = `
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div class="flex items-center justify-between mb-2">
          <h2 class="text-sm font-bold text-slate-900">Log de Passos</h2>
          <span class="text-[11px] text-slate-500 tabular-nums">${state.simulation.history.length} eventos</span>
        </div>
        <ul data-testid="step-log" class="max-h-52 overflow-y-auto space-y-1.5 text-xs">
          ${
            items.length === 0
              ? '<li class="text-slate-400 italic">Nenhum passo executado ainda.</li>'
              : items
                  .map((step) => {
                    const isDv = step.algorithm === 'dv';
                    const badgeCls = isDv
                      ? 'bg-blue-100 text-[#2563eb]'
                      : 'bg-orange-100 text-[#f97316]';
                    return `
                      <li class="flex items-start gap-2 rounded-md bg-slate-50 px-2.5 py-1.5 border border-slate-100">
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${badgeCls}">
                          ${step.algorithm}
                        </span>
                        <span class="text-slate-700 leading-snug">${step.description}</span>
                      </li>
                    `;
                  })
                  .join('')
          }
        </ul>
      </div>
    `;
  }

  render(store.getState());
  store.subscribe(render);
}
