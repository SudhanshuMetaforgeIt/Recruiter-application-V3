# MRA V3 database ER diagrams

Open `index.html` in a browser. It is self-contained and works offline: select a module, zoom or drag the diagram, search a table, and click a table to inspect its columns, foreign keys, indexes and CHECK constraints.

- `full-schema.svg`: complete physical ERD, including 61 application tables and `_prisma_migrations` (62 tables, 666 columns, 126 foreign keys).
- `overview.png` / `overview.svg`: selected core entities for orientation; this is not the complete schema.
- Module SVGs: detailed views with related parent tables repeated for context.
- Matching `.mmd` and `.dot` files: editable Mermaid and Graphviz sources.
- `manifest.json`: generation metadata, diagram inventory and foreign-key cardinalities.

PK denotes primary-key membership; FK denotes foreign-key membership; UK denotes an unconditional single-column unique key. Composite and conditional uniqueness are listed separately. A question mark marks a nullable column. Solid edges identify relationships whose FK columns participate in the child primary key; other edges are dashed. Circles indicate optional participation, bars indicate one, and crow's feet indicate many. Only declared physical foreign keys are drawn; generic audit/document entity identifiers are not inferred as relationships.

## Regeneration

Run from the repository root after generating the Prisma client and applying the intended migrations:

```powershell
pnpm db:audit
$erdRendererDirectory = Join-Path $env:TEMP 'mra-v3-erd-renderer'
npm install --prefix $erdRendererDirectory --no-audit --no-fund @viz-js/viz@3.31.0
pnpm --filter web exec node scripts/generate-erd.mjs
```

Generation verifies the audit against Prisma metadata and writes documentation only. It exports schema metadata, not database records or credentials. The optional PNG preview uses the project's existing Sharp installation. Refresh the ZIP separately after regeneration if distributing the package.

All 15 Mermaid sources were parsed successfully with Mermaid 12.3.0 when generated on 2026-11-23.
