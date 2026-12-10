import { isDistanceVectorConverged } from '../core/distanceVector.js';
import { isLinkStateConverged } from '../core/linkState.js';

function getDvStatusText(sim) {
  if (sim.status === 'idle') return { text: 'Não iniciado', cls: 'bg-slate-100 text-slate-600' };
  if (isDistanceVectorConverged(sim.dv)) {
    return { text: 'Convergido', cls: 'bg-emerald-100 text-emerald-800' };
  }
  return { text: 'Convergindo', cls: 'bg-blue-100 text-blue-800' };
}

function getLsStatusText(sim) {
  if (sim.status === 'idle') return { text: 'Não iniciado', cls: 'bg-slate-100 text-slate-600' };
  if (isLinkStateConverged(sim.ls)) {
    return { text: 'Convergido', cls: 'bg-emerald-100 text-emerald-800' };
  }
  if (sim.ls.phase === 'spf') {
    return { text: 'Pronto p/ SPF', cls: 'bg-amber-100 text-amber-800' };
  }
  return { text: 'Inundando LSAs', cls: 'bg-orange-100 text-orange-800' };
}

/**
 * Monta o painel comparativo sticky no topo da coluna direita.
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('./store.js').createStore>} store
 */
export function mountMetricsPanel(container, store) {
  function render(state) {
    const { simulation } = state;
    const { dv, ls } = simulation;
    const dvDone = isDistanceVectorConverged(dv);
    const lsDone = isLinkStateConverged(ls);
    const bothDone = dvDone && lsDone && simulation.status === 'converged';

    const dvStatus = getDvStatusText(simulation);
    const lsStatus = getLsStatusText(simulation);

    const dvLessSteps = bothDone && dv.epoch.steps < ls.epoch.steps;
    const lsLessSteps = bothDone && ls.epoch.steps < dv.epoch.steps;
    const dvLessMsgs = bothDone && dv.epoch.messages < ls.epoch.messages;
    const lsLessMsgs = bothDone && ls.epoch.messages < dv.epoch.messages;

    container.innerHTML = `
      <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div class="flex items-center justify-between mb-2.5">
          <h2 class="text-sm font-bold text-slate-900">Painel Comparativo</h2>
          <span class="text-[11px] text-slate-500">Época atual &amp; acumulados</span>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-lg border border-blue-200 bg-blue-50/50 p-3">
            <div class="flex items-center justify-between gap-1 mb-2">
              <span class="text-xs font-bold text-[#2563eb]">Vetor de Distância</span>
              <span
                data-testid="metrics-dv-status"
                class="text-[11px] font-medium px-2 py-0.5 rounded-full ${dvStatus.cls}"
              >
                ${dvStatus.text}
              </span>
            </div>
            <dl class="space-y-1 text-xs tabular-nums">
              <div class="flex justify-between">
                <dt class="text-slate-600">Passos (época):</dt>
                <dd
                  data-testid="metrics-dv-steps"
                  class="font-bold ${dvLessSteps ? 'text-emerald-700' : 'text-slate-900'}"
                >
                  ${dv.epoch.steps}${dvLessSteps ? ' ★' : ''}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-slate-600">Mensagens (época):</dt>
                <dd
                  data-testid="metrics-dv-messages"
                  class="font-bold ${dvLessMsgs ? 'text-emerald-700' : 'text-slate-900'}"
                >
                  ${dv.epoch.messages}${dvLessMsgs ? ' ★' : ''}
                </dd>
              </div>
              <div class="flex justify-between pt-1 border-t border-blue-100 text-[11px] text-slate-500">
                <dt>Total sessão:</dt>
                <dd>
                  <span data-testid="metrics-dv-total-steps">${dv.totals.steps}</span> passos ·
                  <span data-testid="metrics-dv-total-messages">${dv.totals.messages}</span> msgs
                </dd>
              </div>
            </dl>
          </div>

          <div class="rounded-lg border border-orange-200 bg-orange-50/50 p-3">
            <div class="flex items-center justify-between gap-1 mb-2">
              <span class="text-xs font-bold text-[#f97316]">Estado de Enlace</span>
              <span
                data-testid="metrics-ls-status"
                class="text-[11px] font-medium px-2 py-0.5 rounded-full ${lsStatus.cls}"
              >
                ${lsStatus.text}
              </span>
            </div>
            <dl class="space-y-1 text-xs tabular-nums">
              <div class="flex justify-between">
                <dt class="text-slate-600">Passos (época):</dt>
                <dd
                  data-testid="metrics-ls-steps"
                  class="font-bold ${lsLessSteps ? 'text-emerald-700' : 'text-slate-900'}"
                >
                  ${ls.epoch.steps}${lsLessSteps ? ' ★' : ''}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-slate-600">Mensagens (época):</dt>
                <dd
                  data-testid="metrics-ls-messages"
                  class="font-bold ${lsLessMsgs ? 'text-emerald-700' : 'text-slate-900'}"
                >
                  ${ls.epoch.messages}${lsLessMsgs ? ' ★' : ''}
                </dd>
              </div>
              <div class="flex justify-between pt-1 border-t border-orange-100 text-[11px] text-slate-500">
                <dt>Total sessão:</dt>
                <dd>
                  <span data-testid="metrics-ls-total-steps">${ls.totals.steps}</span> passos ·
                  <span data-testid="metrics-ls-total-messages">${ls.totals.messages}</span> msgs
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    `;
  }

  render(store.getState());
  store.subscribe(render);
}
