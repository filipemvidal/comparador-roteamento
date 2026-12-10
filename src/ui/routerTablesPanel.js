import { INFINITY_COST } from '../core/constants.js';
import { getDistanceVectorTable } from '../core/distanceVector.js';
import { getLinkStateTable } from '../core/linkState.js';

function formatCost(cost, nextHop, algorithm) {
  if (nextHop === null && cost >= INFINITY_COST) return '∞';
  if (algorithm === 'dv' && cost >= INFINITY_COST) return '∞';
  return String(cost);
}

function renderTableRows(entries, prevEntries, algorithm, showDiff) {
  const prevByDest = new Map((prevEntries ?? []).map((e) => [e.destination, e]));

  return entries
    .map((entry) => {
      const prev = prevByDest.get(entry.destination);
      const changed =
        showDiff &&
        (!prev || prev.cost !== entry.cost || prev.nextHop !== entry.nextHop);
      const isInf = entry.nextHop === null && entry.cost >= INFINITY_COST;
      const rowCls = changed
        ? algorithm === 'dv'
          ? 'bg-blue-50 font-semibold'
          : 'bg-orange-50 font-semibold'
        : '';
      return `
        <tr class="border-t border-slate-100 ${rowCls}">
          <td class="py-1 px-2 font-medium text-slate-800">${entry.destination}</td>
          <td class="py-1 px-2 tabular-nums ${isInf ? 'text-red-600 font-semibold' : 'text-slate-700'}">
            ${formatCost(entry.cost, entry.nextHop, algorithm)}
          </td>
          <td class="py-1 px-2 text-slate-700">${entry.nextHop ?? '—'}</td>
        </tr>
      `;
    })
    .join('');
}

/**
 * Monta o painel com as tabelas de roteamento DV e LS do roteador selecionado.
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('./store.js').createStore>} store
 */
export function mountRouterTablesPanel(container, store) {
  function render(state) {
    const routerId = state.selectedRouterId;
    if (!routerId) {
      container.innerHTML = `
        <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <h2 class="text-sm font-bold text-slate-900 mb-1">Tabelas de Roteamento</h2>
          <p class="text-xs text-slate-500">Clique em um roteador no grafo para inspecionar suas tabelas DV e LS.</p>
          <div data-testid="table-dv" class="hidden"></div>
          <div data-testid="table-ls" class="hidden"></div>
        </div>
      `;
      return;
    }

    const dvTable = getDistanceVectorTable(state.simulation.dv, routerId);
    const lsTable = getLinkStateTable(state.simulation.ls, routerId);
    const showDiff = state.stepTick > 0;
    const prevDv = state.previousTables.dv[routerId];
    const prevLs = state.previousTables.ls[routerId];

    const lsRouter = state.simulation.ls.routers[routerId];
    const lsdbCount = Object.keys(lsRouter?.lsdb ?? {}).length;
    const totalNodes = state.graph.nodes.length;
    const phaseLabel =
      state.simulation.ls.phase === 'flooding'
        ? 'Inundação'
        : state.simulation.ls.phase === 'spf'
          ? 'Pronto p/ SPF'
          : 'Convergido';
    const spfOrder = lsRouter?.spt?.order?.length
      ? lsRouter.spt.order.join(' → ')
      : 'aguardando SPF';

    container.innerHTML = `
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-sm font-bold text-slate-900">
            Tabelas do Roteador <span class="text-amber-600">${routerId}</span>
          </h2>
          <span class="text-[11px] text-slate-500">
            LSDB ${lsdbCount}/${totalNodes} · ${phaseLabel}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="rounded-lg border border-blue-200 overflow-hidden">
            <div class="bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-[#2563eb]">
              Vetor de Distância (DV)
            </div>
            <table data-testid="table-dv" class="w-full text-xs text-left">
              <thead class="bg-slate-50 text-slate-500">
                <tr>
                  <th class="py-1 px-2 font-medium">Destino</th>
                  <th class="py-1 px-2 font-medium">Custo</th>
                  <th class="py-1 px-2 font-medium">Próx. salto</th>
                </tr>
              </thead>
              <tbody>
                ${renderTableRows(dvTable.entries, prevDv, 'dv', showDiff)}
              </tbody>
            </table>
          </div>

          <div class="rounded-lg border border-orange-200 overflow-hidden">
            <div class="bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-[#f97316]">
              Estado de Enlace (LS)
            </div>
            ${
              lsTable.entries.length === 0
                ? `<div data-testid="table-ls" class="p-3 text-xs text-slate-500 italic">Aguardando cálculo SPF (Dijkstra)…</div>`
                : `<table data-testid="table-ls" class="w-full text-xs text-left">
                    <thead class="bg-slate-50 text-slate-500">
                      <tr>
                        <th class="py-1 px-2 font-medium">Destino</th>
                        <th class="py-1 px-2 font-medium">Custo</th>
                        <th class="py-1 px-2 font-medium">Próx. salto</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${renderTableRows(lsTable.entries, prevLs, 'ls', showDiff)}
                    </tbody>
                  </table>`
            }
          </div>
        </div>

        <p class="mt-2.5 text-[11px] text-slate-500">
          <strong>Ordem SPF (Dijkstra):</strong> ${spfOrder}
        </p>
      </div>
    `;
  }

  render(store.getState());
  store.subscribe(render);
}
