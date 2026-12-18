# Tajemnik.Diagrams

A lightweight, dependency-free JavaScript engine for interactive SVG diagrams: architecture maps, process flows, service topologies and data pipelines.

- Native scalable SVG; no runtime dependencies.
- Keyboard and pointer interaction, text-safe labels and reduced-motion support.
- Small API: create, select, update and destroy.
- ES modules; Node.js 18+ for tests.
- No network requests, eval, innerHTML or canvas.

## Quick start

Serve the repository over HTTP (ES modules may not run from file://), then import the engine and stylesheet:

```html
<link rel="stylesheet" href="./src/styles.css">
<div id="diagram"></div>
<script type="module">
  import { create } from './src/index.js';
  const diagram = create({
    container: document.querySelector('#diagram'),
    ariaLabel: 'Order processing',
    nodes: [
      { id: 'order', label: 'New order', x: 100, y: 120 },
      { id: 'payment', label: 'Payment', x: 350, y: 120 },
      { id: 'dispatch', label: 'Dispatch', x: 600, y: 120 }
    ],
    edges: [
      { from: 'order', to: 'payment', label: 'validate' },
      { from: 'payment', to: 'dispatch', label: 'approved', animated: true }
    ],
    onNodeClick(node) { console.log('Selected:', node.id); }
  });
  // diagram.update({ nodes: nextNodes, edges: nextEdges });
  // diagram.destroy();
</script>
```

Node x/y values are the centre point in SVG viewBox coordinates (default 800 × 480). The SVG scales to its container width while preserving aspect ratio.

## Examples

- examples/network-map.html — selectable service architecture.
- examples/process-flow.html — release pipeline with animated edges.

Run npm run serve and open the examples through the local server.

## API

See [docs/API.md](docs/API.md) for options, graph schema, validation, lifecycle and accessibility. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for design and security boundaries.

## Development

Requires Node.js 18+. No install step or third-party runtime package is needed.

```sh
npm test
npm run check
npm run verify
npm run serve
```

test/browser-smoke.html is a manual real-browser smoke page for SVG rendering, click handling, updates and teardown. Serve the repository over HTTP, open that page and confirm it reports PASS. CI runs the automated Node test suite and syntax checks on pushes and pull requests.

## Security

Labels are inserted as text, SVG nodes are created through DOM APIs, graph references are validated before rendering, and remote content is never fetched or executed. Treat callback values and CSS class names as application input; validate them before passing them to other systems or HTML sinks.

## License

GNU General Public License v3.0 or later; see [LICENSE](LICENSE).
