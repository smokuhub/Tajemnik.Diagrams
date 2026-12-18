const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULTS = { width: 800, height: 480, nodeWidth: 150, nodeHeight: 64, radius: 12, className: 'td-diagram', ariaLabel: 'Diagram', interactive: true, animate: true };
let instance = 0;

function element(doc, name, attrs = {}, text) {
  const node = doc.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || /^on/i.test(key)) continue;
    node.setAttribute(key, String(value));
  }
  if (text !== undefined) node.textContent = String(text);
  return node;
}
function validateSize(value, name) {
  if (!Number.isFinite(value) || value <= 0) throw new TypeError(name + ' must be a positive finite number');
}
function normalizeGraph(nodes, edges) {
  if (!Array.isArray(nodes) || !Array.isArray(edges)) throw new TypeError('nodes and edges must be arrays');
  const normalizedNodes = nodes.map(node => {
    if (!node || node.id === undefined || node.id === null || String(node.id) === '') throw new TypeError('Every node requires a non-empty id');
    const normalized = { ...node, id: String(node.id) };
    if (!Number.isFinite(Number(normalized.x)) || !Number.isFinite(Number(normalized.y))) throw new TypeError('Node ' + normalized.id + ' requires finite x and y coordinates');
    if (normalized.width !== undefined) validateSize(Number(normalized.width), 'Node ' + normalized.id + ' width');
    if (normalized.height !== undefined) validateSize(Number(normalized.height), 'Node ' + normalized.id + ' height');
    return normalized;
  });
  const ids = new Set(normalizedNodes.map(node => node.id));
  if (ids.size !== normalizedNodes.length) throw new Error('Node ids must be unique');
  const normalizedEdges = edges.map(edge => {
    if (!edge || edge.from === undefined || edge.to === undefined) throw new TypeError('Every edge requires from and to ids');
    const normalized = { ...edge, from: String(edge.from), to: String(edge.to) };
    if (!ids.has(normalized.from) || !ids.has(normalized.to)) throw new Error('Every edge must reference existing from and to node ids');
    return normalized;
  });
  return { nodes: normalizedNodes, edges: normalizedEdges };
}

export function create(options = {}) {
  const config = { ...DEFAULTS, ...options };
  const container = config.container;
  if (!container || typeof container.appendChild !== 'function') throw new TypeError('create() requires a DOM container element');
  const doc = container.ownerDocument || globalThis.document;
  if (!doc || typeof doc.createElementNS !== 'function') throw new Error('SVG-capable DOM is required');
  for (const key of ['width', 'height', 'nodeWidth', 'nodeHeight']) validateSize(Number(config[key]), key);
  if (!Number.isFinite(Number(config.radius)) || Number(config.radius) < 0) throw new TypeError('radius must be a non-negative finite number');
  let { nodes, edges } = normalizeGraph(config.nodes || [], config.edges || []);
  let destroyed = false;
  const svg = element(doc, 'svg', { xmlns: SVG_NS, viewBox: '0 0 ' + config.width + ' ' + config.height, role: 'img', 'aria-label': config.ariaLabel, class: config.className, width: '100%', height: '100%', preserveAspectRatio: 'xMidYMid meet' });
  const defs = element(doc, 'defs');
  const markerId = 'td-arrow-' + (++instance);
  const marker = element(doc, 'marker', { id: markerId, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
  marker.append(element(doc, 'path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'td-arrowhead' }));
  defs.append(marker);
  svg.append(defs);
  const edgeLayer = element(doc, 'g', { class: 'td-edges', 'aria-hidden': 'true' });
  const nodeLayer = element(doc, 'g', { class: 'td-nodes' });
  svg.append(edgeLayer, nodeLayer);
  container.appendChild(svg);

  function dimensions(node) { return [Number(node.width ?? config.nodeWidth), Number(node.height ?? config.nodeHeight)]; }
  function render() {
    edgeLayer.replaceChildren();
    nodeLayer.replaceChildren();
    const byId = new Map(nodes.map(node => [node.id, node]));
    for (const edge of edges) {
      const from = byId.get(edge.from), to = byId.get(edge.to);
      const [fw] = dimensions(from), [tw] = dimensions(to);
      const forward = Number(to.x) >= Number(from.x);
      const sx = Number(from.x) + (forward ? fw : -fw) / 2;
      const tx = Number(to.x) - (forward ? tw : -tw) / 2;
      const sy = Number(from.y), ty = Number(to.y);
      const bend = Math.max(36, Math.abs(tx - sx) * 0.45);
      const curve = forward
        ? 'M ' + sx + ' ' + sy + ' C ' + (sx + bend) + ' ' + sy + ', ' + (tx - bend) + ' ' + ty + ', ' + tx + ' ' + ty
        : 'M ' + sx + ' ' + sy + ' C ' + (sx - bend) + ' ' + sy + ', ' + (tx + bend) + ' ' + ty + ', ' + tx + ' ' + ty;
      edgeLayer.append(element(doc, 'path', { d: curve, class: 'td-edge' + (edge.animated && config.animate ? ' td-edge--animated' : ''), fill: 'none', 'marker-end': 'url(#' + markerId + ')', 'data-from': edge.from, 'data-to': edge.to }));
      if (edge.label !== undefined && edge.label !== null && edge.label !== '') {
        edgeLayer.append(element(doc, 'text', { x: (sx + tx) / 2, y: (sy + ty) / 2 - 8, class: 'td-edge-label', 'text-anchor': 'middle' }, edge.label));
      }
    }
    for (const node of nodes) {
      const [width, height] = dimensions(node);
      const group = element(doc, 'g', { class: 'td-node' + (node.className ? ' ' + node.className : ''), transform: 'translate(' + (Number(node.x) - width / 2) + ' ' + (Number(node.y) - height / 2) + ')', 'data-node-id': node.id, tabindex: config.interactive ? 0 : undefined, role: config.interactive ? 'button' : undefined, 'aria-label': node.label ?? node.id });
      group.append(element(doc, 'rect', { width, height, rx: config.radius, class: 'td-node__shape' }));
      group.append(element(doc, 'text', { x: width / 2, y: height / 2, class: 'td-node__label', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, node.label ?? node.id));
      if (config.interactive) {
        const activate = () => { if (typeof config.onNodeClick === 'function') config.onNodeClick({ ...node }); };
        group.addEventListener('click', activate);
        group.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); }
        });
      }
      nodeLayer.append(group);
    }
  }
  render();
  return {
    element: svg,
    update(next = {}) {
      if (destroyed) throw new Error('Diagram has been destroyed');
      const candidate = normalizeGraph(next.nodes === undefined ? nodes : next.nodes, next.edges === undefined ? edges : next.edges);
      nodes = candidate.nodes;
      edges = candidate.edges;
      render();
      return this;
    },
    select(id) { return [...nodeLayer.children].find(node => node.getAttribute('data-node-id') === String(id)) || null; },
    destroy() { if (destroyed) return; destroyed = true; svg.remove(); }
  };
}

export default { create };
