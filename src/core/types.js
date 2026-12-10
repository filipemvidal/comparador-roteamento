/**
 * Definições JSDoc (@typedef) dos schemas do núcleo lógico.
 * Fonte única da verdade: seção 3 de docs/especificacao.md.
 */

/** @typedef {{ id: string, label: string, position: { x: number, y: number } }} Node */

/** @typedef {{ id: string, source: string, target: string, cost: number, up: boolean }} Edge */

/** @typedef {{ nodes: Node[], edges: Edge[] }} Graph */

/** @typedef {{
 *   id: string,
 *   name: string,
 *   description: string,
 *   nodes: Node[],
 *   edges: Edge[],
 *   scenarios: string[]
 * }} Topology */

/** @typedef {{ destination: string, cost: number, nextHop: string | null }} RouteEntry */

/** @typedef {{ owner: string, algorithm: 'dv' | 'ls', entries: RouteEntry[] }} RoutingTable */

/** @typedef {{
 *   table: Object<string, { cost: number, nextHop: string | null }>,
 *   neighborVectors: Object<string, Object<string, number>>,
 *   dirty: boolean
 * }} DVRouterState */

/** @typedef {{
 *   routers: Object<string, DVRouterState>,
 *   stepIndex: number,
 *   epoch: { steps: number, messages: number },
 *   totals: { steps: number, messages: number }
 * }} DVState */

/** @typedef {{ origin: string, seq: number, links: { neighbor: string, cost: number }[] }} LSA */

/** @typedef {{ at: string, lsaOrigin: string, exclude: string | null, only: string | null }} FloodItem */

/** @typedef {{
 *   lsdb: Object<string, LSA>,
 *   seqOwn: number,
 *   spt: {
 *     dist: Object<string, number>,
 *     firstHop: Object<string, string | null>,
 *     prev: Object<string, string | null>,
 *     order: string[]
 *   } | null,
 *   table: Object<string, { cost: number, nextHop: string | null }> | null
 * }} LSRouterState */

/** @typedef {{
 *   routers: Object<string, LSRouterState>,
 *   pending: FloodItem[],
 *   phase: 'flooding' | 'spf' | 'converged',
 *   stepIndex: number,
 *   epoch: { steps: number, messages: number },
 *   totals: { steps: number, messages: number }
 * }} LSState */

/** @typedef {{
 *   from: string,
 *   to: string,
 *   kind: 'vector' | 'lsa',
 *   lsaOrigin?: string,
 *   accepted?: boolean
 * }} Transmission */

/** @typedef {{
 *   algorithm: 'dv' | 'ls',
 *   index: number,
 *   phase: 'dv-round' | 'ls-flood' | 'ls-spf',
 *   messages: number,
 *   transmissions: Transmission[],
 *   changedRouters: string[],
 *   converged: boolean,
 *   description: string
 * }} SimulationStep */

/** @typedef {{ type: 'cost', edgeId: string, cost: number }
 *          | { type: 'down', edgeId: string }
 *          | { type: 'up', edgeId: string }} TopologyChange */

/** @typedef {{
 *   graph: Graph,
 *   dv: DVState,
 *   ls: LSState,
 *   status: 'idle' | 'running' | 'converged',
 *   lastSteps: { dv: SimulationStep | null, ls: SimulationStep | null },
 *   history: SimulationStep[]
 * }} Simulation */

/** @typedef {{
 *   status: 'ok' | 'unreachable' | 'loop' | 'no-table' | 'link-down',
 *   hops: string[],
 *   cost: number | null
 * }} RouteTrace */

export {};
