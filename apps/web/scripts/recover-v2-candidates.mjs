// Separate append-only batch for the four explicitly reviewed candidates.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const root=resolve('../..'),staging=join(homedir(),'.codex/backups/mra-v3/v2-import-source');
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const hash=value=>createHash('sha256').update(value).digest('hex');
const decisionsBytes=readFileSync(join(root,'docs/database/mra-v2-followup-decisions.json'));
const decisions=JSON.parse(decisionsBytes),decisionsHash=hash(JSON.stringify(decisions.candidateOverrides));
const sourceBytes=readFileSync(join(staging,'candidates.json'));
const manifest=read(join(staging,'manifest.json'));assert.equal(hash(sourceBytes),manifest.collections.candidates.sha256);
const source=JSON.parse(sourceBytes),initial=read(join(staging,'import-plan.json'));
const overrides=decisions.candidateOverrides;assert.equal(overrides.length,4);
const originalHeld=new Set(initial.decisions.filter(d=>d.collection==='candidates'&&d.outcome==='REVIEW').map(d=>d.sourceId));
const backup=read(join(root,'docs/database/v2-candidate-recovery-backup-verification.json'));
assert.equal(backup.recoveredSuccessfully,true);assert.equal(hash(readFileSync(backup.backupPath)),backup.sha256);
const db=new PrismaClient(),receiptKey='V2_CANDIDATE_RECOVERY:'+manifest.archiveSha256.slice(0,40);
const mapping=[],issues=[],created={candidate:0,candidateSearchIndex:0,candidateEducation:0,skill:0,candidateSkill:0};
function dataFor(doc,override,index){
  assert.ok(originalHeld.has(doc._id));assert.equal(override.currentCompany,'Unknown');
  if(override.currentCtc!==undefined)assert.equal(override.currentCtc,null);
  const [firstName='',...rest]=doc.name.trim().split(/\s+/);
  const createdBy=initial.mappings.users[doc.sourcedByRecruiterId];assert.ok(createdBy);
  return {id:BigInt(2_000_000_001+index),candidateCode:doc.candidateId,firstName,lastName:rest.join(' '),email:doc.email.trim(),phone:doc.phone,currentLocation:doc.currentLocation,preferredLocation:doc.preferredLocation,totalExperienceYears:doc.totalExperienceYears,relevantExperienceYears:doc.relevantExperienceYears,currentCompany:override.currentCompany,currentCtc:override.currentCtc===null?null:doc.currentCtc,expectedCtc:doc.expectedCtc,noticePeriodDays:doc.noticePeriodDays,status:'ACTIVE',summary:doc.notes,createdById:BigInt(createdBy.id),deletedAt:doc.deletedAt?new Date(doc.deletedAt):null,createdAt:new Date(doc.createdAt),updatedAt:new Date(doc.updatedAt)};
}
async function verify(){
  for(let index=0;index<overrides.length;index++){
    const override=overrides[index],doc=source.find(row=>row._id===override.sourceId),expected=dataFor(doc,override,index);
    const actual=await db.candidate.findUniqueOrThrow({where:{id:expected.id}});
    assert.equal(actual.candidateCode,expected.candidateCode);assert.equal(actual.email,expected.email);assert.equal(actual.currentCompany,'Unknown');
    assert.equal(actual.currentCtc===null?null:Number(actual.currentCtc),expected.currentCtc);
    assert.equal(await db.candidateResume.count({where:{candidateId:expected.id}}),0,'Resumes must not be imported');
  }
}
try{
  const identity=await db.$queryRaw`SELECT DATABASE() AS name`;assert.equal(identity[0].name,'mra_v3');
  const previous=await db.auditLog.findMany({where:{action:'V2_CANDIDATE_RECOVERY_COMPLETED',correlationId:receiptKey}});
  if(previous.length){assert.equal(previous.length,1);assert.equal(previous[0].details.decisionsSha256,decisionsHash);await verify();console.log('Four-candidate recovery already completed; verified without duplicate writes.');}
  else{
    const before={candidates:await db.candidate.count(),resumes:await db.candidateResume.count(),notifications:await db.notification.count(),emailSources:await db.requirementSource.count()};
    // Backup represents the current populated database, not the empty V3 baseline.
    for(const [table,expected] of Object.entries(backup.rowCountsAndChecksums)){
      assert.match(table,/^[a-z_]+$/);
      const count=await db.$queryRawUnsafe(`SELECT COUNT(*) AS count FROM \`${table}\``);
      const sums=await db.$queryRawUnsafe(`CHECKSUM TABLE \`${table}\` EXTENDED`);
      assert.equal(String(count[0].count),expected.count);assert.equal(String(sums[0].Checksum??sums[0].f1),expected.checksum,'Fresh recovery backup required');
    }
    await db.$transaction(async tx=>{
      const lock=await tx.$queryRaw`SELECT GET_LOCK('mra_v3_v2_import',0) AS acquired`;assert.equal(Number(lock[0].acquired),1);
      try{
        assert.equal(await tx.auditLog.count({where:{action:'V2_CANDIDATE_RECOVERY_COMPLETED',correlationId:receiptKey}}),0);
        for(let index=0;index<overrides.length;index++){
          const override=overrides[index],doc=source.find(row=>row._id===override.sourceId);assert.ok(doc);
          const data=dataFor(doc,override,index);await tx.candidate.create({data});created.candidate++;
          await tx.candidateSearchIndex.create({data:{candidateId:data.id,searchText:[doc.name,doc.email,doc.phone,doc.currentLocation,'Unknown',...doc.skills].filter(Boolean).join(' '),updatedAt:new Date(doc.updatedAt)}});created.candidateSearchIndex++;
          if(doc.qualification&&[...doc.qualification].length<=255){await tx.candidateEducation.create({data:{candidateId:data.id,qualification:doc.qualification}});created.candidateEducation++;}
          const skills=new Set();
          for(const raw of doc.skills){
            const name=String(raw).trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');if(!name)continue;
            if([...name].length>150){issues.push({sourceId:doc._id,field:'skills',reason:'STRING_TOO_LONG'});continue;}
            let skill=await tx.skill.findUnique({where:{name}});
            if(!skill){skill=await tx.skill.create({data:{name}});created.skill++;}
            if(!skills.has(String(skill.id))){await tx.candidateSkill.create({data:{candidateId:data.id,skillId:skill.id}});skills.add(String(skill.id));created.candidateSkill++;}
          }
          mapping.push({sourceObjectId:doc._id,candidateId:String(data.id)});
        }
        await tx.auditLog.create({data:{action:'V2_CANDIDATE_RECOVERY_COMPLETED',entityName:'DATABASE_MIGRATION',correlationId:receiptKey,details:{decisionsSha256:decisionsHash,sourceArchiveSha256:manifest.archiveSha256,backupSha256:backup.sha256,created,mapping,companyCorrection:'Unknown',invalidCurrentCtc:'NULL',resumesImported:0}}});
      }finally{await tx.$queryRaw`SELECT RELEASE_LOCK('mra_v3_v2_import')`;}
    },{maxWait:30000,timeout:120000,isolationLevel:'Serializable'});
    await verify();assert.equal(await db.candidate.count(),before.candidates+4);assert.equal(await db.candidateResume.count(),before.resumes);assert.equal(await db.notification.count(),before.notifications);assert.equal(await db.requirementSource.count(),before.emailSources);
    writeFileSync(join(staging,'candidate-recovery-map.json'),JSON.stringify({mapping,issues},null,2)+'\n',{mode:0o600});
    const report={completedAt:new Date().toISOString(),passed:true,decisionsSha256:decisionsHash,backupSha256:backup.sha256,created,resumesImported:0,company:'Unknown',invalidCurrentCtc:null,totalCandidates:await db.candidate.count(),totalResumes:await db.candidateResume.count(),existingNotificationsUnchanged:true,existingEmailSourcesUnchanged:true,secondaryIssues:issues.length};
    writeFileSync(join(root,'docs/database/mra-v2-candidate-recovery-execution.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
  }
}catch(error){console.error('Candidate recovery failed ('+(error.code||error.name)+'); see private failure evidence.');writeFileSync(join(staging,'candidate-recovery-failure.json'),JSON.stringify({code:error.code||error.name,message:error.message},null,2),{mode:0o600});process.exitCode=1;}
finally{await db.$disconnect();}
