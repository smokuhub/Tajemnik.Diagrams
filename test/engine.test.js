import test from 'node:test';
import assert from 'node:assert/strict';
import { create } from '../src/index.js';

class Node {
  constructor(tag, doc) { this.tagName = tag; this.ownerDocument = doc; this.attributes = {}; this.children = []; this.parentNode = null; this.textContent = ''; this.listeners = {}; }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  getAttribute(key) { return this.attributes[key] ?? null; }
  append(...items) { for (const item of items) { item.parentNode = this; this.children.push(item); } }
  appendChild(item) { this.append(item); return item; }
  replaceChildren(...items) { this.children = []; this.append(...items); }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(item => item !== this); }
  dispatch(type, event = {}) { for (const fn of this.listeners[type] || []) fn(event); }
}
const doc = { createElementNS(_ns, tag) { return new Node(tag, doc); } };
const fixture = () => new Node('div', doc);
const graph = { nodes: [{ id: 'a', label: 'Alpha', x: 100, y: 100 }, { id: 'b', label: 'Beta', x: 350, y: 100 }], edges: [{ from: 'a', to: 'b', label: 'next', animated: true }] };

test('creates SVG graph, edge and nodes', () => { const c = fixture(); const d = create({ container: c, ...graph }); assert.equal(c.children.length, 1); assert.equal(d.element.tagName, 'svg'); assert.equal(d.element.children[1].children.length, 2); assert.equal(d.element.children[2].children.length, 2); });
test('select returns a node or null', () => { const d = create({ container: fixture(), ...graph }); assert.equal(d.select('b').getAttribute('data-node-id'), 'b'); assert.equal(d.select('missing'), null); });
test('rejects missing container, duplicate ids, dangling edges and invalid coordinates', () => { assert.throws(() => create(), /container/); assert.throws(() => create({ container: fixture(), nodes: [{ id: 'a', x: 0, y: 0 }, { id: 'a', x: 1, y: 1 }], edges: [] }), /unique/); assert.throws(() => create({ container: fixture(), nodes: [{ id: 'a', x: 0, y: 0 }], edges: [{ from: 'a', to: 'z' }] }), /existing/); assert.throws(() => create({ container: fixture(), nodes: [{ id: 'a', x: NaN, y: 0 }], edges: [] }), /finite/); });
test('validates dimensions and node sizes', () => { assert.throws(() => create({ container: fixture(), width: 0 }), /positive/); assert.throws(() => create({ container: fixture(), nodes: [{ id: 'a', x: 0, y: 0, width: -1 }], edges: [] }), /positive/); });
test('updates atomically and preserves old graph on invalid input', () => { const d = create({ container: fixture(), ...graph }); assert.throws(() => d.update({ nodes: [{ id: 'x', x: 0, y: 0 }], edges: [{ from: 'x', to: 'bad' }] }), /existing/); assert.ok(d.select('a')); assert.equal(d.select('x'), null); d.update({ nodes: [{ id: 'x', x: 10, y: 10 }], edges: [] }); assert.ok(d.select('x')); });
test('supports reverse-direction edges', () => { const d = create({ container: fixture(), nodes: [{ id: 'right', x: 400, y: 20 }, { id: 'left', x: 100, y: 20 }], edges: [{ from: 'right', to: 'left' }] }); assert.match(d.element.children[1].children[0].getAttribute('d'), /M 325 20 C/); });
test('renders labels as text, not markup', () => { const d = create({ container: fixture(), nodes: [{ id: 'x', label: '<script>alert(1)</script>', x: 1, y: 1 }], edges: [] }); assert.equal(d.element.children[2].children[0].children[1].textContent, '<script>alert(1)</script>'); });
test('supports pointer and keyboard activation', () => { let selected = ''; const d = create({ container: fixture(), nodes: [{ id: 'x', x: 0, y: 0 }], edges: [], onNodeClick: node => { selected = node.id; } }); const node = d.select('x'); node.dispatch('click'); assert.equal(selected, 'x'); selected = ''; let prevented = false; node.dispatch('keydown', { key: 'Enter', preventDefault() { prevented = true; } }); assert.equal(selected, 'x'); assert.equal(prevented, true); });
test('destroy is idempotent and blocks later updates', () => { const c = fixture(); const d = create({ container: c, ...graph }); d.destroy(); d.destroy(); assert.equal(c.children.length, 0); assert.throws(() => d.update({}), /destroyed/); });
test('can disable interactivity and animation', () => { const d = create({ container: fixture(), ...graph, interactive: false, animate: false }); assert.equal(d.select('a').getAttribute('tabindex'), null); assert.equal(d.element.children[1].children[0].getAttribute('class'), 'td-edge'); });
