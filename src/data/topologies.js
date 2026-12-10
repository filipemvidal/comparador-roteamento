/**
 * Topologias clássicas pré-carregadas para comparação DV vs. LS.
 * Exporta apenas dados congelados (sem lógica de simulação).
 */

/**
 * Congela recursivamente objetos e arrays.
 * @template T
 * @param {T} obj
 * @returns {T}
 */
function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const value of Object.values(obj)) {
      deepFreeze(value);
    }
  }
  return obj;
}

const RAW_TOPOLOGIES = [
  {
    id: 'ospf7',
    name: 'Backbone OSPF (R1–R7)',
    description:
      'Topologia estilo OSPF com 7 roteadores, caminhos redundantes e múltiplos saltos assimétricos.',
    scenarios: [
      'Execute tudo para ver DV (5 passos / 80 msgs) vs. LS (5 passos / 98 msgs).',
      'Após convergir, derrube o enlace R3–R5 e observe a rota R1→R7 mudar para R1→R2→R4→R6→R7 (custo 13).',
    ],
    nodes: [
      { id: 'R1', label: 'R1', position: { x: 100, y: 200 } },
      { id: 'R2', label: 'R2', position: { x: 250, y: 80 } },
      { id: 'R3', label: 'R3', position: { x: 250, y: 320 } },
      { id: 'R4', label: 'R4', position: { x: 420, y: 80 } },
      { id: 'R5', label: 'R5', position: { x: 420, y: 320 } },
      { id: 'R6', label: 'R6', position: { x: 590, y: 200 } },
      { id: 'R7', label: 'R7', position: { x: 740, y: 200 } },
    ],
    edges: [
      { id: 'R1-R2', source: 'R1', target: 'R2', cost: 2, up: true },
      { id: 'R1-R3', source: 'R1', target: 'R3', cost: 2, up: true },
      { id: 'R2-R3', source: 'R2', target: 'R3', cost: 1, up: true },
      { id: 'R2-R4', source: 'R2', target: 'R4', cost: 7, up: true },
      { id: 'R3-R5', source: 'R3', target: 'R5', cost: 3, up: true },
      { id: 'R4-R5', source: 'R4', target: 'R5', cost: 2, up: true },
      { id: 'R4-R6', source: 'R4', target: 'R6', cost: 1, up: true },
      { id: 'R5-R6', source: 'R5', target: 'R6', cost: 5, up: true },
      { id: 'R5-R7', source: 'R5', target: 'R7', cost: 8, up: true },
      { id: 'R6-R7', source: 'R6', target: 'R7', cost: 3, up: true },
    ],
  },
  {
    id: 'loop5',
    name: 'Laço clássico (contagem ao infinito)',
    description:
      'Triângulo A–B–C ligado a uma cauda C–D–E, ideal para observar loops e contagem ao infinito até 16 no Vetor de Distância.',
    scenarios: [
      'Execute até convergir e depois derrube o enlace C–D.',
      'Avance passo a passo para ver o loop A→B→A no DV e a contagem até ∞ (16) em 15 passos, enquanto o LS reconverge em 3 passos.',
    ],
    nodes: [
      { id: 'A', label: 'A', position: { x: 100, y: 100 } },
      { id: 'B', label: 'B', position: { x: 100, y: 300 } },
      { id: 'C', label: 'C', position: { x: 280, y: 200 } },
      { id: 'D', label: 'D', position: { x: 460, y: 200 } },
      { id: 'E', label: 'E', position: { x: 640, y: 200 } },
    ],
    edges: [
      { id: 'A-B', source: 'A', target: 'B', cost: 1, up: true },
      { id: 'A-C', source: 'A', target: 'C', cost: 1, up: true },
      { id: 'B-C', source: 'B', target: 'C', cost: 1, up: true },
      { id: 'C-D', source: 'C', target: 'D', cost: 1, up: true },
      { id: 'D-E', source: 'D', target: 'E', cost: 1, up: true },
    ],
  },
  {
    id: 'kurose6',
    name: 'Livro-texto (Kurose & Ross, u–z)',
    description:
      'Grafo clássico de 6 roteadores (u–z) da literatura de redes, ótimo para inspecionar a árvore SPF do Dijkstra e reações a mudanças de custo.',
    scenarios: [
      'Execute tudo para conferir a tabela clássica do roteador u (z via x com custo 4).',
      'Eleve o custo do enlace x–y para 15 após convergir e veja u→z mudar para u→x→w→y→z (custo 7).',
    ],
    nodes: [
      { id: 'u', label: 'u', position: { x: 100, y: 200 } },
      { id: 'v', label: 'v', position: { x: 250, y: 80 } },
      { id: 'w', label: 'w', position: { x: 420, y: 80 } },
      { id: 'x', label: 'x', position: { x: 250, y: 320 } },
      { id: 'y', label: 'y', position: { x: 420, y: 320 } },
      { id: 'z', label: 'z', position: { x: 570, y: 200 } },
    ],
    edges: [
      { id: 'u-v', source: 'u', target: 'v', cost: 2, up: true },
      { id: 'u-w', source: 'u', target: 'w', cost: 5, up: true },
      { id: 'u-x', source: 'u', target: 'x', cost: 1, up: true },
      { id: 'v-w', source: 'v', target: 'w', cost: 3, up: true },
      { id: 'v-x', source: 'v', target: 'x', cost: 2, up: true },
      { id: 'w-x', source: 'w', target: 'x', cost: 3, up: true },
      { id: 'w-y', source: 'w', target: 'y', cost: 1, up: true },
      { id: 'w-z', source: 'w', target: 'z', cost: 5, up: true },
      { id: 'x-y', source: 'x', target: 'y', cost: 1, up: true },
      { id: 'y-z', source: 'y', target: 'z', cost: 2, up: true },
    ],
  },
];

/** Lista imutável das 3 topologias pré-carregadas. */
export const TOPOLOGIES = deepFreeze(RAW_TOPOLOGIES);

/**
 * Retorna uma cópia mutável da topologia solicitada pelo identificador.
 *
 * @param {string} id
 * @returns {import('../core/types.js').Topology}
 */
export function getTopology(id) {
  const found = TOPOLOGIES.find((topo) => topo.id === id);
  if (!found) {
    throw new Error(`Topologia "${id}" não encontrada.`);
  }
  return structuredClone(found);
}
