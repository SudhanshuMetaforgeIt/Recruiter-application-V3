// Builds a private, deterministic conversion plan. Does not connect to MySQL.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve, join } from 'node:path';
import { Prisma } from '@prisma/client';

const root = resolve('../..');
const staging = join(homedir(), '.codex/backups/mra-v3/v2-import-source');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
const manifest = read(join(staging, 'manifest.json'));
const rulesBytes = readFileSync(join(root, 'docs/database/mra-v2-client-cleanup-rules.json'));
const rules = JSON.parse(rulesBytes);
const source = {};
for (const [name, info] of Object.entries(manifest.collections)) {
  const bytes = readFileSync(join(staging, name + '.json'));
  assert.equal(hash(bytes), info.sha256, 'Staging collection changed: ' + name);
  source[name] = JSON.parse(bytes); assert.equal(source[name].length, info.documents);
}
const byId = Object.fromEntries(Object.entries(source).map(([name, rows]) => [name, new Map(rows.map(row => [row._id, row]))]));
const evidence = read(join(root, 'docs/database/mysql-migrated-schema-evidence.json'));
const models = new Map(Prisma.dmmf.datamodel.models.map(model => [model.name[0].toLowerCase() + model.name.slice(1), model]));
const columns = new Map(evidence.columns.map(column => [column.tableName + '.' + column.columnName, column]));
const plan = { version: 1, sourceSha256: manifest.archiveSha256, rulesSha256: hash(rulesBytes), sourceCounts: Object.fromEntries(Object.entries(manifest.collections).map(([k,v]) => [k,v.documents])), rows: {}, decisions: [], issues: [], copies: [], mappings: {}, policies: { missingWorkMode: 'REVIEW', missingHistoricalResume: 'REVIEW', salaries: 'No unit conversion; original values and currencies retained', sessions: 'Not imported', excludedClientDependents: 'REVIEW' } };
const counters = new Map();
const nextId = model => { const id = (counters.get(model) || 1_000_000_000) + 1; counters.set(model, id); return String(id); };
const norm = value => String(value || '').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const reason = (code, detail) => { const error = new Error(code); error.code = code; error.detail = detail; return error; };
function validate(modelName, data) {
  const model = models.get(modelName); assert.ok(model, modelName);
  for (const field of model.fields.filter(field => field.kind !== 'object')) {
    const value = data[field.name];
    if (value === undefined) { if (field.isRequired && !field.hasDefaultValue && !field.isUpdatedAt) throw reason('REQUIRED_FIELD', field.name); continue; }
    if (value === null) { if (field.isRequired) throw reason('REQUIRED_FIELD', field.name); continue; }
    const column = columns.get((model.dbName || model.name) + '.' + (field.dbName || field.name));
    const type = column?.columnType || '';
    if (field.kind === 'enum') { const allowed = Prisma.dmmf.datamodel.enums.find(item => item.name === field.type).values.map(item => item.name); if (!allowed.includes(value)) throw reason('UNKNOWN_ENUM', field.name); }
    if (field.type === 'String') {
      if (typeof value !== 'string') throw reason('INVALID_STRING', field.name);
      const maximum = /^(?:var)?char\((\d+)\)/i.exec(type);
      if (maximum && [...value].length > Number(maximum[1])) throw reason('STRING_TOO_LONG', field.name);
      if (/^text$/i.test(type) && Buffer.byteLength(value) > 65535) throw reason('TEXT_TOO_LONG', field.name);
    }
    if (field.type === 'Decimal') {
      const precision = /decimal\((\d+),(\d+)\)/i.exec(type);
      if (!Number.isFinite(Number(value))) throw reason('INVALID_DECIMAL', field.name);
      if (precision && Math.abs(Number(value)) >= 10 ** (Number(precision[1]) - Number(precision[2]))) throw reason('DECIMAL_OVERFLOW', field.name);
    }
    if (field.type === 'Int' && (!Number.isInteger(value) || value < -2147483648 || value > 2147483647)) throw reason('INVALID_INTEGER', field.name);
    if (field.type === 'BigInt' && !/^\d+$/.test(String(value))) throw reason('INVALID_ID', field.name);
    if (field.type === 'DateTime' && !Number.isFinite(Date.parse(value))) throw reason('INVALID_DATE', field.name);
  }
  return data;
}
function add(modelName, data) {
  validate(modelName, data);
  if (models.get(modelName).fields.some(field => field.name === 'id') && !data.id) data.id = nextId(modelName);
  (plan.rows[modelName] ||= []).push(data); return data.id;
}
function map(collection, id, targetModel, targetId) { (plan.mappings[collection] ||= {})[id] = { model: targetModel, id: targetId }; }
const mapped = (collection, id) => plan.mappings[collection]?.[id]?.id;
function required(collection, id) { const value = mapped(collection, id); if (!value) throw reason('UNRESOLVED_' + collection.toUpperCase()); return value; }
function run(collection, handler) {
  for (const doc of source[collection]) {
    // Every handler validates before adding related rows. Do not leave partially
    // planned rows/mappings behind if its source record needs review.
    const lengths = Object.fromEntries(Object.entries(plan.rows).map(([model,rows]) => [model,rows.length]));
    const copyLength = plan.copies.length;
    try { const outcome = handler(doc); plan.decisions.push({ collection, sourceId: doc._id, outcome: outcome || 'IMPORTED' }); }
    catch (error) {
      if (!error.code || !/^[A-Z_]+$/.test(error.code)) throw error;
      for (const [model, rows] of Object.entries(plan.rows)) rows.length = lengths[model] || 0;
      plan.copies.length = copyLength;
      if (plan.mappings[collection]) delete plan.mappings[collection][doc._id];
      plan.decisions.push({ collection, sourceId: doc._id, outcome: 'REVIEW', reason: error.code, field: error.detail });
    }
  }
}
const dates = doc => ({ createdAt: doc.createdAt, updatedAt: doc.updatedAt || doc.createdAt });
const splitName = value => { const [firstName = '', ...rest] = String(value || '').trim().split(/\s+/); return { firstName, lastName: rest.join(' ') }; };
const actorEmail = 'v2-migration@migration.invalid';
const migrationActor = add('user', { email: actorEmail, passwordHash: '!DISABLED_MIGRATION_ACCOUNT', firstName: 'V2 data', lastName: 'migration', isActive: false, isSuperAdmin: false });
const roleCodes = { superadmin: 'SUPER_ADMIN', admin: 'ADMIN', lead: 'TEAM_LEAD', recruiter: 'RECRUITER', devteam: 'DEV_TEAM', client: 'CLIENT' };
const roles = new Map();
run('roles_permissions', doc => {
  const code = roleCodes[doc.roleCode] || 'LEGACY_V2_' + doc.roleCode.toUpperCase();
  const id = add('role', { name: doc.roleName, code, description: 'Migrated V2 role; original capabilities preserved in source archive', isSystem: false, ...dates(doc) });
  roles.set(doc.roleCode, id); map('roles_permissions', doc._id, 'role', id);
});
const userEmails = new Set();
run('users', doc => {
  if (userEmails.has(norm(doc.email))) throw reason('DUPLICATE_USER_EMAIL');
  if (!roles.has(doc.role)) throw reason('UNMAPPED_ROLE');
  const id = add('user', { ...splitName(doc.name), email: doc.email.trim(), passwordHash: doc.passwordHash, phone: doc.phone, isActive: doc.active, isSuperAdmin: doc.role === 'superadmin', lastLoginAt: doc.lastLoginAt, deletedAt: doc.deletedAt, ...dates(doc) });
  add('userRole', { userId: id, roleId: roles.get(doc.role), assignedAt: doc.createdAt });
  userEmails.add(norm(doc.email)); map('users', doc._id, 'user', id);
});
// Keep legacy capability codes in their own namespace. No session/OTP is imported.
const permissions = new Map();
for (const doc of source.roles_permissions) for (const permission of doc.permissions) {
  const code = 'LEGACY_V2_' + permission.toUpperCase();
  let id = permissions.get(code);
  if (!id) { id = add('permission', { name: 'V2 ' + permission, code, module: 'LEGACY_V2' }); permissions.set(code, id); }
  add('rolePermission', { roleId: roles.get(doc.roleCode), permissionId: id, assignedAt: doc.createdAt });
}
const aliases = new Map();
for (const group of rules.clients) for (const name of group.sourceNames) { assert.ok(!aliases.has(norm(name))); aliases.set(norm(name), group.name); }
const excluded = new Set(rules.excludedSourceNames.map(norm));
assert.ok(![...excluded].some(name => aliases.has(name)));
const canonicalClients = new Map();
for (const group of rules.clients) {
  const docs = source.clients.filter(doc => aliases.get(norm(doc.clientName)) === group.name);
  assert.ok(docs.length);
  const exact = docs.find(doc => norm(doc.clientName) === norm(group.name) && !doc.deletedAt);
  const id = add('client', { name: group.name, status: docs.some(doc => !doc.deletedAt && doc.status === 'Active') ? 'ACTIVE' : 'INACTIVE', industry: exact?.domain || null, tier: exact?.tier || null, createdById: migrationActor, createdAt: docs.map(doc=>doc.createdAt).sort()[0], updatedAt: docs.map(doc=>doc.updatedAt).sort().at(-1) });
  canonicalClients.set(group.name, id);
}
const contactKeys = new Map();
function contact(clientId, details, deletedAt, createdAt) {
  const email = String(details.email || '').trim();
  if (!email || norm(email) === 'default.client@metaforgeit.com' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  // Deleted and active identities remain separate; never reactivate a deleted contact.
  const key = [clientId, norm(email), deletedAt || 'ACTIVE'].join(':');
  if (contactKeys.has(key)) return contactKeys.get(key);
  const name = String(details.name || '').trim() || email;
  try {
    const id = add('clientContact', { clientId, name, email, phone: details.phone || null, designation: details.designation || null, deletedAt: deletedAt || null, createdAt, updatedAt: createdAt, isPrimary: false });
    contactKeys.set(key, id); return id;
  } catch (error) { plan.issues.push({ collection: 'clients', reason: error.code, field: error.detail, kind: 'CONTACT_REVIEW' }); }
}
run('clients', doc => {
  if (excluded.has(norm(doc.clientName))) return 'EXCLUDED_CLIENT';
  const canonical = aliases.get(norm(doc.clientName)); if (!canonical) throw reason('UNMAPPED_CLIENT');
  const id = canonicalClients.get(canonical);
  for (const details of doc.pocContacts) contact(id, details, doc.deletedAt, doc.createdAt);
  // Email-as-client aliases are explicitly approved associations, even when the
  // old contact array contained only a placeholder. Preserve the alias as contact.
  const aliasEmail = /<?([^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)>?/.exec(doc.clientName)?.[1];
  if (aliasEmail) contact(id, { name: doc.clientName.replace(/\s*<.*>$/, ''), email: aliasEmail }, doc.deletedAt, doc.createdAt);
  map('clients', doc._id, 'client', id);
});
const candidateCodes = new Set(), candidateEmails = new Set();
run('candidates', doc => {
  if (candidateEmails.has(norm(doc.email)) || candidateCodes.has(norm(doc.candidateId))) throw reason('DUPLICATE_CANDIDATE');
  if (!['New', 'Parsed', 'Submitted'].includes(doc.status)) throw reason('UNKNOWN_CANDIDATE_STATUS');
  const id = add('candidate', { ...splitName(doc.name), candidateCode: doc.candidateId, email: doc.email.trim(), phone: doc.phone, currentLocation: doc.currentLocation, preferredLocation: doc.preferredLocation, totalExperienceYears: doc.totalExperienceYears, relevantExperienceYears: doc.relevantExperienceYears, currentCompany: doc.currentCompany, currentCtc: doc.currentCtc, expectedCtc: doc.expectedCtc, noticePeriodDays: doc.noticePeriodDays, status: 'ACTIVE', summary: doc.notes, createdById: required('users', doc.sourcedByRecruiterId), deletedAt: doc.deletedAt, ...dates(doc) });
  candidateEmails.add(norm(doc.email)); candidateCodes.add(norm(doc.candidateId)); map('candidates', doc._id, 'candidate', id);
});
// Candidate child records do not prevent a valid parent from being imported.
const skillIds = new Map();
const collationKeys=read(join(staging,'skill-collation-keys.json'));
function skill(value) {
  const name = String(value || '').trim(); if (!name) return;
  validate('skill',{name});
  const key = collationKeys[norm(name)]; assert.ok(key,'Missing native skill comparison key');
  if (skillIds.has(key)) return skillIds.get(key);
  const id = add('skill', { name }); skillIds.set(key, id); return id;
}
for (const doc of source.candidates) {
  const candidateId = mapped('candidates', doc._id); if (!candidateId) continue;
  const linkedSkills=new Set();
  for (const value of [...new Set(doc.skills.map(norm))]) {
    try { const skillId = skill(value); if (skillId&&!linkedSkills.has(skillId)) {add('candidateSkill', { candidateId, skillId });linkedSkills.add(skillId);} }
    catch (error) { plan.issues.push({ collection:'candidates', sourceId:doc._id, reason:error.code, field:error.detail, kind:'SKILL_REVIEW' }); }
  }
  if (doc.qualification) try { add('candidateEducation', { candidateId, qualification: doc.qualification }); } catch(error) { plan.issues.push({ collection:'candidates', sourceId:doc._id, reason:error.code, field:error.detail, kind:'EDUCATION_REVIEW' }); }
  add('candidateSearchIndex', { candidateId, searchText: [doc.name,doc.email,doc.phone,doc.currentLocation,doc.currentCompany,...doc.skills].filter(Boolean).join(' '), updatedAt:doc.updatedAt });
}
const storageFiles = manifest.files;
const verifiedFiles = new Map();
for (const file of source.file_metadata) {
  const matches = storageFiles.filter(entry => entry.path === file.storageKey || entry.path.endsWith('/' + file.storageKey));
  if (matches.length === 1 && matches[0].bytes === file.sizeBytes && matches[0].sha256 === file.checksumSha256) verifiedFiles.set(file._id, matches[0]);
}
const resumesByCandidate = new Map();
for (const doc of [...source.candidate_documents].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a._id.localeCompare(b._id))) {
  // Process through run below in stable chronological order.
  (resumesByCandidate.get(doc.candidateId) || (()=>{const rows=[];resumesByCandidate.set(doc.candidateId,rows);return rows;})()).push(doc);
}
run('candidate_documents', doc => {
  if (doc.documentType !== 'Resume') throw reason('UNKNOWN_DOCUMENT_TYPE');
  const file = byId.file_metadata.get(doc.fileMetadataId), verified = verifiedFiles.get(doc.fileMetadataId);
  if (!file || !verified) throw reason('FILE_NOT_VERIFIED');
  const documents = resumesByCandidate.get(doc.candidateId);
  const primaries = documents.filter(item=>item.isPrimaryResume && !item.deletedAt);
  if (primaries.length > 1) throw reason('MULTIPLE_CURRENT_RESUMES');
  const version = documents.findIndex(item=>item._id === doc._id);
  const storageKey = 'mra-v2/resumes/' + doc._id + '/' + verified.path.split('/').at(-1);
  const id = add('candidateResume', { candidateId: required('candidates', doc.candidateId), version, fileName:file.originalName, storageKey, mimeType:file.mimeType, fileSizeBytes:String(file.sizeBytes), fileHash:verified.sha256, isCurrent:doc.isPrimaryResume && !doc.deletedAt, uploadedById:required('users',file.uploadedBy), createdAt:doc.createdAt });
  plan.copies.push({ source: verified.path, storageKey, bytes:verified.bytes, sha256:verified.sha256 }); map('candidate_documents',doc._id,'candidateResume',id);
});
const requirementStatuses = { Open:'OPEN', Assigned:'ASSIGNED', Sourcing:'SOURCING', Submission:'SUBMISSION', Interviewed:'INTERVIEWED', Closed:'CLOSED', Reopened:'REOPENED', 'Re Opened':'REOPENED', 'On Hold':'ON_HOLD' };
const workModes = { 'On-site':'ONSITE', Hybrid:'HYBRID', Remote:'REMOTE' };
const requirementCodes = new Set();
run('requirements', doc => {
  const clientId = required('clients',doc.clientId);
  const workMode = workModes[doc.workMode || doc.legacy?.workMode]; if (!workMode) throw reason('MISSING_OR_AMBIGUOUS_WORK_MODE');
  const currency = doc.budgetRange.currency; if (!['INR','USD'].includes(currency)) throw reason('AMBIGUOUS_SALARY_UNIT');
  if (requirementCodes.has(norm(doc.reqCode))) throw reason('DUPLICATE_REQUIREMENT_CODE');
  const id = add('requirement', { requirementCode:doc.reqCode, clientId, title:doc.title, jobDescriptionRaw:doc.description || doc.sourceEmailBody || null, numberOfPositions:doc.openings, minExperienceYears:doc.experienceRange.min, maxExperienceYears:doc.experienceRange.max, minSalary:doc.budgetRange.min, maxSalary:doc.budgetRange.max, currency, workMode, location:doc.location, priority:doc.priority?.toUpperCase(), status:requirementStatuses[doc.status], createdById:migrationActor, leadId:doc.assignedLeadId ? required('users',doc.assignedLeadId) : null, deletedAt:doc.deletedAt, ...dates(doc) });
  requirementCodes.add(norm(doc.reqCode)); map('requirements',doc._id,'requirement',id);
});
for (const doc of source.requirements) {
  const requirementId=mapped('requirements',doc._id);if(!requirementId)continue;
  const mandatory=new Set(doc.mandatorySkills.map(norm));
  const linkedSkills=new Map();
  for(const value of new Set([...doc.mandatorySkills,...doc.skillsRequired].map(norm)))try { const skillId=skill(value);if(skillId&&!linkedSkills.has(skillId)){add('requirementSkill',{requirementId,skillId,classification:mandatory.has(value)?'MANDATORY':'PREFERRED'});linkedSkills.set(skillId,true);} }catch(error){plan.issues.push({collection:'requirements',sourceId:doc._id,reason:error.code,kind:'SKILL_REVIEW'});}
}
const activeAssignments=new Set();
run('requirement_assignments',doc=>{
  const requirementId=required('requirements',doc.requirementId),userId=required('users',doc.recruiterId),assignedById=required('users',doc.assignedBy);
  const status={ACTIVE:'ACTIVE',REVOKED:'UNASSIGNED'}[doc.status]; if(!status)throw reason('UNKNOWN_ASSIGNMENT_STATUS');
  const key=requirementId+':'+userId;if(status==='ACTIVE'&&activeAssignments.has(key))throw reason('DUPLICATE_ACTIVE_ASSIGNMENT');
  const id=add('requirementAssignment',{requirementId,userId,assignedById,status,assignmentType:assignedById===userId?'SELF':'MANUAL',assignedAt:doc.assignedOn,notes:doc.notes});
  if(status==='ACTIVE')activeAssignments.add(key);map('requirement_assignments',doc._id,'requirementAssignment',id);
});
// V2 has no historical resume reference in submissions. Do not substitute the
// candidate's current resume or fabricate snapshot/approval history.
run('submissions',()=>{throw reason('MISSING_EXACT_HISTORICAL_RESUME');});
for(const collection of ['submission_histories','interviews','interview_feedbacks','client_submit_approvals'])run(collection,()=>{throw reason('SUBMISSION_HISTORY_REQUIRES_REVIEW');});
// Preserve general legacy histories as audit events rather than pretending each
// event represents a V3 state transition. Retain the original document privately.
for(const collection of ['requirement_histories','activity_logs','user_audit_logs','recruiter_login_histories','daily_attendance_reports'])run(collection,doc=>{
  const actor=doc.performedBy||doc.userObjectId||doc.userId;
  const requirementId=doc.requirementId?mapped('requirements',doc.requirementId):null;
  const id=add('auditLog',{actorUserId:mapped('users',actor)||null,action:'LEGACY_V2_'+(doc.action||collection).toUpperCase(),entityName:doc.requirementId?'REQUIREMENT':'LEGACY_V2',entityId:requirementId||null,details:{sourceCollection:collection,sourceObjectId:doc._id,sourceArchiveSha256:manifest.archiveSha256,legacyAction:doc.action||null,sourceActorObjectId:actor||null,sourceEntityObjectId:doc.requirementId||doc.targetId||null,privateSourcePreserved:true},createdAt:doc.createdAt,correlationId:'v2:'+doc._id});
  map(collection,doc._id,'auditLog',id);return 'IMPORTED_AUDIT_REFERENCE';
});
const entityCollections={requirement:'requirements',candidate:'candidates',submission:'submissions',user:'users',interview:'interviews'};
run('notifications',doc=>{
  const collection=entityCollections[doc.entityType];if(!collection)throw reason('UNKNOWN_NOTIFICATION_ENTITY');
  const entityId=required(collection,doc.entityId);
  const type=doc.type.includes('assign')?'ASSIGNMENT':doc.type.includes('interview')?'INTERVIEW':doc.type.includes('submission')||doc.type.includes('approval')?'SUBMISSION':'SYSTEM';
  const id=add('notification',{recipientUserId:required('users',doc.userId),title:doc.title,message:doc.message,type,severity:'INFO',entityType:doc.entityType.toUpperCase(),entityId,isRead:!!doc.readAt,readAt:doc.readAt,...dates(doc)});
  map('notifications',doc._id,'notification',id);
});
run('email_ingestion_events',doc=>{
  const requirementId=required('requirements',doc.requirementId);
  const id=add('requirementSource',{requirementId,sourceType:'LEGACY_V2_EMAIL',sourceReference:doc.graphMessageId||doc.internetMessageId||doc._id,createdAt:doc.createdAt});
  map('email_ingestion_events',doc._id,'requirementSource',id);return 'IMPORTED_SOURCE_REFERENCE';
});
run('file_metadata',doc=>verifiedFiles.has(doc._id)?'PRESERVED_VERIFIED_STORAGE':'REVIEW_FILE_VERIFICATION');
for(const collection of ['organizations','counters'])run(collection,()=> 'PRESERVED_SOURCE_METADATA');
for(const collection of Object.keys(source))assert.equal(plan.decisions.filter(d=>d.collection===collection).length,source[collection].length,'Unaccounted source collection: '+collection);
// Generic validation, including required scalar relations, runs once again on
// the final plan. Actual MySQL constraints are then checked by rollback dry-run.
for(const [model,rows] of Object.entries(plan.rows))for(const row of rows)validate(model,row);
const summary={sourceDocuments:plan.decisions.length,canonicalClients:rules.clients.length,rowsByModel:Object.fromEntries(Object.entries(plan.rows).map(([model,rows])=>[model,rows.length])),outcomes:{},reviewReasons:{},secondaryReviewIssues:plan.issues.length,verifiedFileMetadata:verifiedFiles.size,filesToCopy:plan.copies.length,sourceSha256:plan.sourceSha256,rulesSha256:plan.rulesSha256};
for(const decision of plan.decisions){const stats=summary.outcomes[decision.collection]||={};stats[decision.outcome]=(stats[decision.outcome]||0)+1;if(decision.reason)summary.reviewReasons[decision.reason]=(summary.reviewReasons[decision.reason]||0)+1;}
const bytes=JSON.stringify(plan);const planSha256=hash(bytes);
writeFileSync(join(staging,'import-plan.json'),bytes,{mode:0o600});
writeFileSync(join(staging,'import-plan.sha256'),planSha256);
const reviewRecords=plan.decisions.filter(item=>item.outcome==='REVIEW'||item.outcome.startsWith('REVIEW_')).map(item=>({...item,sourceDocument:byId[item.collection].get(item.sourceId)}));
writeFileSync(join(staging,'review-records.json'),JSON.stringify({sourceSha256:plan.sourceSha256,planSha256,records:reviewRecords,secondaryIssues:plan.issues},null,2),{mode:0o600});
writeFileSync(join(root,'docs/database/mra-v2-import-plan-summary.json'),JSON.stringify({...summary,planSha256},null,2)+'\n');
console.log(JSON.stringify({...summary,planSha256},null,2));
