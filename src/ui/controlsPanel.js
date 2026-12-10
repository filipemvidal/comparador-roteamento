import { TOPOLOGIES } from '../data/topologies.js';

const SPEEDS = [
  { value: 800, label: 'Lento (800 ms)' },
  { value: 400, label: 'Normal (400 ms)' },
  { value: 100, label: 'Rápido (100 ms)' },
  { value: 0, label: 'Instantâneo (0 ms)' },
];

const ANIM_FILTERS = [
  { value: 'both', label: 'Ambos' },
  { value: 'dv', label: 'Somente DV' },
  { value: 'ls', label: 'Somente LS' },
];

/**
 * Monta o painel de controle de topologia e execução passo a passo.
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('./store.js').createStore>} store
 */
export function mountControlsPanel(container, store) {
  function render(state) {
    const isConverged = state.simulation.status === 'converged';
    const isAuto = state.autoRunning;

    const noticeHtml = state.notice
      ? `<div
          data-testid="notice"
          role="status"
          class="mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
            state.notice.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
          }"
        >
          ${state.notice.text}
        </div>`
      : `<div data-testid="notice" class="hidden"></div>`;

    container.innerHTML = `
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div class="flex flex-col gap-3">
          <div>
            <label for="select-topology" class="block text-xs font-semibold text-slate-700 mb-1">
              Topologia pré-carregada
            </label>
            <select
              id="select-topology"
              data-testid="select-topology"
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              ${TOPOLOGIES.map(
                (t) =>
                  `<option value="${t.id}" ${t.id === state.topologyId ? 'selected' : ''}>${t.name}</option>`,
              ).join('')}
            </select>
            <p class="mt-1.5 text-xs text-slate-600">${state.topology.description}</p>
            <p class="mt-1 text-[11px] text-slate-500">
              <strong>Dica:</strong> ${state.topology.scenarios[0] ?? ''}
            </p>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <button
              type="button"
              data-testid="btn-step"
              ${isConverged || isAuto ? 'disabled' : ''}
              class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold rounded-lg px-3 py-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Próximo Passo
            </button>
            <button
              type="button"
              data-testid="btn-run-all"
              ${isConverged && !isAuto ? 'disabled' : ''}
              class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold rounded-lg px-3 py-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              ${isAuto ? 'Pausar' : 'Executar Tudo'}
            </button>
            <button
              type="button"
              data-testid="btn-reset"
              class="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs sm:text-sm font-semibold rounded-lg px-3 py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Resetar
            </button>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div>
              <label for="select-speed" class="block text-xs font-medium text-slate-600 mb-1">
                Velocidade
              </label>
              <select
                id="select-speed"
                data-testid="select-speed"
                class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                ${SPEEDS.map(
                  (s) =>
                    `<option value="${s.value}" ${s.value === state.speedMs ? 'selected' : ''}>${s.label}</option>`,
                ).join('')}
              </select>
            </div>
            <div>
              <label for="select-anim" class="block text-xs font-medium text-slate-600 mb-1">
                Animar
              </label>
              <select
                id="select-anim"
                data-testid="select-anim"
                class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                ${ANIM_FILTERS.map(
                  (f) =>
                    `<option value="${f.value}" ${f.value === state.animFilter ? 'selected' : ''}>${f.label}</option>`,
                ).join('')}
              </select>
            </div>
          </div>
        </div>
        ${noticeHtml}
      </div>
    `;

    container.querySelector('#select-topology')?.addEventListener('change', (e) => {
      store.loadTopology(e.target.value);
    });
    container.querySelector('[data-testid="btn-step"]')?.addEventListener('click', () => {
      store.step();
    });
    container.querySelector('[data-testid="btn-run-all"]')?.addEventListener('click', () => {
      store.toggleRunAll();
    });
    container.querySelector('[data-testid="btn-reset"]')?.addEventListener('click', () => {
      store.reset();
    });
    container.querySelector('#select-speed')?.addEventListener('change', (e) => {
      store.setSpeed(Number(e.target.value));
    });
    container.querySelector('#select-anim')?.addEventListener('change', (e) => {
      store.setAnimFilter(e.target.value);
    });
  }

  render(store.getState());
  store.subscribe(render);
}
