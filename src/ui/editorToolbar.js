const MODES = [
  { id: 'select', label: 'Selecionar', testId: 'mode-select' },
  { id: 'add-node', label: '+ Roteador', testId: 'mode-add-node' },
  { id: 'add-edge', label: '+ Enlace', testId: 'mode-add-edge' },
  { id: 'remove', label: 'Remover', testId: 'mode-remove' },
];

/**
 * Monta a barra de ferramentas do editor sobre o grafo e a legenda de cores.
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('./store.js').createStore>} store
 * @param {() => void} onFitZoom
 */
export function mountEditorToolbar(container, store, onFitZoom) {
  function render(state) {
    const modeHints = {
      select: 'Clique em um roteador para ver tabelas ou em um enlace para editar.',
      'add-node': 'Clique no fundo do grafo para adicionar um novo roteador (máx. 12).',
      'add-edge': state.pendingEdgeSource
        ? `Origem ${state.pendingEdgeSource} selecionada — clique no segundo roteador.`
        : 'Clique em dois roteadores para criar um enlace (custo inicial 1).',
      remove: 'Clique em um roteador ou enlace para removê-lo.',
    };

    container.innerHTML = `
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 px-3 py-2.5 flex flex-col gap-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Modos de edição do grafo">
            ${MODES.map((m) => {
              const active = state.mode === m.id;
              const cls = active
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-800';
              return `
                <button
                  type="button"
                  data-testid="${m.testId}"
                  data-mode="${m.id}"
                  aria-pressed="${active ? 'true' : 'false'}"
                  class="${cls} text-xs font-medium rounded-lg px-2.5 py-1.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  ${m.label}
                </button>
              `;
            }).join('')}
          </div>

          <div class="flex items-center gap-3 text-xs text-slate-600">
            <span class="inline-flex items-center gap-1">
              <span class="w-3 h-1 bg-[#2563eb] inline-block rounded"></span> DV
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-3 h-0.5 border-t-2 border-dashed border-[#f97316] inline-block"></span> LS
            </span>
            <span class="inline-flex items-center gap-1">
              <span class="w-3 h-0.5 border-t-2 border-dashed border-[#ef4444] inline-block"></span> Inativo
            </span>
            <button
              type="button"
              data-action="fit-zoom"
              aria-label="Ajustar zoom do grafo"
              class="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-medium rounded-lg px-2.5 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Ajustar zoom
            </button>
          </div>
        </div>
        <p class="text-xs text-slate-500">${modeHints[state.mode] ?? ''}</p>
      </div>
    `;

    container.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.setMode(btn.getAttribute('data-mode'));
      });
    });

    const fitBtn = container.querySelector('[data-action="fit-zoom"]');
    fitBtn?.addEventListener('click', () => onFitZoom());
  }

  render(store.getState());
  store.subscribe(render);
}
