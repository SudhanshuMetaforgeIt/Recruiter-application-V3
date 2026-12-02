// Generates documentation only. Input is audited schema metadata, never records.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Prisma } from '@prisma/client';
const require = createRequire(import.meta.url);
const root = resolve('../..'); const directory = join(root, 'docs/database/erd'); mkdirSync(directory, { recursive: true });
const evidence = JSON.parse(readFileSync(join(root, 'docs/database/mysql-migrated-schema-evidence.json'), 'utf8'));
assert.equal(evidence.identity[0].databaseName, 'mra_v3'); assert.equal(evidence.issues.length, 0); assert.equal(evidence.modeledSchemaDrift, false);
const inventory = readFileSync(join(root, 'docs/database/schema-model-inventory.md'), 'utf8');
const modules = new Map([...inventory.matchAll(/^\| ([^|]+?) \| (\w+) \/ (\w+) \|/gm)].map(match => [match[3], match[1]]));
modules.set('_prisma_migrations', 'Prisma metadata');
const palette = ['#176b72', '#577c46', '#ab6f35', '#5b6eab', '#8a5b9f', '#b25f67', '#467d9b', '#7f7548', '#596b71', '#5d827d', '#a16645', '#5967a0', '#787d85'];
const moduleNames = [...new Set(evidence.tables.map(table => modules.get(table.tableName)))];
assert.ok(!moduleNames.includes(undefined));
const colors = new Map(moduleNames.map((module, index) => [module, palette[index % palette.length]]));
const models = new Map(Prisma.dmmf.datamodel.models.map(model => [model.dbName || model.name, model]));
const nameFor = table => table === '_prisma_migrations' ? 'prismaMigrations' : models.get(table).name.replace(/^./, letter => letter.toLowerCase());
const dbField = (model, name) => { const field = model.fields.find(field => field.name === name); return field.dbName || field.name; };
const constraints = new Map();
for (const fk of evidence.foreignKeys) {
  const key = `${fk.tableName}.${fk.name}`;
  if (!constraints.has(key)) constraints.set(key, []);
  constraints.get(key).push(fk);
}
const edges = [...constraints.values()].map(parts => {
  parts.sort((a, b) => Number(a.position) - Number(b.position)); const first = parts[0];
  const child = models.get(first.tableName); const from = parts.map(part => part.columnName); const to = parts.map(part => part.referencedColumn);
  const relation = child.fields.find(field => field.relationFromFields?.length && (models.get(first.referencedTable).name === field.type) && field.relationFromFields.map(name => dbField(child, name)).join(',') === from.join(','));
  assert.ok(relation, `Missing Prisma relation for ${first.name}`);
  const uniqueGroups = [...child.fields.filter(field => field.isId || field.isUnique).map(field => [field.name]), ...(child.primaryKey ? [child.primaryKey.fields] : []), ...child.uniqueFields];
  const unique = uniqueGroups.some(group => group.every(name => relation.relationFromFields.includes(name)));
  const primary = child.primaryKey?.fields || child.fields.filter(field => field.isId).map(field => field.name);
  return { id: first.name, child: first.tableName, parent: first.referencedTable, from, to, required: relation.isRequired, unique, identifying: relation.relationFromFields.every(name => primary.includes(name)), deleteRule: first.deleteRule, updateRule: first.updateRule };
});
assert.equal(evidence.tables.length, models.size + 1, 'Every mapped model plus Prisma metadata must be present.');
assert.equal(evidence.columns.length, [...models.values()].reduce((sum, model) => sum + model.fields.filter(field => field.kind !== 'object').length, 0) + evidence.columns.filter(column => column.tableName === '_prisma_migrations').length);
const tables = evidence.tables.map(table => ({ name: table.tableName, module: modules.get(table.tableName), columns: evidence.columns.filter(column => column.tableName === table.tableName), indexes: evidence.indexes.filter(index => index.tableName === table.tableName), checks: evidence.checks.filter(check => check.tableName === table.tableName) }));
const tableMap = new Map(tables.map(table => [table.name, table]));
const html = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const quoted = value => JSON.stringify(String(value));
const compactType = column => column.columnType.startsWith('enum(') ? 'enum' : column.columnType;
function badges(table, column) {
  const tags = [];
  if (column.columnKey === 'PRI') tags.push('PK');
  if (edges.some(edge => edge.child === table.name && edge.from.includes(column.columnName))) tags.push('FK');
  if (table.indexes.some(index => index.columnName === column.columnName && Number(index.nonUnique) === 0 && index.indexName !== 'PRIMARY' && table.indexes.filter(other => other.indexName === index.indexName).length === 1)) tags.push('UK');
  return tags;
}
function fields(table, full) {
  if (full) return table.columns;
  const keyColumns = table.columns.filter(column => badges(table, column).length);
  const extra = table.columns.filter(column => /^(?:status|account_status|share_status|processing_status|review_status|config_key|feature_key|category_key|is_active|is_enabled|version|candidate_code|requirement_code|vendor_code)$/.test(column.columnName));
  return [...new Map([...keyColumns, ...extra].map(column => [column.columnName, column])).values()];
}
function mermaid(selected, full = true) {
  const lines = ['erDiagram', '    direction LR'];
  for (const name of selected) {
    const table = tableMap.get(name); lines.push(`    ${nameFor(name)}["${name}"] {`);
    for (const column of fields(table, full)) {
      const type = compactType(column).replace(/[^a-zA-Z0-9_]/g, '_');
      const keys = badges(table, column);
      lines.push(`        ${type} ${column.columnName}${keys.length ? ' ' + keys.join(', ') : ''} "${column.nullable === 'YES' ? 'NULL' : 'NOT NULL'}"`);
    }
    lines.push('    }');
  }
  for (const edge of edges.filter(edge => selected.includes(edge.parent) && selected.includes(edge.child))) lines.push(`    ${nameFor(edge.parent)} ${edge.required ? '||' : '|o'}${edge.identifying ? '--' : '..'}${edge.unique ? 'o|' : 'o{'} ${nameFor(edge.child)} : "${edge.from.join(' + ')}"`);
  return lines.join('\n') + '\n';
}
function dot(selected, full, title, owned = selected) {
  const lines = ['digraph schema {', `graph [rankdir=LR, bgcolor="#fbfcfa", fontname="Arial", fontsize=18, fontcolor="#213e43", label=${quoted(title)}, labelloc=t, pad="0.5", nodesep="0.35", ranksep="1.0", splines=polyline, outputorder=edgesfirst];`, 'node [shape=plain, fontname="Arial", fontsize=11];', 'edge [fontname="Arial", fontsize=8, color="#8c9a9e", fontcolor="#647679", arrowsize=0.65, penwidth=0.8, dir=both, labeldistance=1.7];'];
  const presentModules = [...new Set(selected.map(name => tableMap.get(name).module))];
  if (!full) lines.push('graph [pack=true, packmode="array_u3", ranksep="0.6"];');
  for (const domain of presentModules) {
    if (full) lines.push(`subgraph ${quoted('cluster_' + domain)} { label=${quoted(domain)}; fontsize=13; color="#dce4df"; style="rounded"; bgcolor="#f4f7f2";`);
    for (const name of selected.filter(name => tableMap.get(name).module === domain)) {
      const table = tableMap.get(name); const color = colors.get(domain); const selectedFields = fields(table, full);
      const rows = selectedFields.map((column, index) => `<TR><TD ALIGN="LEFT" PORT="${column.columnName}" BGCOLOR="${index % 2 ? '#f1f5f2' : '#ffffff'}"><FONT COLOR="#9b6c34" POINT-SIZE="9">${badges(table, column).join(' ') || ' '}</FONT></TD><TD ALIGN="LEFT" BGCOLOR="${index % 2 ? '#f1f5f2' : '#ffffff'}">${html(column.columnName)}${column.nullable === 'YES' ? ' ?' : ''}</TD><TD ALIGN="LEFT" BGCOLOR="${index % 2 ? '#f1f5f2' : '#ffffff'}"><FONT COLOR="#74847e" POINT-SIZE="9">${html(compactType(column))}</FONT></TD></TR>`);
      if (!full) rows.splice(0, rows.length, `<TR><TD COLSPAN="3" ALIGN="LEFT"><FONT COLOR="#65786f" POINT-SIZE="10">${html(domain)} · ${table.columns.length} columns</FONT></TD></TR>`, `<TR><TD COLSPAN="3" ALIGN="LEFT"><FONT POINT-SIZE="9">PK: ${html(table.columns.filter(column => column.columnKey === 'PRI').map(column => column.columnName).join(' + '))}</FONT></TD></TR>`);
      const groupIndexes = [...new Set(table.indexes.filter(index => index.indexName !== 'PRIMARY' && Number(index.nonUnique) === 0 && table.indexes.filter(other => other.indexName === index.indexName).length > 1).map(index => index.indexName))];
      const conditional = table.indexes.filter(index => index.expression);
      if (full && (groupIndexes.length || conditional.length || table.checks.length)) rows.push(`<TR><TD COLSPAN="3" ALIGN="LEFT"><FONT POINT-SIZE="8" COLOR="#7d8a83">${groupIndexes.length} composite UQ · ${conditional.length} conditional UQ · ${table.checks.length} CHECK</FONT></TD></TR>`);
      lines.push(`${quoted(name)} [id=${quoted('table_' + name)}, tooltip=${quoted(name + ' · ' + domain + (owned.includes(name) ? '' : ' · shared reference'))}, label=<<TABLE BORDER="1" COLOR="${color}" CELLBORDER="0" CELLSPACING="0" CELLPADDING="5"><TR><TD COLSPAN="3" BGCOLOR="${color}" ALIGN="LEFT"><FONT COLOR="white"><B>${html(name)}</B></FONT></TD></TR>${rows.join('')}</TABLE>>];`);
    }
    if (full) lines.push('}');
  }
  for (const edge of edges.filter(edge => selected.includes(edge.parent) && selected.includes(edge.child))) {
    lines.push(`${quoted(edge.parent)} -> ${quoted(edge.child)} [id=${quoted('fk_' + edge.id)}, arrowtail=${quoted(edge.required ? 'teetee' : 'teeodot')}, arrowhead=${quoted(edge.unique ? 'teeodot' : 'crowodot')}, style=${quoted(edge.identifying ? 'solid' : 'dashed')}, label=${quoted(edge.from.join(' + '))}, tooltip=${quoted(`${edge.id}: ${edge.child}(${edge.from.join(', ')}) -> ${edge.parent}(${edge.to.join(', ')}); ON DELETE ${edge.deleteRule}; ON UPDATE ${edge.updateRule}`)}];`);
  }
  return lines.join('\n') + '\n}\n';
}
const renderer = process.argv[2] || join(tmpdir(), 'mra-v3-erd-renderer/node_modules/@viz-js/viz/dist/viz.js');
const { instance } = await import(pathToFileURL(renderer).href); const viz = await instance();
const diagrams = [];
async function render(key, title, selected, full = true, owned) {
  const source = dot(selected, full, title, owned); const svg = viz.renderString(source, { format: 'svg' });
  const mmd = mermaid(selected, full);
  writeFileSync(join(directory, `${key}.dot`), source); writeFileSync(join(directory, `${key}.svg`), svg); writeFileSync(join(directory, `${key}.mmd`), mmd);
  const edgeCount = edges.filter(edge => selected.includes(edge.parent) && selected.includes(edge.child)).length;
  diagrams.push({ key, title, tableCount: selected.length, edgeCount, fullFields: full, owned: owned || selected, svg: svg.slice(svg.indexOf('<svg')) });
  console.log(`${key}: ${selected.length} tables, ${edgeCount} foreign keys`);
}
const overview = ['candidate_profiles', 'candidate_resume_versions', 'requirements', 'submissions', 'interview_rounds', 'offers', 'communication_logs', 'notifications', 'notification_deliveries', 'vendors', 'vendor_requirement_shares', 'vendor_response_records', 'vendor_candidate_sources', 'system_config_categories', 'system_configurations', 'system_feature_toggles'];
await render('overview', 'MRAP V3 · Core relationship overview (selected entities)', overview, false);
await render('full-schema', `MRAP V3 · Complete physical ERD · ${tables.length} tables / ${edges.length} foreign keys`, tables.map(table => table.name), true);
for (const domain of moduleNames.filter(domain => domain !== 'Prisma metadata')) {
  const owned = tables.filter(table => table.module === domain).map(table => table.name);
  // Only direct FK parents are repeated as shared context. External child tables
  // appear in their owning diagram and in the complete map, not invented links.
  const shared = edges.filter(edge => owned.includes(edge.child)).map(edge => edge.parent);
  const selected = [...new Set([...owned, ...shared])];
  await render(domain.toLowerCase().replace(/[^a-z0-9]+/g, '-'), `MRAP V3 · ${domain} · full fields and direct FK parents`, selected, true, owned);
}
const manifest = { generatedAt: new Date().toISOString(), sourceAuditAt: evidence.observedAt, source: `Prisma ${Prisma.prismaVersion.client} metadata and independently verified MySQL schema`, database: 'mra_v3', tables: tables.length, columns: evidence.columns.length, foreignKeys: edges.length, applicationModels: models.size, includesPrismaMigrationMetadata: true, graphviz: viz.graphvizVersion, legend: { PK: 'primary key (possibly composite)', FK: 'column participates in a physical foreign key', UK: 'single-column unconditional unique key', questionMark: 'nullable column', solid: 'identifying relation: parent FK fields form part of child PK', dashed: 'non-identifying relation', zeroToOne: 'nullable parent or at-most-one child', zeroToMany: 'parent may have no children; no minimum child count is invented' }, edges, diagrams: diagrams.map(({ key, title, tableCount, edgeCount, fullFields, owned }) => ({ key, title, tableCount, edgeCount, fullFields, owned })) };
writeFileSync(join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
// This JSON contains definitions/defaults/constraints only, not row counts or records.
const data = JSON.stringify({ manifest, tables, diagrams }).replaceAll('<', '\\u003c');
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MRAP V3 database ER diagram</title><style>
*{box-sizing:border-box}body{margin:0;font:14px Arial,sans-serif;color:#213e43;background:#f3f6f1}header{background:#183238;color:white;padding:22px 28px;display:flex;justify-content:space-between;gap:16px;align-items:center}h1{font-size:23px;margin:0 0 7px}header p{margin:0;color:#bfd1ce;font-size:12px}.layout{display:grid;grid-template-columns:260px minmax(0,1fr);height:calc(100vh - 100px)}aside{padding:19px;background:#fff;overflow:auto;border-right:1px solid #dce4dc}button,select,input{font:inherit}button,a.download{cursor:pointer;padding:9px 12px;border:1px solid #d3dfd8;background:white;border-radius:6px;color:#234941}aside button{display:block;width:100%;text-align:left;margin:5px 0;font-size:12px}button.active{background:#e6eee4;border-color:#649475;font-weight:600}.workspace{display:flex;flex-direction:column;min-width:0}.tools{display:flex;gap:8px;padding:13px 18px;align-items:center;background:#fff;border-bottom:1px solid #dce4dc;flex-wrap:wrap}input{border:1px solid #d3dfd8;padding:8px;border-radius:5px;min-width:120px;flex:1}#stage{overflow:hidden;position:relative;background:#fbfcfa;flex:1;touch-action:none;cursor:grab;min-height:320px}#stage:active{cursor:grabbing}#drawing{transform-origin:0 0;position:absolute}#drawing svg{display:block;max-width:none}.selected polygon,.selected path{stroke:#e9813c!important;stroke-width:3!important}footer{padding:10px 18px;background:#fff;border-top:1px solid #dce4dc;font-size:11px;color:#657c73}#details{position:fixed;right:14px;bottom:45px;max-height:60vh;width:410px;max-width:94vw;overflow:auto;padding:18px;background:white;box-shadow:0 5px 40px #17372d33;border:1px solid #b4c9bc;border-radius:9px;display:none}#details table{border-collapse:collapse;width:100%;font-size:10px}#details td,#details th{padding:7px;text-align:left;border-bottom:1px solid #e3eae0;overflow-wrap:anywhere}#details h2{font-size:16px}#details pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:10px}.legend{font-size:11px;line-height:1.8;margin-top:20px;color:#738478}.download{font-size:11px;text-decoration:none}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #d59052}small{color:#829386}#caption{font-size:11px;color:#5b7367} @media(max-width:760px){header{padding:15px;display:block}h1{font-size:19px}.layout{display:flex;flex-direction:column;height:calc(100vh - 100px)}aside{max-height:150px;flex-shrink:0}#navigation{display:flex;gap:5px;overflow:auto}aside button{white-space:nowrap;width:auto}.legend{display:none}.workspace{flex:1;min-height:400px}.tools{padding:10px}#details{bottom:10px}header small{display:none}}
</style></head><body><header><div><h1>MRAP V3 · Database ER diagram</h1><p>62 tables · 666 columns · 126 physical foreign keys · generated from the implemented schema</p></div><small>Source audit: ${html(evidence.observedAt)}<br>No database records or credentials are included.</small></header><div class="layout"><aside><strong>Diagram views</strong><nav id="navigation"></nav><div class="legend"><b>Reading the diagram</b><br>PK = primary key<br>FK = foreign-key column<br>UK = unconditional single-column unique<br>? = nullable column<br>Circle = optional participation<br>Crow’s foot = many<br>Solid = identifying relation<br>Dashed = non-identifying relation<br><br>Composite and conditional unique constraints are listed separately. Their fields are not marked individually unique.<br><br>Shared parents are repeated in module views. Generic audit/document entity IDs have no FK and are not drawn as relationships.<br><br>Click a table for its complete native types, defaults, constraints and relations. Metadata table _prisma_migrations is included only in the complete diagram.<br><br><a href="https://graphviz.org/docs/attr-types/arrowType/" target="_blank" rel="noreferrer">Graphviz arrow notation</a></div></aside><main class="workspace"><div class="tools"><input id="search" aria-label="Find table" placeholder="Find a table, e.g. vendor_candidate_sources"><button id="find">Find</button><button id="out" aria-label="Zoom out">−</button><button id="in" aria-label="Zoom in">+</button><button id="fit">Fit diagram</button><a class="download" id="svgLink">SVG</a><a class="download" id="mermaidLink">Mermaid source</a><span id="caption"></span></div><div id="stage" aria-label="Zoomable entity relationship diagram"><div id="drawing"></div></div><footer>Drag to pan · scroll to zoom · click a table for details · module views retain all fields of their shown entities</footer></main></div><section id="details" aria-label="Selected table details"></section><script id="schema-data" type="application/json">${data}</script><script>
const data=JSON.parse(document.getElementById('schema-data').textContent),stage=document.getElementById('stage'),drawing=document.getElementById('drawing'),panel=document.getElementById('details');let active,scale=1,x=0,y=0,drag;
function escapeText(value){return String(value??'NULL').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function transform(){drawing.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')'}
function fit(){const svg=drawing.querySelector('svg');if(!svg)return;const box=svg.viewBox.baseVal;scale=Math.min((stage.clientWidth-40)/box.width,(stage.clientHeight-40)/box.height,1);x=(stage.clientWidth-box.width*scale)/2;y=20;transform()}
function zoom(factor,cx=stage.clientWidth/2,cy=stage.clientHeight/2){const next=Math.min(5,Math.max(.015,scale*factor));x=cx-(cx-x)*next/scale;y=cy-(cy-y)*next/scale;scale=next;transform()}
function select(key){active=data.diagrams.find(item=>item.key===key);drawing.innerHTML=active.svg;const svg=drawing.querySelector('svg');const box=svg.viewBox.baseVal;svg.setAttribute('width',box.width);svg.setAttribute('height',box.height);document.querySelectorAll('#navigation button').forEach(button=>button.classList.toggle('active',button.dataset.key===key));document.getElementById('svgLink').href=key+'.svg';document.getElementById('mermaidLink').href=key+'.mmd';document.getElementById('caption').textContent=active.tableCount+' tables / '+active.edgeCount+' FKs'+(active.fullFields?' · full fields':' · key-field overview');panel.style.display='none';fit()}
for(const view of data.diagrams){const button=document.createElement('button');button.textContent=view.key==='full-schema'?'Complete schema (62 tables)':view.key==='overview'?'Core relationship overview':view.title.split(' · ')[1];button.dataset.key=view.key;button.onclick=()=>select(view.key);document.getElementById('navigation').append(button)}
stage.addEventListener('wheel',event=>{event.preventDefault();const box=stage.getBoundingClientRect();zoom(event.deltaY<0?1.14:1/1.14,event.clientX-box.left,event.clientY-box.top)},{passive:false});stage.addEventListener('pointerdown',event=>{if(event.target.closest('.node'))return;drag={x:event.clientX,y:event.clientY,ox:x,oy:y};stage.setPointerCapture(event.pointerId)});stage.addEventListener('pointermove',event=>{if(drag){x=drag.ox+event.clientX-drag.x;y=drag.oy+event.clientY-drag.y;transform()}});stage.addEventListener('pointerup',()=>drag=null);
drawing.addEventListener('click',event=>{const node=event.target.closest('g.node');if(!node)return;const name=node.querySelector('title').textContent;const table=data.tables.find(table=>table.name===name);if(!table)return;drawing.querySelectorAll('.selected').forEach(item=>item.classList.remove('selected'));node.classList.add('selected');panel.innerHTML='<button id="closeDetails" style="float:right">Close</button><h2>'+escapeText(name)+'</h2><p>'+escapeText(table.module)+'</p><table><tr><th>Column</th><th>Native type</th><th>Null</th><th>Default</th></tr>'+table.columns.map(column=>'<tr><td>'+escapeText(column.columnName)+'</td><td>'+escapeText(column.columnType)+'</td><td>'+column.nullable+'</td><td>'+escapeText(column.defaultValue)+'</td></tr>').join('')+'</table><h3>Foreign keys</h3><pre>'+escapeText(JSON.stringify(data.manifest.edges.filter(edge=>edge.child===name||edge.parent===name),null,2))+'</pre><h3>Indexes and checks</h3><pre>'+escapeText(JSON.stringify({indexes:table.indexes,checks:table.checks},null,2))+'</pre>';panel.style.display='block';document.getElementById('closeDetails').onclick=()=>panel.style.display='none'});
function find(){const query=document.getElementById('search').value.trim().toLowerCase();if(!query)return;let node=[...drawing.querySelectorAll('g.node')].find(node=>node.querySelector('title').textContent.toLowerCase().includes(query));if(!node){select('full-schema');node=[...drawing.querySelectorAll('g.node')].find(node=>node.querySelector('title').textContent.toLowerCase().includes(query))}if(!node){document.getElementById('caption').textContent='No table matches this search';return}const svg=drawing.querySelector('svg'),box=node.getBBox(),matrix=node.getCTM();const point=svg.createSVGPoint();point.x=box.x+box.width/2;point.y=box.y+box.height/2;const target=point.matrixTransform(matrix);scale=Math.min(1.5,(stage.clientWidth-80)/box.width);x=stage.clientWidth/2-target.x*scale;y=stage.clientHeight/2-target.y*scale;transform();node.querySelector('polygon,text').dispatchEvent(new MouseEvent('click',{bubbles:true}))}
document.getElementById('find').onclick=find;document.getElementById('search').onkeydown=event=>{if(event.key==='Enter')find()};document.getElementById('fit').onclick=fit;document.getElementById('in').onclick=()=>zoom(1.3);document.getElementById('out').onclick=()=>zoom(1/1.3);window.addEventListener('resize',fit);select('overview');
</script></body></html>`;
writeFileSync(join(directory, 'index.html'), page);
try { const sharp = createRequire(require.resolve('next/package.json'))('sharp'); await sharp(Buffer.from(readFileSync(join(directory, 'overview.svg'), 'utf8'))).resize({ width: 2400 }).png().toFile(join(directory, 'overview.png')); }
catch (error) { console.log(`SVG/HTML generated; PNG preview unavailable (${error.code || error.name}).`); }
console.log(`ERD generated: ${diagrams.length} views; 62 tables; 666 columns; 126 foreign keys.`);
