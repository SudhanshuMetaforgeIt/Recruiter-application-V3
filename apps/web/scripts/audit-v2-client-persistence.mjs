// Offline probe of the pinned V2 helper using an in-memory model, never MongoDB.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
const cache=join(homedir(),'.codex/reviews/mra-v2-email-53d04ff');
const text=readFileSync(join(cache,'backend/src/modules/requirements/requirements.service.ts'),'utf8');
const ast=ts.createSourceFile('requirements.service.ts',text,ts.ScriptTarget.Latest,true);
const declaration=ast.statements.find(node=>ts.isClassDeclaration(node)&&node.name?.text==='RequirementsService');
const method=declaration.members.find(node=>node.name?.getText(ast)==='ensureMailClient');
const escape=ast.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='escapeRegex');
assert.ok(method&&escape);
const code=ts.transpileModule(`${escape.getText(ast)}\nclass Probe {constructor(model:any){this.clientModel=model;} ${method.getText(ast)}}\nglobalThis.Probe=Probe;`,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
const sandbox={};vm.runInNewContext(code,sandbox,{timeout:1000});
const cases=[];
async function probe(name,existing=[]){
  let created;
  const model={
    findOne(query){return{exec:async()=>existing.find(row=>query.clientName.$regex.test(row.clientName)&&!row.deletedAt)||null};},
    async create(doc){created=doc;return doc;},
  };
  const instance=new sandbox.Probe(model);
  await instance.ensureMailClient('OFFLINE_ORG',name,null,'Synthetic sender');
  cases.push({inputClientName:name,existingNames:existing.map(row=>row.clientName),createdNewClient:!!created,createdName:created?.clientName||null});
}
await probe('noreply@maestrolabs.com');
await probe('Synthetic sender display name');
await probe('ITC',[{clientName:'ITC Infotech',deletedAt:null}]);
await probe('itc infotech',[{clientName:'ITC Infotech',deletedAt:null}]);
assert.ok(cases[0].createdNewClient);
assert.ok(cases[1].createdNewClient);
assert.ok(cases[2].createdNewClient);
assert.equal(cases[3].createdNewClient,false);
const report={commit:'53d04ff46345f6e012616f7e86e19de8109f7fe9',scope:'Actual ensureMailClient helper with an in-memory model; no controller/auth/mailbox/full-pipeline replay',networkCalls:0,databaseWrites:0,cases};
writeFileSync(resolve('../../docs/database/v2-email-client-persistence-probes.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
