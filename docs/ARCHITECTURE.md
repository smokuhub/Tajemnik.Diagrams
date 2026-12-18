# Architecture and safety

The engine has no runtime dependencies.

1. create validates options and normalizes nodes and edges.
2. A fixed SVG root contains marker definitions, an edge layer and a node layer.
3. Rendering uses createElementNS, setAttribute and textContent; no HTML parsing or dynamic code execution is used.
4. update validates a candidate graph before replacing state, so invalid updates do not partially mutate the visible diagram.
5. destroy removes the root SVG; its child listeners become collectible with it.

## Trust boundaries

- IDs and edge endpoints are normalized and validated.
- Labels are plain text, not markup.
- className is a styling hook; only trusted values should be supplied.
- Callback data is application data. Validate it before network, storage or HTML use.
- The library makes no network requests and does not read storage or execute downloaded code.

## Non-goals

Automatic layout, force simulation, collision detection, pan/zoom, import/export formats and framework adapters are outside the current core. This keeps the base package small and predictable.
