/**
 * Constantes globais do núcleo lógico de roteamento.
 * Todos os limites numéricos do simulador são centralizados aqui.
 */

/** Custo considerado infinito no Vetor de Distância (teto de contagem ao infinito). */
export const INFINITY_COST = 16;

/** Custo mínimo permitido para um enlace ativo/inativo. */
export const MIN_EDGE_COST = 1;

/** Custo máximo permitido para um enlace. */
export const MAX_EDGE_COST = 15;

/** Quantidade máxima de roteadores suportada no grafo. */
export const MAX_ROUTERS = 12;

/** Trava de segurança de passos por execução automática ("Executar Tudo"). */
export const MAX_STEPS_PER_RUN = 200;
