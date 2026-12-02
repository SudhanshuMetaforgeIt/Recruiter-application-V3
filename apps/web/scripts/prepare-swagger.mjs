import { createRequire } from 'node:module';
import { mkdir, copyFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const source = dirname(require.resolve('swagger-ui-dist/package.json'));
const target = new URL('../public/swagger/', import.meta.url);
await mkdir(target, { recursive: true });
for (const name of ['swagger-ui.css', 'swagger-ui-bundle.js']) await copyFile(join(source, name), new URL(name, target));
await writeFile(new URL('init.js', target), `window.ui=SwaggerUIBundle({url:'/api/openapi',dom_id:'#swagger-ui',deepLinking:true,validatorUrl:null,persistAuthorization:false,displayRequestDuration:true,withCredentials:true,filter:true});`);
