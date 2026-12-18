# Tajemnik.Diagrams

**A lightweight, dependency-free SVG diagram and animation engine for the web.**

Tajemnik.Diagrams renders declarative node-and-edge graphs as accessible native SVG. Use it for network maps, process flows, architecture sketches and data pipelines. It has no runtime dependencies and does not use `innerHTML`, `eval`, canvas or remote services.

## Quick start

```js
import { create } from './src/index.js';
import './src/styles.css';

const diagram = create({
  container: document.querySelector('#diagram'),
  nodes: [
    { id: 'source', label: 'Data source', x: 100, y: 120 },
    { id: 'worker', label: 'Processor', x: 350, y: 120 },
    { id: 'store', label: 'Storage', x: 600, y: 120 }
  ],
  edges: [
    { from: 'source', to: 'worker', label: 'events', animated: true },
    { from: 'worker', to: 'store', label: 'records' }
  ],
  onNodeClick(node) { console.log('Selected', node.id); }
});
```

The container must be a DOM element. Node coordinates are SVG viewBox coordinates and represent node centres.

## API

- `create({ container, nodes, edges, ...options })` creates and mounts a diagram.
- `diagram.element` exposes the generated SVG element.
- `diagram.select(id)` returns the corresponding SVG node group or `null`.
- `diagram.update({ nodes, edges })` replaces either supplied collection and re-renders.
- `diagram.destroy()` removes the SVG. Calling it more than once is safe.

Nodes require unique `id` values and finite `x`/`y` coordinates. Edges require valid `from` and `to` node ids. Optional node fields: `label`, `width`, `height`, `className`. Optional edge fields: `label`, `animated`.

Options: `width` (800), `height` (480), `nodeWidth` (150), `nodeHeight` (64), `radius` (12), `className` (`td-diagram`), `ariaLabel` (`Diagram`), `interactive` (`true`), `animate` (`true`), `onNodeClick(node)`.

## Examples and development

Open `examples/network-map.html` or `examples/process-flow.html` through a local static server (ES modules do not run reliably from `file://`). Requires Node.js 18+ for tests:

```sh
npm test
npm run check
```

Animation respects `prefers-reduced-motion`. Theme variables and light/dark presets are in `src/styles.css`.

## Security

Labels are inserted using DOM `textContent`; attributes are set with `setAttribute`. Event-handler-like input keys are ignored. The library makes no network requests and evaluates no dynamic code. Treat callback data as application input and validate it before using it elsewhere.

## License

GNU General Public License v3.0 or later. See `LICENSE`.
