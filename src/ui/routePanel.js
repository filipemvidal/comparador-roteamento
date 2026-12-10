function formatRouteTrace(trace) {
  const path = trace.hops.length > 0 ? trace.hops.join(' → ') : '—';
  switch (trace.status) {
    case 'ok':
      return {
        text: `${path} (custo ${trace.cost ?? 0})`,
        badge: '',
        cls: 'text-slate-800',
      };
    case 'loop':
      return {
        text: path,
        badge: 'LOOP!',
        cls: 'text-red-600 font-semibold',
      };
    case 'unreachable':
      return {
        text: trace.hops.length > 1 ? `${path} · inalcançável (∞)` : 'inalcançável (∞)',
        badge: '∞',
        cls: 'text-red-600',
      };
    case 'no-table':
      return {
        text: 'aguardando SPF',
        badge: '',
        cls: 'text-slate-500 italic',
      };
    case 'link-down':
      return {
        text: `${path} · enlace inativo`,
        badge: 'queda',
        cls: 'text-red-600',
      };
    default:
      return { text: path, badge: '', cls: 'text-slate-700' };
  }
}

/**
 * Monta o painel de seleção Origem/Destino e exibição comparativa das rotas.
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('./store.js').createStore>} store
 */
export function mountRoutePanel(container, store) {
  function render(state) {
    const nodes = state.graph.nodes;
    const dvFmt = formatRouteTrace(state.routes.dv);
    const lsFmt = formatRouteTrace(state.routes.ls);

    container.innerHTML = `
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <h2 class="text-sm font-bold text-slate-900 mb-2.5">Rota Origem → Destino</h2>

        <div class="grid grid-cols-2 gap-2 mb-3">
          <div>
            <label for="select-source" class="block text-xs font-medium text-emerald-700 mb-1">
              Origem
            </label>
            <select
              id="select-source"
              data-testid="select-source"
              class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              ${nodes
                .map(
                  (n) =>
                    `<option value="${n.id}" ${n.id === state.routeSource ? 'selected' : ''}>${n.id}</option>`,
                )
                .join('')}
            </select>
          </div>
          <div>
            <label for="select-destination" class="block text-xs font-medium text-rose-700 mb-1">
              Destino
            </label>
            <select
              id="select-destination"
              data-testid="select-destination"
              class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              ${nodes
                .map(
                  (n) =>
                    `<option value="${n.id}" ${n.id === state.routeDestination ? 'selected' : ''}>${n.id}</option>`,
                )
                .join('')}
            </select>
          </div>
        </div>

        <div class="space-y-1.5 text-xs">
          <div data-testid="route-dv" class="flex items-center justify-between gap-2 rounded-lg bg-blue-50/70 px-2.5 py-2 border border-blue-100">
            <span class="font-bold text-[#2563eb] shrink-0">DV:</span>
            <span class="${dvFmt.cls} flex-1 break-words">${dvFmt.text}</span>
            ${
              dvFmt.badge
                ? `<span class="px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold shrink-0">${dvFmt.badge}</span>`
                : ''
            }
          </div>
          <div data-testid="route-ls" class="flex items-center justify-between gap-2 rounded-lg bg-orange-50/70 px-2.5 py-2 border border-orange-100">
            <span class="font-bold text-[#f97316] shrink-0">LS:</span>
            <span class="${lsFmt.cls} flex-1 break-words">${lsFmt.text}</span>
            ${
              lsFmt.badge
                ? `<span class="px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold shrink-0">${lsFmt.badge}</span>`
                : ''
            }
          </div>
        </div>
      </div>
    `;

    const srcEl = container.querySelector('#select-source');
    const dstEl = container.querySelector('#select-destination');
    srcEl?.addEventListener('change', () => {
      store.setRoute(srcEl.value, dstEl.value);
    });
    dstEl?.addEventListener('change', () => {
      store.setRoute(srcEl.value, dstEl.value);
    });
  }

  render(store.getState());
  store.subscribe(render);
}
