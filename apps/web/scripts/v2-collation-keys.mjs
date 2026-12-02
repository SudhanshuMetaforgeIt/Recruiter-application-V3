// Read-only: derive exact MySQL comparison keys for the skill dictionary.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const staging=join(homedir(),'.codex/backups/mra-v3/v2-import-source');
const read=name=>JSON.parse(readFileSync(join(staging,name+'.json'),'utf8'));
const norm=value=>String(value||'').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const names=[...new Set([...read('candidates').flatMap(row=>row.skills),...read('requirements').flatMap(row=>[...row.skillsRequired,...row.mandatorySkills])].map(norm))].filter(name=>name&&[...name].length<=150);
const db=new PrismaClient();const keys={};
try {
  const identity=await db.$queryRaw`SELECT DATABASE() AS name`;if(identity[0].name!=='mra_v3')throw new Error('Unexpected database');
  for(let offset=0;offset<names.length;offset+=1000){
    const chunk=JSON.stringify(names.slice(offset,offset+1000));
    const rows=await db.$queryRaw`SELECT j.name AS name, HEX(WEIGHT_STRING(j.name COLLATE utf8mb4_0900_ai_ci)) AS comparisonKey FROM JSON_TABLE(${chunk}, '$[*]' COLUMNS(name VARCHAR(150) CHARACTER SET utf8mb4 PATH '$')) AS j`;
    for(const row of rows)keys[row.name]=row.comparisonKey;
  }
  writeFileSync(join(staging,'skill-collation-keys.json'),JSON.stringify(keys));
  console.log('Read-only MySQL comparison keys generated for '+Object.keys(keys).length+' skill strings');
} finally { await db.$disconnect(); }
