/**
 * Monta o esqueleto DOM principal em duas colunas (grafo à esquerda; controles/métricas/tabelas à direita).
 *
 * @param {HTMLElement} root
 */
export function createLayout(root) {
  root.innerHTML = `
    <div class="min-h-screen bg-slate-100 text-slate-800 flex flex-col">
      <header class="h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between shrink-0">
        <div>
          <h1 class="text-lg font-bold text-slate-900 leading-tight">
            Comparador Visual de Algoritmos de Roteamento
          </h1>
          <p class="text-xs text-slate-500">
            Vetor de Distância (Bellman-Ford) vs. Estado de Enlace (Dijkstra / SPF)
          </p>
        </div>
        <div class="hidden sm:flex items-center gap-4 text-xs text-slate-600">
          <span class="inline-flex items-center gap-1.5">
            <span class="w-3 h-1 bg-[#2563eb] inline-block rounded"></span>
            Vetor de Distância (DV)
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="w-3 h-0.5 border-t-2 border-dashed border-[#f97316] inline-block"></span>
            Estado de Enlace (LS)
          </span>
        </div>
      </header>

      <main class="flex-1 flex flex-col lg:flex-row">
        <section
          aria-label="Área do grafo interativo"
          class="w-full lg:w-3/5 h-[62vh] lg:h-[calc(100vh-4rem)] p-3 lg:p-4 flex flex-col gap-3"
        >
          <div id="slot-editor" class="shrink-0"></div>
          <div class="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 relative overflow-hidden">
            <div id="cy-container" class="w-full h-full"></div>
          </div>
        </section>

        <aside
          aria-label="Painel de controle e comparação"
          class="w-full lg:w-2/5 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto p-3 lg:p-4 lg:pl-0 flex flex-col gap-3"
        >
          <div id="slot-metrics" class="sticky top-0 z-10"></div>
          <div id="slot-controls"></div>
          <div id="slot-route"></div>
          <div id="slot-edge"></div>
          <div id="slot-tables"></div>
          <div id="slot-log"></div>
        </aside>
      </main>
    </div>
  `;

  return {
    editor: root.querySelector('#slot-editor'),
    cyContainer: root.querySelector('#cy-container'),
    metrics: root.querySelector('#slot-metrics'),
    controls: root.querySelector('#slot-controls'),
    route: root.querySelector('#slot-route'),
    edge: root.querySelector('#slot-edge'),
    tables: root.querySelector('#slot-tables'),
    log: root.querySelector('#slot-log'),
  };
}
