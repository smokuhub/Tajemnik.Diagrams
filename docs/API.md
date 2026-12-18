# API reference

## create(options)

Creates an SVG diagram, appends it to options.container, and returns a controller. Throws TypeError for invalid containers, dimensions, graph shapes or coordinates. Throws Error for duplicate node IDs or edges referencing missing nodes.

### Options

| Option | Default | Description |
|---|---:|---|
| container | required | DOM element receiving the SVG |
| nodes | [] | Array of node objects |
| edges | [] | Array of edge objects |
| width / height | 800 / 480 | Positive SVG viewBox dimensions |
| nodeWidth / nodeHeight | 150 / 64 | Default node dimensions |
| radius | 12 | Non-negative corner radius |
| className | td-diagram | Root SVG class |
| ariaLabel | Diagram | Accessible name for the SVG |
| interactive | true | Focusable nodes with keyboard activation |
| animate | true | Enables animated edges |
| onNodeClick(node) | — | Callback with a shallow copy of the activated node |

### Node

{id, x, y, label?, width?, height?, className?}

IDs must be unique and non-empty. x and y must be finite. Optional width and height must be positive. Labels are rendered as plain text, never HTML. Use trusted className values.

### Edge

{from, to, label?, animated?}

Both endpoint IDs must exist. Labels are plain text. Edges attach to horizontal node sides; reverse-direction edges are supported.

## Controller

- element: root SVG element.
- select(id): rendered SVG group or null.
- update({nodes?, edges?}): validates the complete candidate graph before replacing state. Omitted arrays retain prior values. Invalid updates leave the previous graph intact.
- destroy(): removes the SVG; safe to call repeatedly. Later update calls throw.

## Styling and accessibility

Import src/styles.css. Add td-theme-light or td-theme-dark to a parent for the included CSS variables. Interactive nodes are focusable and activate with click, Enter or Space. Set ariaLabel to describe the diagram. Reduced-motion preferences disable edge animation.

## Geometry and limitations

Coordinates are supplied by the caller. The core does not implement auto-layout, collision avoidance, pan/zoom, obstacle-aware routing or text wrapping. It does not automatically create a semantic table alternative; provide a text/list equivalent where required.
