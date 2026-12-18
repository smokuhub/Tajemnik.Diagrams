const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULTS = { width: 800, height: 480, nodeWidth: 150, nodeHeight: 64, radius: 12, className: 'td-diagram', ariaLabel: 'Diagram', interactive: true, animate: true };
let instanceCounter = 0;

function element(doc, name, attrs = {}, text) {
  const node = doc.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || key.startsWith('on')) continue;
    node.setAttribute(key, String(value));
  }
  if (text !== undefined) node.textContent = String(text);
  return node;
}
function assertGraph(nodes, edges) {
  if (!Array.isArray(nodes) || !Array.isArray(edges)) throw new TypeError('nodes and edges must be arrays');
  const ids = new Set();
  for (const node of nodes) {
    if (!node || node.id === undefined || node.id === null) throw new TypeError('Every node requires an id');
    const id = String(node.id);
    if (ids.has(id)) throw new Error(`Duplicate node id: ${id}`);
    ids.add(id);
    if (!Number.isFinite(Number(node.x)) || !Number.isFinite(Number(node.y))) throw new TypeError(`Node ${id} requires finite x and y coordinates`);
  }
  for (const edge of edges) {
    if (!edge || !ids.has(String(edge.from)) || !ids.has(String(edge.to))) throw new Error('Every edge must reference existing from and to node ids');
  }
}

export function create(options = {}) {
  const config = { ...DEFAULTS, ...options };
  const container = config.container;
  if (!container || typeof container.appendChild !== 'function') throw new TypeError('create() requires a DOM container element');
  const doc = container.ownerDocument || globalThis.document;
  if (!doc || typeof doc.createElementNS !== 'function') throw new Error('SVG-capable DOM is required');
  let nodes = (config.nodes || []).map(n => ({ ...n, id: String(n.id) }));
  let edges = (config.edges || []).map(e => ({ ...e, from: String(e.from), to: String(e.to) }));
  assertGraph(nodes, edges);
  let destroyed = false;
  const svg = element(doc, 'svg', { xmlns: SVG_NS, viewBox: `0 0 ${config.width} ${config.height}`, role: 'img', 'aria-label': config.ariaLabel, class: config.className, width: '100%', height: '100%', preserveAspectRatio: 'xMidYMid meet' });
  const defs = element(doc, 'defs');
  const marker = element(doc, 'marker', { id: `td-arrow-${++instanceCounter}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
  marker.append(element(doc, 'path', { d: 'M 0 0 L 10 5 L 0 10 z', class: 'td-arrowhead' }));
  defs.append(marker);
  svg.append(defs);
  const edgeLayer = element(doc, 'g', { class: 'td-edges', 'aria-hidden': 'true' });
  const nodeLayer = element(doc, 'g', { class: 'td-nodes' });
  svg.append(edgeLayer, nodeLayer);
  container.appendChild(svg);

  function point(node, side) {
    const w = Number(node.width || config.nodeWidth);
    if (side === 'left') return [Number(node.x) - w / 2, Number(node.y)];
    if (side === 'right') return [Number(node.x) + w / 2, Number(node.y)];
    return [Number(node.x), Number(node.y)];
  }
  function render() {
    edgeLayer.replaceChildren();
    nodeLayer.replaceChildren();
    const byId = new Map(nodes.map(n => [n.id, n]));
    for (const edge of edges) {
      const a = byId.get(edge.from), b = byId.get(edge.to);
      const [x1, y1] = point(a, 'right'), [x2, y2] = point(b, 'left');
      const dx = Math.max(36, Math.abs(x2 - x1) * 0.45);
      edgeLayer.append(element(doc, 'path', { d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`, class: `td-edge${edge.animated && config.animate ? ' td-edge--animated' : ''}`, fill: 'none', 'marker-end': `url(#${marker.id})`, 'data-from': edge.from, 'data-to': edge.to }));
      if (edge.label) edgeLayer.append(element(doc, 'text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 8, class: 'td-edge-label', 'text-anchor': 'middle' }, edge.label));
    }
    for (const node of nodes) {
      const w = Number(node.width || config.nodeWidth), h = Number(node.height || config.nodeHeight);
      const group = element(doc, 'g', { class: `td-node${node.className ? ` ${node.className}` : ''}`, transform: `translate(${Number(node.x) - w / 2} ${Number(node.y) - h / 2})`, 'data-node-id': node.id, tabindex: config.interactive ? 0 : undefined, role: config.interactive ? 'button' : undefined, 'aria-label': node.label || node.id });
      group.append(element(doc, 'rect', { width: w, height: h, rx: config.radius, class: 'td-node__shape' }));
      group.append(element(doc, 'text', { x: w / 2, y: h / 2, class: 'td-node__label', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, node.label || node.id));
      if (config.interactive) {
        const activate = () => { if (typeof config.onNodeClick === 'function') config.onNodeClick({ ...node }); };
        group.addEventListener('click', activate);
        group.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
      }
      nodeLayer.append(group);
    }
  }
  render();
  return {
    element: svg,
    update(next = {}) {
      if (destroyed) throw new Error('Diagram has been destroyed');
      if (next.nodes) nodes = next.nodes.map(n => ({ ...n, id: String(n.id) }));
      if (next.edges) edges = next.edges.map(e => ({ ...e, from: String(e.from), to: String(e.to) }));
      assertGraph(nodes, edges);
      render();
      return this;
    },
    select(id) { return [...nodeLayer.children].find(n => n.getAttribute('data-node-id') === String(id)) || null; },
    destroy() { if (destroyed) return; destroyed = true; svg.remove(); }
  };
}

export default { create };
