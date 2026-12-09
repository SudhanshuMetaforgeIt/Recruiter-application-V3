# MySQL migrated schema audit

Observed: 2026-11-24T08:53:26.003Z. This is a new live read-only inspection, not a copied previous audit.

## A. Database identification

Verified SELECT DATABASE(): **mra_v3**. MySQL 8.4.11; collation utf8mb4_0900_ai_ci. Prisma/Client 6.19.3. Existing Next.js/FastAPI architecture and datasource/singleton are unchanged. Environment credentials were loaded without displaying them.

## B. Before-and-after table inventory

Expected approved entities: **62**. Existing mapped models: **63** (includes retained document_assets). Initial/final MySQL table counts: **64/64**, including _prisma_migrations.

| Table | Module | Before rows | After rows |
|---|---|---:|---:|
| _prisma_migrations | Prisma metadata | 5 | 5 |
| activity_logs | Logging | 0 | 0 |
| audit_logs | Logging | 6086 | 6086 |
| candidate_ai_extractions | Candidate | 0 | 0 |
| candidate_education | Candidate | 4917 | 4917 |
| candidate_profiles | Candidate | 22094 | 22094 |
| candidate_resume_versions | Candidate | 5345 | 5345 |
| candidate_search_index | Candidate | 22094 | 22094 |
| candidate_skills | Candidate | 343481 | 343481 |
| candidate_work_experience | Candidate | 0 | 0 |
| client_contacts | Client | 103 | 103 |
| client_sender_rules | Client | 7 | 7 |
| clients | Client | 9 | 9 |
| communication_attachments | Communication | 0 | 0 |
| communication_attempts | Communication | 0 | 0 |
| communication_logs | Communication | 0 | 0 |
| communication_recipients | Communication | 0 | 0 |
| document_assets | Retained shared extension | 0 | 0 |
| interview_feedback | Interview | 0 | 0 |
| interview_rounds | Interview | 0 | 0 |
| interview_schedule_history | Interview | 0 | 0 |
| legacy_v2_deferred_records | MigrationArchive | 2812 | 2812 |
| notification_deliveries | Notifications | 0 | 0 |
| notification_delivery_attempts | Notifications | 0 | 0 |
| notifications | Notifications | 4000 | 4000 |
| offer_documents | Offer | 0 | 0 |
| offer_status_history | Offer | 0 | 0 |
| offers | Offer | 0 | 0 |
| performance_target_history | Reports | 0 | 0 |
| performance_targets | Reports | 0 | 0 |
| permissions | IAM | 26 | 26 |
| report_generation_jobs | Reports | 0 | 0 |
| requirement_ai_extractions | Requirement | 0 | 0 |
| requirement_assignments | Requirement | 692 | 692 |
| requirement_documents | Requirement | 0 | 0 |
| requirement_skills | Requirement | 15341 | 15341 |
| requirement_sources | Requirement | 685 | 685 |
| requirement_status_history | Requirement | 0 | 0 |
| requirements | Requirement | 1140 | 1140 |
| role_permissions | IAM | 111 | 111 |
| roles | IAM | 7 | 7 |
| skills | Requirement | 52636 | 52636 |
| submission_ai_matches | Submission | 0 | 0 |
| submission_profile_snapshots | Submission | 0 | 0 |
| submission_status_history | Submission | 0 | 0 |
| submissions | Submission | 0 | 0 |
| system_config_categories | SystemConfiguration | 8 | 8 |
| system_configurations | SystemConfiguration | 37 | 37 |
| system_error_logs | Logging | 0 | 0 |
| system_feature_toggles | SystemConfiguration | 1 | 1 |
| team_members | IAM | 0 | 0 |
| teams | IAM | 0 | 0 |
| transaction_logs | Logging | 0 | 0 |
| user_roles | IAM | 34 | 34 |
| user_sessions | IAM | 0 | 0 |
| users | IAM | 35 | 35 |
| vendor_ai_extractions | Vendor | 0 | 0 |
| vendor_candidate_sources | Vendor | 0 | 0 |
| vendor_contacts | Vendor | 0 | 0 |
| vendor_requirement_shares | Vendor | 0 | 0 |
| vendor_response_records | Vendor | 0 | 0 |
| vendor_users | Vendor | 0 | 0 |
| vendors | Vendor | 0 | 0 |
| workflow_executions | Logging | 0 | 0 |

## C. Expected versus actual comparison

| Expected Table | Exists in MySQL? | Exists in Prisma? | Structurally Correct? | Action |
|---|---|---|---|---|
| legacy_v2_deferred_records | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| users | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| roles | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| user_roles | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| permissions | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| role_permissions | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| teams | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| team_members | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| user_sessions | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| candidate_profiles | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| candidate_skills | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| candidate_education | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| candidate_work_experience | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| candidate_resume_versions | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| candidate_ai_extractions | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| candidate_search_index | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| requirements | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| requirement_assignments | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| requirement_status_history | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| requirement_documents | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| requirement_sources | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| skills | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| requirement_skills | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| requirement_ai_extractions | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| submissions | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| submission_status_history | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| submission_ai_matches | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| submission_profile_snapshots | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| interview_rounds | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| interview_schedule_history | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| interview_feedback | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| offers | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| offer_status_history | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| offer_documents | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| communication_logs | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| communication_recipients | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| communication_attempts | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| communication_attachments | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| notifications | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| notification_deliveries | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| notification_delivery_attempts | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| audit_logs | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| activity_logs | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| workflow_executions | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| transaction_logs | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| system_error_logs | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| performance_targets | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| performance_target_history | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| report_generation_jobs | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| clients | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| client_contacts | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| client_sender_rules | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| vendors | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| vendor_users | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| vendor_contacts | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| vendor_requirement_shares | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| vendor_response_records | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| vendor_candidate_sources | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| vendor_ai_extractions | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| system_config_categories | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| system_configurations | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |
| system_feature_toggles | Yes | Yes | COMPLETE (database representation) | Preserve; no migration needed |

## D. Column-by-column audit

Every live column is listed below. Native types/enums and nullability are checked against generated Prisma metadata. Defaults and the rest of modeled schema are checked by Prisma live-schema diff; definitions beyond Prisma (CHECKs and expression indexes) are independently compared against the immutable applied SQL. COMPLETE means the approved database representation exists, not that service workflows are implemented. No separate approved field-by-field ERD was supplied, so additional business fields are not inferred.

| Table.column | MySQL type | Nullable | Default | PK | Unique participation | Prisma mapping | ERD/schema compliance |
|---|---|---|---|---|---|---|---|
| _prisma_migrations.id | varchar(36) | NO | NULL | Yes | PRIMARY | Prisma migration engine | PRISMA_MANAGED_METADATA |
| _prisma_migrations.checksum | varchar(64) | NO | NULL | No | No | Prisma migration engine | PRISMA_MANAGED_METADATA |
| _prisma_migrations.finished_at | datetime(3) | YES | NULL | No | No | Prisma migration engine | PRISMA_MANAGED_METADATA |
| _prisma_migrations.migration_name | varchar(255) | NO | NULL | No | No | Prisma migration engine | PRISMA_MANAGED_METADATA |
| _prisma_migrations.logs | text | YES | NULL | No | No | Prisma migration engine | PRISMA_MANAGED_METADATA |
| _prisma_migrations.rolled_back_at | datetime(3) | YES | NULL | No | No | Prisma migration engine | PRISMA_MANAGED_METADATA |
| _prisma_migrations.started_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Prisma migration engine | PRISMA_MANAGED_METADATA |
| _prisma_migrations.applied_steps_count | int unsigned | NO | 0 | No | No | Prisma migration engine | PRISMA_MANAGED_METADATA |
| activity_logs.id | bigint | NO | NULL | Yes | PRIMARY | ActivityLog.id | MATCH |
| activity_logs.user_id | bigint | NO | NULL | No | No | ActivityLog.userId | MATCH |
| activity_logs.activity_type | varchar(100) | NO | NULL | No | No | ActivityLog.activityType | MATCH |
| activity_logs.description | text | NO | NULL | No | No | ActivityLog.description | MATCH |
| activity_logs.metadata | json | YES | NULL | No | No | ActivityLog.metadata | MATCH |
| activity_logs.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | ActivityLog.createdAt | MATCH |
| activity_logs.correlation_id | varchar(100) | YES | NULL | No | No | ActivityLog.correlationId | MATCH |
| audit_logs.id | bigint | NO | NULL | Yes | PRIMARY | AuditLog.id | MATCH |
| audit_logs.actor_user_id | bigint | YES | NULL | No | No | AuditLog.actorUserId | MATCH |
| audit_logs.action | varchar(100) | NO | NULL | No | No | AuditLog.action | MATCH |
| audit_logs.entity_name | varchar(100) | NO | NULL | No | No | AuditLog.entityName | MATCH |
| audit_logs.entity_id | bigint | YES | NULL | No | No | AuditLog.entityId | MATCH |
| audit_logs.old_values | json | YES | NULL | No | No | AuditLog.oldValues | MATCH |
| audit_logs.new_values | json | YES | NULL | No | No | AuditLog.newValues | MATCH |
| audit_logs.ip_address | varchar(45) | YES | NULL | No | No | AuditLog.ipAddress | MATCH |
| audit_logs.user_agent | text | YES | NULL | No | No | AuditLog.userAgent | MATCH |
| audit_logs.details | json | YES | NULL | No | No | AuditLog.details | MATCH |
| audit_logs.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | AuditLog.createdAt | MATCH |
| audit_logs.correlation_id | varchar(100) | YES | NULL | No | No | AuditLog.correlationId | MATCH |
| candidate_ai_extractions.id | bigint | NO | NULL | Yes | PRIMARY | CandidateAiExtraction.id | MATCH |
| candidate_ai_extractions.candidate_id | bigint | YES | NULL | No | No | CandidateAiExtraction.candidateId | MATCH |
| candidate_ai_extractions.resume_id | bigint | NO | NULL | No | No | CandidateAiExtraction.resumeId | MATCH |
| candidate_ai_extractions.raw_extraction | json | YES | NULL | No | No | CandidateAiExtraction.rawExtraction | MATCH |
| candidate_ai_extractions.parsed_data | json | YES | NULL | No | No | CandidateAiExtraction.parsedData | MATCH |
| candidate_ai_extractions.confidence_score | decimal(5,2) | YES | NULL | No | No | CandidateAiExtraction.confidenceScore | MATCH |
| candidate_ai_extractions.review_status | enum('PENDING_REVIEW','APPROVED','REJECTED','EDITED_AND_APPROVED') | NO | PENDING_REVIEW | No | No | CandidateAiExtraction.reviewStatus | MATCH |
| candidate_ai_extractions.reviewed_by_id | bigint | YES | NULL | No | No | CandidateAiExtraction.reviewedById | MATCH |
| candidate_ai_extractions.reviewed_at | datetime(3) | YES | NULL | No | No | CandidateAiExtraction.reviewedAt | MATCH |
| candidate_ai_extractions.review_notes | text | YES | NULL | No | No | CandidateAiExtraction.reviewNotes | MATCH |
| candidate_ai_extractions.ai_execution_id | bigint | YES | NULL | No | No | CandidateAiExtraction.aiExecutionId | MATCH |
| candidate_ai_extractions.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | CandidateAiExtraction.createdAt | MATCH |
| candidate_ai_extractions.updated_at | datetime(3) | NO | NULL | No | No | CandidateAiExtraction.updatedAt | MATCH |
| candidate_ai_extractions.error_message | text | YES | NULL | No | No | CandidateAiExtraction.errorMessage | MATCH |
| candidate_education.id | bigint | NO | NULL | Yes | PRIMARY | CandidateEducation.id | MATCH |
| candidate_education.candidate_id | bigint | NO | NULL | No | No | CandidateEducation.candidateId | MATCH |
| candidate_education.qualification | varchar(255) | NO | NULL | No | No | CandidateEducation.qualification | MATCH |
| candidate_education.institution | varchar(255) | YES | NULL | No | No | CandidateEducation.institution | MATCH |
| candidate_education.start_date | date | YES | NULL | No | No | CandidateEducation.startDate | MATCH |
| candidate_education.end_date | date | YES | NULL | No | No | CandidateEducation.endDate | MATCH |
| candidate_profiles.id | bigint | NO | NULL | Yes | PRIMARY | Candidate.id | MATCH |
| candidate_profiles.candidate_code | varchar(50) | NO | NULL | No | candidate_profiles_candidate_code_key | Candidate.candidateCode | MATCH |
| candidate_profiles.first_name | varchar(100) | NO | NULL | No | No | Candidate.firstName | MATCH |
| candidate_profiles.last_name | varchar(100) | NO | NULL | No | No | Candidate.lastName | MATCH |
| candidate_profiles.email | varchar(255) | NO | NULL | No | candidate_profiles_email_key | Candidate.email | MATCH |
| candidate_profiles.phone | varchar(50) | NO | NULL | No | No | Candidate.phone | MATCH |
| candidate_profiles.alternate_phone | varchar(50) | YES | NULL | No | No | Candidate.alternatePhone | MATCH |
| candidate_profiles.current_location | varchar(150) | YES | NULL | No | No | Candidate.currentLocation | MATCH |
| candidate_profiles.preferred_location | varchar(150) | YES | NULL | No | No | Candidate.preferredLocation | MATCH |
| candidate_profiles.total_experience_years | decimal(4,2) | YES | NULL | No | No | Candidate.totalExperienceYears | MATCH |
| candidate_profiles.relevant_experience_years | decimal(4,2) | YES | NULL | No | No | Candidate.relevantExperienceYears | MATCH |
| candidate_profiles.current_company | varchar(200) | YES | NULL | No | No | Candidate.currentCompany | MATCH |
| candidate_profiles.current_designation | varchar(200) | YES | NULL | No | No | Candidate.currentDesignation | MATCH |
| candidate_profiles.current_ctc | decimal(12,2) | YES | NULL | No | No | Candidate.currentCtc | MATCH |
| candidate_profiles.expected_ctc | decimal(12,2) | YES | NULL | No | No | Candidate.expectedCtc | MATCH |
| candidate_profiles.currency | varchar(10) | NO | INR | No | No | Candidate.currency | MATCH |
| candidate_profiles.notice_period_days | int | YES | NULL | No | No | Candidate.noticePeriodDays | MATCH |
| candidate_profiles.primary_skill | varchar(150) | YES | NULL | No | No | Candidate.primarySkill | MATCH |
| candidate_profiles.status | enum('ACTIVE','INACTIVE','BLACKLISTED','PLACED','DO_NOT_CONTACT') | NO | ACTIVE | No | No | Candidate.status | MATCH |
| candidate_profiles.source | varchar(100) | YES | NULL | No | No | Candidate.source | MATCH |
| candidate_profiles.summary | text | YES | NULL | No | No | Candidate.summary | MATCH |
| candidate_profiles.created_by_id | bigint | NO | NULL | No | No | Candidate.createdById | MATCH |
| candidate_profiles.updated_by_id | bigint | YES | NULL | No | No | Candidate.updatedById | MATCH |
| candidate_profiles.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Candidate.createdAt | MATCH |
| candidate_profiles.updated_at | datetime(3) | NO | NULL | No | No | Candidate.updatedAt | MATCH |
| candidate_profiles.deleted_at | datetime(3) | YES | NULL | No | No | Candidate.deletedAt | MATCH |
| candidate_resume_versions.id | bigint | NO | NULL | Yes | candidate_resume_versions_id_candidate_id_key, PRIMARY | CandidateResume.id | MATCH |
| candidate_resume_versions.candidate_id | bigint | NO | NULL | No | candidate_resume_versions_candidate_id_version_key, candidate_resume_versions_id_candidate_id_key | CandidateResume.candidateId | MATCH |
| candidate_resume_versions.version | int | NO | 0 | No | candidate_resume_versions_candidate_id_version_key | CandidateResume.version | MATCH |
| candidate_resume_versions.file_name | varchar(255) | NO | NULL | No | No | CandidateResume.fileName | MATCH |
| candidate_resume_versions.storage_key | varchar(500) | NO | NULL | No | candidate_resume_versions_storage_key_key | CandidateResume.storageKey | MATCH |
| candidate_resume_versions.mime_type | varchar(100) | NO | NULL | No | No | CandidateResume.mimeType | MATCH |
| candidate_resume_versions.file_size_bytes | bigint | NO | NULL | No | No | CandidateResume.fileSizeBytes | MATCH |
| candidate_resume_versions.file_hash | varchar(128) | YES | NULL | No | No | CandidateResume.fileHash | MATCH |
| candidate_resume_versions.is_current | tinyint(1) | NO | 1 | No | No | CandidateResume.isCurrent | MATCH |
| candidate_resume_versions.uploaded_by_id | bigint | NO | NULL | No | No | CandidateResume.uploadedById | MATCH |
| candidate_resume_versions.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | CandidateResume.createdAt | MATCH |
| candidate_resume_versions.extracted_text | longtext | YES | NULL | No | No | CandidateResume.extractedText | MATCH |
| candidate_search_index.candidate_id | bigint | NO | NULL | Yes | PRIMARY | CandidateSearchIndex.candidateId | MATCH |
| candidate_search_index.search_text | longtext | NO | NULL | No | No | CandidateSearchIndex.searchText | MATCH |
| candidate_search_index.updated_at | datetime(3) | NO | NULL | No | No | CandidateSearchIndex.updatedAt | MATCH |
| candidate_skills.candidate_id | bigint | NO | NULL | Yes | PRIMARY | CandidateSkill.candidateId | MATCH |
| candidate_skills.skill_id | bigint | NO | NULL | Yes | PRIMARY | CandidateSkill.skillId | MATCH |
| candidate_work_experience.id | bigint | NO | NULL | Yes | PRIMARY | CandidateWorkExperience.id | MATCH |
| candidate_work_experience.candidate_id | bigint | NO | NULL | No | No | CandidateWorkExperience.candidateId | MATCH |
| candidate_work_experience.employer | varchar(255) | NO | NULL | No | No | CandidateWorkExperience.employer | MATCH |
| candidate_work_experience.designation | varchar(200) | YES | NULL | No | No | CandidateWorkExperience.designation | MATCH |
| candidate_work_experience.start_date | date | YES | NULL | No | No | CandidateWorkExperience.startDate | MATCH |
| candidate_work_experience.end_date | date | YES | NULL | No | No | CandidateWorkExperience.endDate | MATCH |
| candidate_work_experience.description | text | YES | NULL | No | No | CandidateWorkExperience.description | MATCH |
| client_contacts.id | bigint | NO | NULL | Yes | PRIMARY | ClientContact.id | MATCH |
| client_contacts.client_id | bigint | NO | NULL | No | No | ClientContact.clientId | MATCH |
| client_contacts.name | varchar(100) | NO | NULL | No | No | ClientContact.name | MATCH |
| client_contacts.email | varchar(255) | NO | NULL | No | No | ClientContact.email | MATCH |
| client_contacts.phone | varchar(50) | YES | NULL | No | No | ClientContact.phone | MATCH |
| client_contacts.designation | varchar(100) | YES | NULL | No | No | ClientContact.designation | MATCH |
| client_contacts.is_primary | tinyint(1) | NO | 0 | No | No | ClientContact.isPrimary | MATCH |
| client_contacts.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | ClientContact.createdAt | MATCH |
| client_contacts.updated_at | datetime(3) | NO | NULL | No | No | ClientContact.updatedAt | MATCH |
| client_contacts.deleted_at | datetime(3) | YES | NULL | No | No | ClientContact.deletedAt | MATCH |
| client_sender_rules.id | bigint | NO | NULL | Yes | PRIMARY | ClientSenderRule.id | MATCH |
| client_sender_rules.sender_email | varchar(254) | NO | NULL | No | client_sender_rules_sender_email_key | ClientSenderRule.senderEmail | MATCH |
| client_sender_rules.client_id | bigint | NO | NULL | No | No | ClientSenderRule.clientId | MATCH |
| client_sender_rules.is_active | tinyint(1) | NO | 1 | No | No | ClientSenderRule.isActive | MATCH |
| client_sender_rules.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | ClientSenderRule.createdAt | MATCH |
| client_sender_rules.updated_at | datetime(3) | NO | NULL | No | No | ClientSenderRule.updatedAt | MATCH |
| clients.id | bigint | NO | NULL | Yes | PRIMARY | Client.id | MATCH |
| clients.name | varchar(150) | NO | NULL | No | clients_name_key | Client.name | MATCH |
| clients.code | varchar(50) | YES | NULL | No | clients_code_key | Client.code | MATCH |
| clients.industry | varchar(100) | YES | NULL | No | No | Client.industry | MATCH |
| clients.website | varchar(255) | YES | NULL | No | No | Client.website | MATCH |
| clients.status | enum('ACTIVE','INACTIVE','ON_HOLD') | NO | ACTIVE | No | No | Client.status | MATCH |
| clients.tier | varchar(50) | YES | NULL | No | No | Client.tier | MATCH |
| clients.created_by_id | bigint | NO | NULL | No | No | Client.createdById | MATCH |
| clients.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Client.createdAt | MATCH |
| clients.updated_at | datetime(3) | NO | NULL | No | No | Client.updatedAt | MATCH |
| clients.deleted_at | datetime(3) | YES | NULL | No | No | Client.deletedAt | MATCH |
| communication_attachments.id | bigint | NO | NULL | Yes | PRIMARY | CommunicationAttachment.id | MATCH |
| communication_attachments.communication_id | bigint | NO | NULL | No | No | CommunicationAttachment.communicationId | MATCH |
| communication_attachments.file_name | varchar(255) | NO | NULL | No | No | CommunicationAttachment.fileName | MATCH |
| communication_attachments.storage_key | varchar(500) | NO | NULL | No | communication_attachments_storage_key_key | CommunicationAttachment.storageKey | MATCH |
| communication_attachments.mime_type | varchar(100) | NO | NULL | No | No | CommunicationAttachment.mimeType | MATCH |
| communication_attachments.file_size_bytes | bigint | NO | NULL | No | No | CommunicationAttachment.fileSizeBytes | MATCH |
| communication_attachments.file_hash | varchar(128) | YES | NULL | No | No | CommunicationAttachment.fileHash | MATCH |
| communication_attachments.uploaded_by_id | bigint | NO | NULL | No | No | CommunicationAttachment.uploadedById | MATCH |
| communication_attachments.uploaded_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | CommunicationAttachment.uploadedAt | MATCH |
| communication_attempts.id | bigint | NO | NULL | Yes | PRIMARY | CommunicationAttempt.id | MATCH |
| communication_attempts.communication_id | bigint | NO | NULL | No | communication_attempts_communication_id_attempt_number_key | CommunicationAttempt.communicationId | MATCH |
| communication_attempts.attempt_number | int | NO | NULL | No | communication_attempts_communication_id_attempt_number_key | CommunicationAttempt.attemptNumber | MATCH |
| communication_attempts.status | enum('SUCCESS','FAILED') | NO | NULL | No | No | CommunicationAttempt.status | MATCH |
| communication_attempts.provider_response_code | varchar(100) | YES | NULL | No | No | CommunicationAttempt.providerResponseCode | MATCH |
| communication_attempts.provider_response_body | text | YES | NULL | No | No | CommunicationAttempt.providerResponseBody | MATCH |
| communication_attempts.error_message | text | YES | NULL | No | No | CommunicationAttempt.errorMessage | MATCH |
| communication_attempts.attempted_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | CommunicationAttempt.attemptedAt | MATCH |
| communication_logs.id | bigint | NO | NULL | Yes | PRIMARY | Communication.id | MATCH |
| communication_logs.direction | enum('INBOUND','OUTBOUND') | NO | NULL | No | No | Communication.direction | MATCH |
| communication_logs.channel | enum('EMAIL','SMS','WHATSAPP','SYSTEM') | NO | EMAIL | No | No | Communication.channel | MATCH |
| communication_logs.provider | enum('MICROSOFT_GRAPH','INTERNAL','OTHER') | NO | MICROSOFT_GRAPH | No | No | Communication.provider | MATCH |
| communication_logs.message_id | varchar(255) | YES | NULL | No | No | Communication.messageId | MATCH |
| communication_logs.conversation_id | varchar(255) | YES | NULL | No | No | Communication.conversationId | MATCH |
| communication_logs.subject | varchar(500) | NO | NULL | No | No | Communication.subject | MATCH |
| communication_logs.sender | varchar(255) | NO | NULL | No | No | Communication.sender | MATCH |
| communication_logs.body_text | longtext | YES | NULL | No | No | Communication.bodyText | MATCH |
| communication_logs.body_html | longtext | YES | NULL | No | No | Communication.bodyHtml | MATCH |
| communication_logs.has_attachments | tinyint(1) | NO | 0 | No | No | Communication.hasAttachments | MATCH |
| communication_logs.status | enum('DRAFT','QUEUED','SENT','DELIVERED','FAILED','RECEIVED') | NO | SENT | No | No | Communication.status | MATCH |
| communication_logs.sent_at | datetime(3) | YES | NULL | No | No | Communication.sentAt | MATCH |
| communication_logs.received_at | datetime(3) | YES | NULL | No | No | Communication.receivedAt | MATCH |
| communication_logs.user_id | bigint | YES | NULL | No | No | Communication.userId | MATCH |
| communication_logs.candidate_id | bigint | YES | NULL | No | No | Communication.candidateId | MATCH |
| communication_logs.requirement_id | bigint | YES | NULL | No | No | Communication.requirementId | MATCH |
| communication_logs.submission_id | bigint | YES | NULL | No | No | Communication.submissionId | MATCH |
| communication_logs.client_id | bigint | YES | NULL | No | No | Communication.clientId | MATCH |
| communication_logs.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Communication.createdAt | MATCH |
| communication_logs.updated_at | datetime(3) | NO | NULL | No | No | Communication.updatedAt | MATCH |
| communication_logs.deleted_at | datetime(3) | YES | NULL | No | No | Communication.deletedAt | MATCH |
| communication_logs.offer_id | bigint | YES | NULL | No | No | Communication.offerId | MATCH |
| communication_logs.graph_mailbox_id | varchar(255) | YES | NULL | No | No | Communication.graphMailboxId | MATCH |
| communication_logs.graph_message_dedup_key | char(64) | YES | NULL | No | communication_logs_graph_message_dedup_key_key | Communication.graphMessageDedupKey | MATCH |
| communication_recipients.id | bigint | NO | NULL | Yes | PRIMARY | CommunicationRecipient.id | MATCH |
| communication_recipients.communication_id | bigint | NO | NULL | No | No | CommunicationRecipient.communicationId | MATCH |
| communication_recipients.type | enum('TO','CC','BCC') | NO | NULL | No | No | CommunicationRecipient.type | MATCH |
| communication_recipients.email | varchar(255) | NO | NULL | No | No | CommunicationRecipient.email | MATCH |
| communication_recipients.display_name | varchar(255) | YES | NULL | No | No | CommunicationRecipient.displayName | MATCH |
| document_assets.id | bigint | NO | NULL | Yes | PRIMARY | DocumentAsset.id | MATCH |
| document_assets.original_file_name | varchar(255) | NO | NULL | No | No | DocumentAsset.originalFileName | MATCH |
| document_assets.storage_key | varchar(500) | NO | NULL | No | document_assets_storage_key_key | DocumentAsset.storageKey | MATCH |
| document_assets.mime_type | varchar(100) | NO | NULL | No | No | DocumentAsset.mimeType | MATCH |
| document_assets.file_size_bytes | bigint | NO | NULL | No | No | DocumentAsset.fileSizeBytes | MATCH |
| document_assets.file_hash | varchar(128) | YES | NULL | No | No | DocumentAsset.fileHash | MATCH |
| document_assets.entity_type | varchar(100) | NO | NULL | No | No | DocumentAsset.entityType | MATCH |
| document_assets.entity_id | bigint | NO | NULL | No | No | DocumentAsset.entityId | MATCH |
| document_assets.uploaded_by_id | bigint | NO | NULL | No | No | DocumentAsset.uploadedById | MATCH |
| document_assets.uploaded_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | DocumentAsset.uploadedAt | MATCH |
| document_assets.deleted_at | datetime(3) | YES | NULL | No | No | DocumentAsset.deletedAt | MATCH |
| interview_feedback.id | bigint | NO | NULL | Yes | PRIMARY | InterviewFeedback.id | MATCH |
| interview_feedback.round_id | bigint | NO | NULL | No | uq_round_current_feedback | InterviewFeedback.roundId | MATCH |
| interview_feedback.outcome | enum('PASS','FAIL','HOLD') | NO | NULL | No | No | InterviewFeedback.outcome | MATCH |
| interview_feedback.notes | text | YES | NULL | No | No | InterviewFeedback.notes | MATCH |
| interview_feedback.score | decimal(4,2) | YES | NULL | No | No | InterviewFeedback.score | MATCH |
| interview_feedback.is_current | tinyint(1) | NO | 1 | No | No | InterviewFeedback.isCurrent | MATCH |
| interview_feedback.recorded_by_id | bigint | NO | NULL | No | No | InterviewFeedback.recordedById | MATCH |
| interview_feedback.recorded_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | InterviewFeedback.recordedAt | MATCH |
| interview_rounds.id | bigint | NO | NULL | Yes | PRIMARY | InterviewRound.id | MATCH |
| interview_rounds.submission_id | bigint | NO | NULL | No | uq_submission_active_interview | InterviewRound.submissionId | MATCH |
| interview_rounds.round_number | int | NO | NULL | No | No | InterviewRound.roundNumber | MATCH |
| interview_rounds.round_type | enum('L1','L2','FINAL') | NO | L1 | No | No | InterviewRound.roundType | MATCH |
| interview_rounds.status | enum('SCHEDULED','RESCHEDULED','COMPLETED_FEEDBACK_PENDING','PASS','FAIL','HOLD','CANCELLED') | NO | SCHEDULED | No | No | InterviewRound.status | MATCH |
| interview_rounds.is_active | tinyint(1) | NO | 1 | No | No | InterviewRound.isActive | MATCH |
| interview_rounds.scheduled_at | datetime(3) | NO | NULL | No | No | InterviewRound.scheduledAt | MATCH |
| interview_rounds.duration_minutes | int | YES | 60 | No | No | InterviewRound.durationMinutes | MATCH |
| interview_rounds.meeting_link | varchar(500) | YES | NULL | No | No | InterviewRound.meetingLink | MATCH |
| interview_rounds.interviewer_names | varchar(255) | YES | NULL | No | No | InterviewRound.interviewerNames | MATCH |
| interview_rounds.interviewer_emails | varchar(500) | YES | NULL | No | No | InterviewRound.interviewerEmails | MATCH |
| interview_rounds.cancelled_reason | text | YES | NULL | No | No | InterviewRound.cancelledReason | MATCH |
| interview_rounds.cancelled_at | datetime(3) | YES | NULL | No | No | InterviewRound.cancelledAt | MATCH |
| interview_rounds.cancelled_by_id | bigint | YES | NULL | No | No | InterviewRound.cancelledById | MATCH |
| interview_rounds.is_replacement | tinyint(1) | NO | 0 | No | No | InterviewRound.isReplacement | MATCH |
| interview_rounds.replaced_round_id | bigint | YES | NULL | No | No | InterviewRound.replacedRoundId | MATCH |
| interview_rounds.scheduled_by_id | bigint | NO | NULL | No | No | InterviewRound.scheduledById | MATCH |
| interview_rounds.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | InterviewRound.createdAt | MATCH |
| interview_rounds.updated_at | datetime(3) | NO | NULL | No | No | InterviewRound.updatedAt | MATCH |
| interview_rounds.deleted_at | datetime(3) | YES | NULL | No | No | InterviewRound.deletedAt | MATCH |
| interview_schedule_history.id | bigint | NO | NULL | Yes | PRIMARY | InterviewScheduleHistory.id | MATCH |
| interview_schedule_history.round_id | bigint | NO | NULL | No | No | InterviewScheduleHistory.roundId | MATCH |
| interview_schedule_history.scheduled_at | datetime(3) | NO | NULL | No | No | InterviewScheduleHistory.scheduledAt | MATCH |
| interview_schedule_history.duration_minutes | int | YES | NULL | No | No | InterviewScheduleHistory.durationMinutes | MATCH |
| interview_schedule_history.meeting_link | varchar(500) | YES | NULL | No | No | InterviewScheduleHistory.meetingLink | MATCH |
| interview_schedule_history.status | enum('SCHEDULED','RESCHEDULED','COMPLETED_FEEDBACK_PENDING','PASS','FAIL','HOLD','CANCELLED') | NO | NULL | No | No | InterviewScheduleHistory.status | MATCH |
| interview_schedule_history.reason | text | YES | NULL | No | No | InterviewScheduleHistory.reason | MATCH |
| interview_schedule_history.changed_by_id | bigint | NO | NULL | No | No | InterviewScheduleHistory.changedById | MATCH |
| interview_schedule_history.changed_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | InterviewScheduleHistory.changedAt | MATCH |
| legacy_v2_deferred_records.source_collection | varchar(64) | NO | NULL | Yes | PRIMARY | LegacyV2DeferredRecord.sourceCollection | MATCH |
| legacy_v2_deferred_records.source_object_id | char(24) | NO | NULL | Yes | PRIMARY | LegacyV2DeferredRecord.sourceObjectId | MATCH |
| legacy_v2_deferred_records.source_archive_hash | char(64) | NO | NULL | No | No | LegacyV2DeferredRecord.sourceArchiveHash | MATCH |
| legacy_v2_deferred_records.review_reason | varchar(100) | NO | NULL | No | No | LegacyV2DeferredRecord.reviewReason | MATCH |
| legacy_v2_deferred_records.review_field | varchar(100) | YES | NULL | No | No | LegacyV2DeferredRecord.reviewField | MATCH |
| legacy_v2_deferred_records.source_bson | longblob | NO | NULL | No | No | LegacyV2DeferredRecord.sourceDocument | MATCH |
| legacy_v2_deferred_records.archived_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | LegacyV2DeferredRecord.archivedAt | MATCH |
| notification_deliveries.id | bigint | NO | NULL | Yes | PRIMARY | NotificationDelivery.id | MATCH |
| notification_deliveries.notification_id | bigint | NO | NULL | No | notification_deliveries_notification_id_channel_key | NotificationDelivery.notificationId | MATCH |
| notification_deliveries.channel | enum('IN_APP','EMAIL') | NO | NULL | No | notification_deliveries_notification_id_channel_key | NotificationDelivery.channel | MATCH |
| notification_deliveries.status | enum('PENDING','PROCESSING','DELIVERED','RETRYING','DEAD_LETTER') | NO | PENDING | No | No | NotificationDelivery.status | MATCH |
| notification_deliveries.attempts_count | int | NO | 0 | No | No | NotificationDelivery.attemptsCount | MATCH |
| notification_deliveries.next_retry_at | datetime(3) | YES | NULL | No | No | NotificationDelivery.nextRetryAt | MATCH |
| notification_deliveries.last_attempt_at | datetime(3) | YES | NULL | No | No | NotificationDelivery.lastAttemptAt | MATCH |
| notification_deliveries.failed_reason | text | YES | NULL | No | No | NotificationDelivery.failedReason | MATCH |
| notification_deliveries.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | NotificationDelivery.createdAt | MATCH |
| notification_deliveries.updated_at | datetime(3) | NO | NULL | No | No | NotificationDelivery.updatedAt | MATCH |
| notification_delivery_attempts.id | bigint | NO | NULL | Yes | PRIMARY | NotificationDeliveryAttempt.id | MATCH |
| notification_delivery_attempts.attempt_number | int | NO | NULL | No | notification_delivery_attempts_delivery_id_attempt_number_key | NotificationDeliveryAttempt.attemptNumber | MATCH |
| notification_delivery_attempts.status | enum('SUCCESS','FAILED') | NO | NULL | No | No | NotificationDeliveryAttempt.status | MATCH |
| notification_delivery_attempts.provider | varchar(50) | NO | MICROSOFT_GRAPH | No | No | NotificationDeliveryAttempt.provider | MATCH |
| notification_delivery_attempts.provider_response | text | YES | NULL | No | No | NotificationDeliveryAttempt.providerResponse | MATCH |
| notification_delivery_attempts.error_message | text | YES | NULL | No | No | NotificationDeliveryAttempt.errorMessage | MATCH |
| notification_delivery_attempts.attempted_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | NotificationDeliveryAttempt.attemptedAt | MATCH |
| notification_delivery_attempts.delivery_id | bigint | NO | NULL | No | notification_delivery_attempts_delivery_id_attempt_number_key | NotificationDeliveryAttempt.deliveryId | MATCH |
| notifications.id | bigint | NO | NULL | Yes | PRIMARY | Notification.id | MATCH |
| notifications.recipient_user_id | bigint | NO | NULL | No | No | Notification.recipientUserId | MATCH |
| notifications.title | varchar(255) | NO | NULL | No | No | Notification.title | MATCH |
| notifications.message | text | NO | NULL | No | No | Notification.message | MATCH |
| notifications.type | enum('SYSTEM','ASSIGNMENT','SUBMISSION','INTERVIEW','OFFER','ALERT') | NO | SYSTEM | No | No | Notification.type | MATCH |
| notifications.severity | enum('INFO','SUCCESS','WARNING','CRITICAL') | NO | INFO | No | No | Notification.severity | MATCH |
| notifications.entity_type | varchar(100) | YES | NULL | No | No | Notification.entityType | MATCH |
| notifications.entity_id | bigint | YES | NULL | No | No | Notification.entityId | MATCH |
| notifications.action_url | varchar(500) | YES | NULL | No | No | Notification.actionUrl | MATCH |
| notifications.is_read | tinyint(1) | NO | 0 | No | No | Notification.isRead | MATCH |
| notifications.read_at | datetime(3) | YES | NULL | No | No | Notification.readAt | MATCH |
| notifications.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Notification.createdAt | MATCH |
| notifications.updated_at | datetime(3) | NO | NULL | No | No | Notification.updatedAt | MATCH |
| offer_documents.id | bigint | NO | NULL | Yes | PRIMARY | OfferDocument.id | MATCH |
| offer_documents.offer_id | bigint | NO | NULL | No | No | OfferDocument.offerId | MATCH |
| offer_documents.file_name | varchar(255) | NO | NULL | No | No | OfferDocument.fileName | MATCH |
| offer_documents.storage_key | varchar(500) | NO | NULL | No | offer_documents_storage_key_key | OfferDocument.storageKey | MATCH |
| offer_documents.mime_type | varchar(100) | NO | NULL | No | No | OfferDocument.mimeType | MATCH |
| offer_documents.file_size_bytes | bigint | NO | NULL | No | No | OfferDocument.fileSizeBytes | MATCH |
| offer_documents.file_hash | varchar(128) | YES | NULL | No | No | OfferDocument.fileHash | MATCH |
| offer_documents.uploaded_by_id | bigint | NO | NULL | No | No | OfferDocument.uploadedById | MATCH |
| offer_documents.uploaded_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | OfferDocument.uploadedAt | MATCH |
| offer_status_history.id | bigint | NO | NULL | Yes | PRIMARY | OfferOutcomeHistory.id | MATCH |
| offer_status_history.offer_id | bigint | NO | NULL | No | No | OfferOutcomeHistory.offerId | MATCH |
| offer_status_history.from_status | enum('DRAFT','RELEASED','ACCEPTED','DECLINED','JOINED','REPLACED') | YES | NULL | No | No | OfferOutcomeHistory.fromStatus | MATCH |
| offer_status_history.to_status | enum('DRAFT','RELEASED','ACCEPTED','DECLINED','JOINED','REPLACED') | NO | NULL | No | No | OfferOutcomeHistory.toStatus | MATCH |
| offer_status_history.event_date | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | OfferOutcomeHistory.eventDate | MATCH |
| offer_status_history.reason | text | YES | NULL | No | No | OfferOutcomeHistory.reason | MATCH |
| offer_status_history.recorded_by_id | bigint | NO | NULL | No | No | OfferOutcomeHistory.recordedById | MATCH |
| offer_status_history.metadata | json | YES | NULL | No | No | OfferOutcomeHistory.metadata | MATCH |
| offers.id | bigint | NO | NULL | Yes | PRIMARY | Offer.id | MATCH |
| offers.submission_id | bigint | NO | NULL | No | offers_submission_id_version_key, uq_submission_current_offer | Offer.submissionId | MATCH |
| offers.offer_code | varchar(50) | YES | NULL | No | offers_offer_code_key | Offer.offerCode | MATCH |
| offers.is_current | tinyint(1) | NO | 1 | No | No | Offer.isCurrent | MATCH |
| offers.version | int | NO | 1 | No | offers_submission_id_version_key | Offer.version | MATCH |
| offers.replaced_offer_id | bigint | YES | NULL | No | No | Offer.replacedOfferId | MATCH |
| offers.base_salary | decimal(12,2) | NO | NULL | No | No | Offer.baseSalary | MATCH |
| offers.variable_bonus | decimal(12,2) | YES | NULL | No | No | Offer.variableBonus | MATCH |
| offers.total_ctc | decimal(12,2) | NO | NULL | No | No | Offer.totalCtc | MATCH |
| offers.currency | varchar(10) | NO | INR | No | No | Offer.currency | MATCH |
| offers.offered_designation | varchar(200) | NO | NULL | No | No | Offer.offeredDesignation | MATCH |
| offers.offered_location | varchar(200) | YES | NULL | No | No | Offer.offeredLocation | MATCH |
| offers.offer_date | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Offer.offerDate | MATCH |
| offers.validity_date | datetime(3) | NO | NULL | No | No | Offer.validityDate | MATCH |
| offers.joining_date | datetime(3) | NO | NULL | No | No | Offer.joiningDate | MATCH |
| offers.actual_joining_date | datetime(3) | YES | NULL | No | No | Offer.actualJoiningDate | MATCH |
| offers.offer_letter_storage_key | varchar(500) | YES | NULL | No | No | Offer.offerLetterStorageKey | MATCH |
| offers.status | enum('DRAFT','RELEASED','ACCEPTED','DECLINED','JOINED','REPLACED') | NO | DRAFT | No | No | Offer.status | MATCH |
| offers.decline_reason | text | YES | NULL | No | No | Offer.declineReason | MATCH |
| offers.declined_at | datetime(3) | YES | NULL | No | No | Offer.declinedAt | MATCH |
| offers.accepted_at | datetime(3) | YES | NULL | No | No | Offer.acceptedAt | MATCH |
| offers.notes | text | YES | NULL | No | No | Offer.notes | MATCH |
| offers.created_by_id | bigint | NO | NULL | No | No | Offer.createdById | MATCH |
| offers.updated_by_id | bigint | YES | NULL | No | No | Offer.updatedById | MATCH |
| offers.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Offer.createdAt | MATCH |
| offers.updated_at | datetime(3) | NO | NULL | No | No | Offer.updatedAt | MATCH |
| offers.deleted_at | datetime(3) | YES | NULL | No | No | Offer.deletedAt | MATCH |
| performance_target_history.id | bigint | NO | NULL | Yes | PRIMARY | PerformanceTargetHistory.id | MATCH |
| performance_target_history.target_id | bigint | NO | NULL | No | No | PerformanceTargetHistory.targetId | MATCH |
| performance_target_history.modified_by_id | bigint | NO | NULL | No | No | PerformanceTargetHistory.modifiedById | MATCH |
| performance_target_history.change_reason | text | YES | NULL | No | No | PerformanceTargetHistory.changeReason | MATCH |
| performance_target_history.previous_values | json | NO | NULL | No | No | PerformanceTargetHistory.previousValues | MATCH |
| performance_target_history.new_values | json | NO | NULL | No | No | PerformanceTargetHistory.newValues | MATCH |
| performance_target_history.changed_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | PerformanceTargetHistory.changedAt | MATCH |
| performance_targets.id | bigint | NO | NULL | Yes | PRIMARY | PerformanceTarget.id | MATCH |
| performance_targets.user_id | bigint | YES | NULL | No | No | PerformanceTarget.userId | MATCH |
| performance_targets.role_code | varchar(50) | YES | NULL | No | No | PerformanceTarget.roleCode | MATCH |
| performance_targets.period_type | enum('MONTHLY','QUARTERLY','YEARLY') | NO | MONTHLY | No | No | PerformanceTarget.periodType | MATCH |
| performance_targets.start_date | datetime(3) | NO | NULL | No | No | PerformanceTarget.startDate | MATCH |
| performance_targets.end_date | datetime(3) | NO | NULL | No | No | PerformanceTarget.endDate | MATCH |
| performance_targets.target_requirements_worked | int | NO | 0 | No | No | PerformanceTarget.targetRequirementsWorked | MATCH |
| performance_targets.target_candidates_sourced | int | NO | 0 | No | No | PerformanceTarget.targetCandidatesSourced | MATCH |
| performance_targets.target_submissions | int | NO | 0 | No | No | PerformanceTarget.targetSubmissions | MATCH |
| performance_targets.target_interviews | int | NO | 0 | No | No | PerformanceTarget.targetInterviews | MATCH |
| performance_targets.target_joinings | int | NO | 0 | No | No | PerformanceTarget.targetJoinings | MATCH |
| performance_targets.target_revenue | decimal(12,2) | YES | NULL | No | No | PerformanceTarget.targetRevenue | MATCH |
| performance_targets.assigned_by_id | bigint | NO | NULL | No | No | PerformanceTarget.assignedById | MATCH |
| performance_targets.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | PerformanceTarget.createdAt | MATCH |
| performance_targets.updated_at | datetime(3) | NO | NULL | No | No | PerformanceTarget.updatedAt | MATCH |
| performance_targets.scope | enum('RECRUITER','TEAM','CLIENT') | NO | NULL | No | No | PerformanceTarget.scope | MATCH |
| performance_targets.team_id | bigint | YES | NULL | No | No | PerformanceTarget.teamId | MATCH |
| performance_targets.client_id | bigint | YES | NULL | No | No | PerformanceTarget.clientId | MATCH |
| permissions.id | bigint | NO | NULL | Yes | PRIMARY | Permission.id | MATCH |
| permissions.name | varchar(100) | NO | NULL | No | permissions_name_key | Permission.name | MATCH |
| permissions.code | varchar(100) | NO | NULL | No | permissions_code_key | Permission.code | MATCH |
| permissions.module | varchar(50) | NO | NULL | No | No | Permission.module | MATCH |
| permissions.description | varchar(255) | YES | NULL | No | No | Permission.description | MATCH |
| permissions.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Permission.createdAt | MATCH |
| permissions.updated_at | datetime(3) | NO | NULL | No | No | Permission.updatedAt | MATCH |
| report_generation_jobs.id | bigint | NO | NULL | Yes | PRIMARY | ReportGenerationJob.id | MATCH |
| report_generation_jobs.report_type | enum('RECRUITER_PERFORMANCE','TEAM_PERFORMANCE','REQUIREMENT_PIPELINE','CLIENT_SUMMARY','EXECUTIVE_SUMMARY','CUSTOM') | NO | NULL | No | No | ReportGenerationJob.reportType | MATCH |
| report_generation_jobs.parameters | json | NO | NULL | No | No | ReportGenerationJob.parameters | MATCH |
| report_generation_jobs.status | enum('PENDING','GENERATING','COMPLETED','FAILED') | NO | PENDING | No | No | ReportGenerationJob.status | MATCH |
| report_generation_jobs.file_storage_key | varchar(500) | YES | NULL | No | No | ReportGenerationJob.fileStorageKey | MATCH |
| report_generation_jobs.file_format | enum('PDF','XLSX','CSV') | NO | PDF | No | No | ReportGenerationJob.fileFormat | MATCH |
| report_generation_jobs.file_size_bytes | bigint | YES | NULL | No | No | ReportGenerationJob.fileSizeBytes | MATCH |
| report_generation_jobs.error_message | text | YES | NULL | No | No | ReportGenerationJob.errorMessage | MATCH |
| report_generation_jobs.requested_by_id | bigint | NO | NULL | No | No | ReportGenerationJob.requestedById | MATCH |
| report_generation_jobs.started_at | datetime(3) | YES | NULL | No | No | ReportGenerationJob.startedAt | MATCH |
| report_generation_jobs.completed_at | datetime(3) | YES | NULL | No | No | ReportGenerationJob.completedAt | MATCH |
| report_generation_jobs.expires_at | datetime(3) | YES | NULL | No | No | ReportGenerationJob.expiresAt | MATCH |
| report_generation_jobs.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | ReportGenerationJob.createdAt | MATCH |
| requirement_ai_extractions.id | bigint | NO | NULL | Yes | PRIMARY | RequirementAiExtraction.id | MATCH |
| requirement_ai_extractions.requirement_id | bigint | NO | NULL | No | No | RequirementAiExtraction.requirementId | MATCH |
| requirement_ai_extractions.raw_extraction | json | YES | NULL | No | No | RequirementAiExtraction.rawExtraction | MATCH |
| requirement_ai_extractions.extracted_skills | json | YES | NULL | No | No | RequirementAiExtraction.extractedSkills | MATCH |
| requirement_ai_extractions.extracted_experience | json | YES | NULL | No | No | RequirementAiExtraction.extractedExperience | MATCH |
| requirement_ai_extractions.extracted_salary | json | YES | NULL | No | No | RequirementAiExtraction.extractedSalary | MATCH |
| requirement_ai_extractions.extracted_details | json | YES | NULL | No | No | RequirementAiExtraction.extractedDetails | MATCH |
| requirement_ai_extractions.is_auto_applied | tinyint(1) | NO | 0 | No | No | RequirementAiExtraction.isAutoApplied | MATCH |
| requirement_ai_extractions.applied_at | datetime(3) | YES | NULL | No | No | RequirementAiExtraction.appliedAt | MATCH |
| requirement_ai_extractions.applied_by_id | bigint | YES | NULL | No | No | RequirementAiExtraction.appliedById | MATCH |
| requirement_ai_extractions.ai_execution_id | bigint | YES | NULL | No | No | RequirementAiExtraction.aiExecutionId | MATCH |
| requirement_ai_extractions.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | RequirementAiExtraction.createdAt | MATCH |
| requirement_ai_extractions.updated_at | datetime(3) | NO | NULL | No | No | RequirementAiExtraction.updatedAt | MATCH |
| requirement_ai_extractions.source_id | bigint | YES | NULL | No | No | RequirementAiExtraction.sourceId | MATCH |
| requirement_ai_extractions.document_id | bigint | YES | NULL | No | No | RequirementAiExtraction.documentId | MATCH |
| requirement_ai_extractions.error_message | text | YES | NULL | No | No | RequirementAiExtraction.errorMessage | MATCH |
| requirement_ai_extractions.applied_values | json | YES | NULL | No | No | RequirementAiExtraction.appliedValues | MATCH |
| requirement_assignments.id | bigint | NO | NULL | Yes | PRIMARY | RequirementAssignment.id | MATCH |
| requirement_assignments.requirement_id | bigint | NO | NULL | No | uq_requirement_active_assignment | RequirementAssignment.requirementId | MATCH |
| requirement_assignments.user_id | bigint | NO | NULL | No | uq_requirement_active_assignment | RequirementAssignment.userId | MATCH |
| requirement_assignments.assigned_by_id | bigint | NO | NULL | No | No | RequirementAssignment.assignedById | MATCH |
| requirement_assignments.assignment_type | enum('SELF','MANUAL') | NO | MANUAL | No | No | RequirementAssignment.assignmentType | MATCH |
| requirement_assignments.status | enum('ACTIVE','UNASSIGNED','COMPLETED') | NO | ACTIVE | No | No | RequirementAssignment.status | MATCH |
| requirement_assignments.assigned_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | RequirementAssignment.assignedAt | MATCH |
| requirement_assignments.unassigned_at | datetime(3) | YES | NULL | No | No | RequirementAssignment.unassignedAt | MATCH |
| requirement_assignments.unassigned_by_id | bigint | YES | NULL | No | No | RequirementAssignment.unassignedById | MATCH |
| requirement_assignments.notes | text | YES | NULL | No | No | RequirementAssignment.notes | MATCH |
| requirement_documents.id | bigint | NO | NULL | Yes | PRIMARY | RequirementDocument.id | MATCH |
| requirement_documents.requirement_id | bigint | NO | NULL | No | No | RequirementDocument.requirementId | MATCH |
| requirement_documents.file_name | varchar(255) | NO | NULL | No | No | RequirementDocument.fileName | MATCH |
| requirement_documents.storage_key | varchar(500) | NO | NULL | No | requirement_documents_storage_key_key | RequirementDocument.storageKey | MATCH |
| requirement_documents.mime_type | varchar(100) | NO | NULL | No | No | RequirementDocument.mimeType | MATCH |
| requirement_documents.file_size_bytes | bigint | NO | NULL | No | No | RequirementDocument.fileSizeBytes | MATCH |
| requirement_documents.file_hash | varchar(128) | YES | NULL | No | No | RequirementDocument.fileHash | MATCH |
| requirement_documents.uploaded_by_id | bigint | NO | NULL | No | No | RequirementDocument.uploadedById | MATCH |
| requirement_documents.uploaded_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | RequirementDocument.uploadedAt | MATCH |
| requirement_skills.requirement_id | bigint | NO | NULL | Yes | PRIMARY | RequirementSkill.requirementId | MATCH |
| requirement_skills.skill_id | bigint | NO | NULL | Yes | PRIMARY | RequirementSkill.skillId | MATCH |
| requirement_skills.classification | enum('MANDATORY','PREFERRED') | NO | NULL | No | No | RequirementSkill.classification | MATCH |
| requirement_sources.id | bigint | NO | NULL | Yes | PRIMARY | RequirementSource.id | MATCH |
| requirement_sources.requirement_id | bigint | NO | NULL | No | No | RequirementSource.requirementId | MATCH |
| requirement_sources.source_type | varchar(100) | NO | NULL | No | No | RequirementSource.sourceType | MATCH |
| requirement_sources.source_reference | varchar(500) | YES | NULL | No | No | RequirementSource.sourceReference | MATCH |
| requirement_sources.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | RequirementSource.createdAt | MATCH |
| requirement_status_history.id | bigint | NO | NULL | Yes | PRIMARY | RequirementStatusHistory.id | MATCH |
| requirement_status_history.requirement_id | bigint | NO | NULL | No | No | RequirementStatusHistory.requirementId | MATCH |
| requirement_status_history.from_status | enum('NEW','ASSIGNED','IN_PROGRESS','ON_HOLD','CLOSED','CANCELLED') | YES | NULL | No | No | RequirementStatusHistory.fromStatus | MATCH |
| requirement_status_history.to_status | enum('NEW','ASSIGNED','IN_PROGRESS','ON_HOLD','CLOSED','CANCELLED') | NO | NULL | No | No | RequirementStatusHistory.toStatus | MATCH |
| requirement_status_history.changed_by_id | bigint | NO | NULL | No | No | RequirementStatusHistory.changedById | MATCH |
| requirement_status_history.reason | text | YES | NULL | No | No | RequirementStatusHistory.reason | MATCH |
| requirement_status_history.changed_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | RequirementStatusHistory.changedAt | MATCH |
| requirements.id | bigint | NO | NULL | Yes | PRIMARY | Requirement.id | MATCH |
| requirements.requirement_code | varchar(30) | NO | NULL | No | requirements_requirement_code_key | Requirement.requirementCode | MATCH |
| requirements.client_id | bigint | NO | NULL | No | No | Requirement.clientId | MATCH |
| requirements.client_contact_id | bigint | YES | NULL | No | No | Requirement.clientContactId | MATCH |
| requirements.title | varchar(255) | NO | NULL | No | No | Requirement.title | MATCH |
| requirements.department | varchar(150) | YES | NULL | No | No | Requirement.department | MATCH |
| requirements.job_description_raw | longtext | YES | NULL | No | No | Requirement.jobDescriptionRaw | MATCH |
| requirements.job_description_storage_key | varchar(500) | YES | NULL | No | No | Requirement.jobDescriptionStorageKey | MATCH |
| requirements.number_of_positions | int | NO | 1 | No | No | Requirement.numberOfPositions | MATCH |
| requirements.min_experience_years | decimal(4,2) | YES | NULL | No | No | Requirement.minExperienceYears | MATCH |
| requirements.max_experience_years | decimal(4,2) | YES | NULL | No | No | Requirement.maxExperienceYears | MATCH |
| requirements.min_salary | decimal(12,2) | YES | NULL | No | No | Requirement.minSalary | MATCH |
| requirements.max_salary | decimal(12,2) | YES | NULL | No | No | Requirement.maxSalary | MATCH |
| requirements.currency | varchar(10) | NO | INR | No | No | Requirement.currency | MATCH |
| requirements.qualification | varchar(255) | YES | NULL | No | No | Requirement.qualification | MATCH |
| requirements.work_mode | enum('ONSITE','REMOTE','HYBRID') | NO | HYBRID | No | No | Requirement.workMode | MATCH |
| requirements.location | varchar(200) | YES | NULL | No | No | Requirement.location | MATCH |
| requirements.priority | enum('LOW','MEDIUM','HIGH','URGENT') | NO | MEDIUM | No | No | Requirement.priority | MATCH |
| requirements.status | enum('NEW','ASSIGNED','IN_PROGRESS','ON_HOLD','CLOSED','CANCELLED') | NO | NEW | No | No | Requirement.status | MATCH |
| requirements.target_closure_date | datetime(3) | YES | NULL | No | No | Requirement.targetClosureDate | MATCH |
| requirements.closed_at | datetime(3) | YES | NULL | No | No | Requirement.closedAt | MATCH |
| requirements.created_by_id | bigint | NO | NULL | No | No | Requirement.createdById | MATCH |
| requirements.lead_id | bigint | YES | NULL | No | No | Requirement.leadId | MATCH |
| requirements.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Requirement.createdAt | MATCH |
| requirements.updated_at | datetime(3) | NO | NULL | No | No | Requirement.updatedAt | MATCH |
| requirements.deleted_at | datetime(3) | YES | NULL | No | No | Requirement.deletedAt | MATCH |
| requirements.filled_position_count | int | NO | 0 | No | No | Requirement.filledPositionCount | MATCH |
| role_permissions.role_id | bigint | NO | NULL | Yes | PRIMARY | RolePermission.roleId | MATCH |
| role_permissions.permission_id | bigint | NO | NULL | Yes | PRIMARY | RolePermission.permissionId | MATCH |
| role_permissions.assigned_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | RolePermission.assignedAt | MATCH |
| roles.id | bigint | NO | NULL | Yes | PRIMARY | Role.id | MATCH |
| roles.name | varchar(50) | NO | NULL | No | roles_name_key | Role.name | MATCH |
| roles.code | varchar(50) | NO | NULL | No | roles_code_key | Role.code | MATCH |
| roles.description | varchar(255) | YES | NULL | No | No | Role.description | MATCH |
| roles.is_system | tinyint(1) | NO | 0 | No | No | Role.isSystem | MATCH |
| roles.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Role.createdAt | MATCH |
| roles.updated_at | datetime(3) | NO | NULL | No | No | Role.updatedAt | MATCH |
| skills.id | bigint | NO | NULL | Yes | PRIMARY | Skill.id | MATCH |
| skills.name | varchar(150) | NO | NULL | No | skills_name_key | Skill.name | MATCH |
| submission_ai_matches.id | bigint | NO | NULL | Yes | PRIMARY | SubmissionAiMatch.id | MATCH |
| submission_ai_matches.submission_id | bigint | YES | NULL | No | No | SubmissionAiMatch.submissionId | MATCH |
| submission_ai_matches.requirement_id | bigint | NO | NULL | No | No | SubmissionAiMatch.requirementId | MATCH |
| submission_ai_matches.candidate_id | bigint | NO | NULL | No | No | SubmissionAiMatch.candidateId | MATCH |
| submission_ai_matches.resume_id | bigint | NO | NULL | No | No | SubmissionAiMatch.resumeId | MATCH |
| submission_ai_matches.overall_score | decimal(5,2) | NO | NULL | No | No | SubmissionAiMatch.overallScore | MATCH |
| submission_ai_matches.skills_score | decimal(5,2) | YES | NULL | No | No | SubmissionAiMatch.skillsScore | MATCH |
| submission_ai_matches.experience_score | decimal(5,2) | YES | NULL | No | No | SubmissionAiMatch.experienceScore | MATCH |
| submission_ai_matches.domain_score | decimal(5,2) | YES | NULL | No | No | SubmissionAiMatch.domainScore | MATCH |
| submission_ai_matches.matching_details | json | NO | NULL | No | No | SubmissionAiMatch.matchingDetails | MATCH |
| submission_ai_matches.ai_execution_id | bigint | YES | NULL | No | No | SubmissionAiMatch.aiExecutionId | MATCH |
| submission_ai_matches.evaluated_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | SubmissionAiMatch.evaluatedAt | MATCH |
| submission_profile_snapshots.id | bigint | NO | NULL | Yes | PRIMARY | SubmissionProfileSnapshot.id | MATCH |
| submission_profile_snapshots.submission_id | bigint | NO | NULL | No | submission_profile_snapshots_submission_id_snapshot_version_key | SubmissionProfileSnapshot.submissionId | MATCH |
| submission_profile_snapshots.snapshot_version | int | NO | 1 | No | submission_profile_snapshots_submission_id_snapshot_version_key | SubmissionProfileSnapshot.snapshotVersion | MATCH |
| submission_profile_snapshots.resume_version | int | NO | NULL | No | No | SubmissionProfileSnapshot.resumeVersion | MATCH |
| submission_profile_snapshots.candidate_snapshot_data | json | NO | NULL | No | No | SubmissionProfileSnapshot.candidateSnapshotData | MATCH |
| submission_profile_snapshots.sent_to_client_id | bigint | NO | NULL | No | No | SubmissionProfileSnapshot.sentToClientId | MATCH |
| submission_profile_snapshots.sent_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | SubmissionProfileSnapshot.sentAt | MATCH |
| submission_profile_snapshots.sent_by_id | bigint | NO | NULL | No | No | SubmissionProfileSnapshot.sentById | MATCH |
| submission_profile_snapshots.resume_id | bigint | NO | NULL | No | No | SubmissionProfileSnapshot.resumeId | MATCH |
| submission_status_history.id | bigint | NO | NULL | Yes | PRIMARY | SubmissionStatusHistory.id | MATCH |
| submission_status_history.submission_id | bigint | NO | NULL | No | No | SubmissionStatusHistory.submissionId | MATCH |
| submission_status_history.from_status | enum('DRAFT','SUBMITTED_TO_LEAD','LEAD_REJECTED','APPROVED','SUBMITTED_TO_CLIENT','CLIENT_REJECTED','INTERVIEW_L1','INTERVIEW_L2','INTERVIEW_FINAL','SELECTED','CLOSED_NOT_PLACED','JOINED') | YES | NULL | No | No | SubmissionStatusHistory.fromStatus | MATCH |
| submission_status_history.to_status | enum('DRAFT','SUBMITTED_TO_LEAD','LEAD_REJECTED','APPROVED','SUBMITTED_TO_CLIENT','CLIENT_REJECTED','INTERVIEW_L1','INTERVIEW_L2','INTERVIEW_FINAL','SELECTED','CLOSED_NOT_PLACED','JOINED') | NO | NULL | No | No | SubmissionStatusHistory.toStatus | MATCH |
| submission_status_history.changed_by_id | bigint | NO | NULL | No | No | SubmissionStatusHistory.changedById | MATCH |
| submission_status_history.notes | text | YES | NULL | No | No | SubmissionStatusHistory.notes | MATCH |
| submission_status_history.changed_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | SubmissionStatusHistory.changedAt | MATCH |
| submissions.id | bigint | NO | NULL | Yes | PRIMARY | Submission.id | MATCH |
| submissions.requirement_id | bigint | NO | NULL | No | submissions_requirement_id_candidate_id_key | Submission.requirementId | MATCH |
| submissions.candidate_id | bigint | NO | NULL | No | submissions_requirement_id_candidate_id_key | Submission.candidateId | MATCH |
| submissions.recruiter_id | bigint | NO | NULL | No | No | Submission.recruiterId | MATCH |
| submissions.resume_id | bigint | NO | NULL | No | No | Submission.resumeId | MATCH |
| submissions.status | enum('DRAFT','SUBMITTED_TO_LEAD','LEAD_REJECTED','APPROVED','SUBMITTED_TO_CLIENT','CLIENT_REJECTED','INTERVIEW_L1','INTERVIEW_L2','INTERVIEW_FINAL','SELECTED','CLOSED_NOT_PLACED','JOINED') | NO | DRAFT | No | No | Submission.status | MATCH |
| submissions.proposed_bill_rate | decimal(12,2) | YES | NULL | No | No | Submission.proposedBillRate | MATCH |
| submissions.proposed_pay_rate | decimal(12,2) | YES | NULL | No | No | Submission.proposedPayRate | MATCH |
| submissions.currency | varchar(10) | NO | INR | No | No | Submission.currency | MATCH |
| submissions.current_round | int | NO | 0 | No | No | Submission.currentRound | MATCH |
| submissions.lead_review_notes | text | YES | NULL | No | No | Submission.leadReviewNotes | MATCH |
| submissions.lead_reviewed_by_id | bigint | YES | NULL | No | No | Submission.leadReviewedById | MATCH |
| submissions.lead_reviewed_at | datetime(3) | YES | NULL | No | No | Submission.leadReviewedAt | MATCH |
| submissions.client_rejection_reason | text | YES | NULL | No | No | Submission.clientRejectionReason | MATCH |
| submissions.client_rejected_at | datetime(3) | YES | NULL | No | No | Submission.clientRejectedAt | MATCH |
| submissions.client_feedback | text | YES | NULL | No | No | Submission.clientFeedback | MATCH |
| submissions.submitted_to_client_at | datetime(3) | YES | NULL | No | No | Submission.submittedToClientAt | MATCH |
| submissions.submitted_to_client_by_id | bigint | YES | NULL | No | No | Submission.submittedToClientById | MATCH |
| submissions.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Submission.createdAt | MATCH |
| submissions.updated_at | datetime(3) | NO | NULL | No | No | Submission.updatedAt | MATCH |
| submissions.deleted_at | datetime(3) | YES | NULL | No | No | Submission.deletedAt | MATCH |
| submissions.assignment_id | bigint | YES | NULL | No | No | Submission.assignmentId | MATCH |
| submissions.resubmission_count | int | NO | 0 | No | No | Submission.resubmissionCount | MATCH |
| submissions.last_resubmitted_at | datetime(3) | YES | NULL | No | No | Submission.lastResubmittedAt | MATCH |
| submissions.vendor_candidate_source_id | bigint | YES | NULL | No | No | Submission.vendorCandidateSourceId | MATCH |
| system_config_categories.id | bigint | NO | NULL | Yes | PRIMARY | SystemConfigCategory.id | MATCH |
| system_config_categories.category_key | varchar(100) | NO | NULL | No | system_config_categories_category_key_key | SystemConfigCategory.categoryKey | MATCH |
| system_config_categories.category_name | varchar(150) | NO | NULL | No | No | SystemConfigCategory.categoryName | MATCH |
| system_config_categories.description | text | YES | NULL | No | No | SystemConfigCategory.description | MATCH |
| system_config_categories.display_order | int | NO | 0 | No | No | SystemConfigCategory.displayOrder | MATCH |
| system_config_categories.is_active | tinyint(1) | NO | 1 | No | No | SystemConfigCategory.isActive | MATCH |
| system_config_categories.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | SystemConfigCategory.createdAt | MATCH |
| system_config_categories.updated_at | datetime(3) | NO | NULL | No | No | SystemConfigCategory.updatedAt | MATCH |
| system_configurations.id | bigint | NO | NULL | Yes | PRIMARY | SystemConfiguration.id | MATCH |
| system_configurations.category_id | bigint | NO | NULL | No | No | SystemConfiguration.categoryId | MATCH |
| system_configurations.config_key | varchar(150) | NO | NULL | No | system_configurations_config_key_key | SystemConfiguration.configKey | MATCH |
| system_configurations.config_name | varchar(200) | NO | NULL | No | No | SystemConfiguration.configName | MATCH |
| system_configurations.description | text | YES | NULL | No | No | SystemConfiguration.description | MATCH |
| system_configurations.config_value | json | NO | NULL | No | No | SystemConfiguration.configValue | MATCH |
| system_configurations.default_value | json | YES | NULL | No | No | SystemConfiguration.defaultValue | MATCH |
| system_configurations.data_type | varchar(30) | NO | NULL | No | No | SystemConfiguration.dataType | MATCH |
| system_configurations.validation_rules | json | YES | NULL | No | No | SystemConfiguration.validationRules | MATCH |
| system_configurations.application_mode | varchar(30) | NO | NULL | No | No | SystemConfiguration.applicationMode | MATCH |
| system_configurations.is_editable | tinyint(1) | NO | 1 | No | No | SystemConfiguration.isEditable | MATCH |
| system_configurations.is_active | tinyint(1) | NO | 1 | No | No | SystemConfiguration.isActive | MATCH |
| system_configurations.version | int | NO | 1 | No | No | SystemConfiguration.version | MATCH |
| system_configurations.updated_by | bigint | YES | NULL | No | No | SystemConfiguration.updatedById | MATCH |
| system_configurations.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | SystemConfiguration.createdAt | MATCH |
| system_configurations.updated_at | datetime(3) | NO | NULL | No | No | SystemConfiguration.updatedAt | MATCH |
| system_error_logs.id | bigint | NO | NULL | Yes | PRIMARY | SystemErrorLog.id | MATCH |
| system_error_logs.error_code | varchar(100) | YES | NULL | No | No | SystemErrorLog.errorCode | MATCH |
| system_error_logs.error_message | text | NO | NULL | No | No | SystemErrorLog.errorMessage | MATCH |
| system_error_logs.stack_trace | longtext | YES | NULL | No | No | SystemErrorLog.stackTrace | MATCH |
| system_error_logs.source | varchar(150) | NO | NULL | No | No | SystemErrorLog.source | MATCH |
| system_error_logs.request_url | varchar(500) | YES | NULL | No | No | SystemErrorLog.requestUrl | MATCH |
| system_error_logs.request_method | varchar(10) | YES | NULL | No | No | SystemErrorLog.requestMethod | MATCH |
| system_error_logs.request_payload | json | YES | NULL | No | No | SystemErrorLog.requestPayload | MATCH |
| system_error_logs.user_id | bigint | YES | NULL | No | No | SystemErrorLog.userId | MATCH |
| system_error_logs.ip_address | varchar(45) | YES | NULL | No | No | SystemErrorLog.ipAddress | MATCH |
| system_error_logs.is_resolved | tinyint(1) | NO | 0 | No | No | SystemErrorLog.isResolved | MATCH |
| system_error_logs.resolved_at | datetime(3) | YES | NULL | No | No | SystemErrorLog.resolvedAt | MATCH |
| system_error_logs.resolved_by_id | bigint | YES | NULL | No | No | SystemErrorLog.resolvedById | MATCH |
| system_error_logs.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | SystemErrorLog.createdAt | MATCH |
| system_error_logs.correlation_id | varchar(100) | YES | NULL | No | No | SystemErrorLog.correlationId | MATCH |
| system_feature_toggles.id | bigint | NO | NULL | Yes | PRIMARY | SystemFeatureToggle.id | MATCH |
| system_feature_toggles.category_id | bigint | NO | NULL | No | No | SystemFeatureToggle.categoryId | MATCH |
| system_feature_toggles.feature_key | varchar(150) | NO | NULL | No | system_feature_toggles_feature_key_key | SystemFeatureToggle.featureKey | MATCH |
| system_feature_toggles.feature_name | varchar(200) | NO | NULL | No | No | SystemFeatureToggle.featureName | MATCH |
| system_feature_toggles.description | text | YES | NULL | No | No | SystemFeatureToggle.description | MATCH |
| system_feature_toggles.is_enabled | tinyint(1) | NO | 0 | No | No | SystemFeatureToggle.isEnabled | MATCH |
| system_feature_toggles.is_editable | tinyint(1) | NO | 1 | No | No | SystemFeatureToggle.isEditable | MATCH |
| system_feature_toggles.version | int | NO | 1 | No | No | SystemFeatureToggle.version | MATCH |
| system_feature_toggles.updated_by | bigint | YES | NULL | No | No | SystemFeatureToggle.updatedById | MATCH |
| system_feature_toggles.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | SystemFeatureToggle.createdAt | MATCH |
| system_feature_toggles.updated_at | datetime(3) | NO | NULL | No | No | SystemFeatureToggle.updatedAt | MATCH |
| team_members.user_id | bigint | NO | NULL | No | uq_user_active_team | UserTeam.userId | MATCH |
| team_members.team_id | bigint | NO | NULL | No | uq_user_active_team | UserTeam.teamId | MATCH |
| team_members.is_primary | tinyint(1) | NO | 0 | No | No | UserTeam.isPrimary | MATCH |
| team_members.joined_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | UserTeam.joinedAt | MATCH |
| team_members.id | bigint | NO | NULL | Yes | PRIMARY | UserTeam.id | MATCH |
| team_members.ended_at | datetime(3) | YES | NULL | No | No | UserTeam.endedAt | MATCH |
| teams.id | bigint | NO | NULL | Yes | PRIMARY | Team.id | MATCH |
| teams.name | varchar(100) | NO | NULL | No | teams_name_key | Team.name | MATCH |
| teams.code | varchar(50) | YES | NULL | No | teams_code_key | Team.code | MATCH |
| teams.description | text | YES | NULL | No | No | Team.description | MATCH |
| teams.lead_id | bigint | YES | NULL | No | No | Team.leadId | MATCH |
| teams.is_active | tinyint(1) | NO | 1 | No | No | Team.isActive | MATCH |
| teams.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Team.createdAt | MATCH |
| teams.updated_at | datetime(3) | NO | NULL | No | No | Team.updatedAt | MATCH |
| teams.deleted_at | datetime(3) | YES | NULL | No | No | Team.deletedAt | MATCH |
| transaction_logs.id | bigint | NO | NULL | Yes | PRIMARY | TransactionLog.id | MATCH |
| transaction_logs.transaction_type | varchar(100) | NO | NULL | No | No | TransactionLog.transactionType | MATCH |
| transaction_logs.reference_type | varchar(100) | NO | NULL | No | No | TransactionLog.referenceType | MATCH |
| transaction_logs.reference_id | bigint | NO | NULL | No | No | TransactionLog.referenceId | MATCH |
| transaction_logs.actor_user_id | bigint | YES | NULL | No | No | TransactionLog.actorUserId | MATCH |
| transaction_logs.payload | json | NO | NULL | No | No | TransactionLog.payload | MATCH |
| transaction_logs.status | varchar(50) | NO | NULL | No | No | TransactionLog.status | MATCH |
| transaction_logs.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | TransactionLog.createdAt | MATCH |
| transaction_logs.correlation_id | varchar(100) | YES | NULL | No | No | TransactionLog.correlationId | MATCH |
| user_roles.user_id | bigint | NO | NULL | No | uq_user_active_role | UserRole.userId | MATCH |
| user_roles.role_id | bigint | NO | NULL | No | uq_user_active_role | UserRole.roleId | MATCH |
| user_roles.assigned_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | UserRole.assignedAt | MATCH |
| user_roles.assigned_by_id | bigint | YES | NULL | No | No | UserRole.assignedById | MATCH |
| user_roles.id | bigint | NO | NULL | Yes | PRIMARY | UserRole.id | MATCH |
| user_roles.ended_at | datetime(3) | YES | NULL | No | No | UserRole.endedAt | MATCH |
| user_sessions.id | bigint | NO | NULL | Yes | PRIMARY | Session.id | MATCH |
| user_sessions.user_id | bigint | NO | NULL | No | No | Session.userId | MATCH |
| user_sessions.token_hash | varchar(255) | NO | NULL | No | user_sessions_token_hash_key | Session.tokenHash | MATCH |
| user_sessions.ip_address | varchar(45) | YES | NULL | No | No | Session.ipAddress | MATCH |
| user_sessions.user_agent | text | YES | NULL | No | No | Session.userAgent | MATCH |
| user_sessions.is_valid | tinyint(1) | NO | 1 | No | No | Session.isValid | MATCH |
| user_sessions.expires_at | datetime(3) | NO | NULL | No | No | Session.expiresAt | MATCH |
| user_sessions.last_activity_at | datetime(3) | YES | NULL | No | No | Session.lastActivityAt | MATCH |
| user_sessions.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Session.createdAt | MATCH |
| user_sessions.updated_at | datetime(3) | NO | NULL | No | No | Session.updatedAt | MATCH |
| users.id | bigint | NO | NULL | Yes | PRIMARY | User.id | MATCH |
| users.email | varchar(255) | NO | NULL | No | users_email_key | User.email | MATCH |
| users.password_hash | varchar(255) | NO | NULL | No | No | User.passwordHash | MATCH |
| users.first_name | varchar(100) | NO | NULL | No | No | User.firstName | MATCH |
| users.last_name | varchar(100) | NO | NULL | No | No | User.lastName | MATCH |
| users.phone | varchar(50) | YES | NULL | No | No | User.phone | MATCH |
| users.is_active | tinyint(1) | NO | 1 | No | No | User.isActive | MATCH |
| users.is_super_admin | tinyint(1) | NO | 0 | No | No | User.isSuperAdmin | MATCH |
| users.last_login_at | datetime(3) | YES | NULL | No | No | User.lastLoginAt | MATCH |
| users.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | User.createdAt | MATCH |
| users.updated_at | datetime(3) | NO | NULL | No | No | User.updatedAt | MATCH |
| users.deleted_at | datetime(3) | YES | NULL | No | No | User.deletedAt | MATCH |
| vendor_ai_extractions.id | bigint | NO | NULL | Yes | PRIMARY | VendorAiExtraction.id | MATCH |
| vendor_ai_extractions.vendor_response_record_id | bigint | NO | NULL | No | vendor_ai_extractions_vendor_response_record_id_extraction_v_key | VendorAiExtraction.vendorResponseRecordId | MATCH |
| vendor_ai_extractions.extraction_version | int | NO | NULL | No | vendor_ai_extractions_vendor_response_record_id_extraction_v_key | VendorAiExtraction.extractionVersion | MATCH |
| vendor_ai_extractions.extracted_data | json | NO | NULL | No | No | VendorAiExtraction.extractedData | MATCH |
| vendor_ai_extractions.processing_status | enum('PENDING','SUCCESS','FAILED') | NO | PENDING | No | No | VendorAiExtraction.processingStatus | MATCH |
| vendor_ai_extractions.ai_model | varchar(150) | YES | NULL | No | No | VendorAiExtraction.aiModel | MATCH |
| vendor_ai_extractions.prompt_version | varchar(100) | YES | NULL | No | No | VendorAiExtraction.promptVersion | MATCH |
| vendor_ai_extractions.processed_at | datetime(3) | YES | NULL | No | No | VendorAiExtraction.processedAt | MATCH |
| vendor_ai_extractions.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | VendorAiExtraction.createdAt | MATCH |
| vendor_candidate_sources.id | bigint | NO | NULL | Yes | PRIMARY, vendor_candidate_sources_id_candidate_id_key | VendorCandidateSource.id | MATCH |
| vendor_candidate_sources.vendor_response_record_id | bigint | NO | NULL | No | No | VendorCandidateSource.vendorResponseRecordId | MATCH |
| vendor_candidate_sources.candidate_id | bigint | YES | NULL | No | vendor_candidate_sources_id_candidate_id_key | VendorCandidateSource.candidateId | MATCH |
| vendor_candidate_sources.resume_version_id | bigint | YES | NULL | No | No | VendorCandidateSource.resumeVersionId | MATCH |
| vendor_candidate_sources.candidate_name_extracted | varchar(200) | YES | NULL | No | No | VendorCandidateSource.candidateNameExtracted | MATCH |
| vendor_candidate_sources.candidate_email_extracted | varchar(320) | YES | NULL | No | No | VendorCandidateSource.candidateEmailExtracted | MATCH |
| vendor_candidate_sources.candidate_phone_extracted | varchar(30) | YES | NULL | No | No | VendorCandidateSource.candidatePhoneExtracted | MATCH |
| vendor_candidate_sources.review_status | enum('PENDING','APPROVED_NEW','LINKED_EXISTING','REJECTED','CLARIFICATION_REQUIRED') | NO | PENDING | No | No | VendorCandidateSource.reviewStatus | MATCH |
| vendor_candidate_sources.reviewed_by | bigint | YES | NULL | No | No | VendorCandidateSource.reviewedById | MATCH |
| vendor_candidate_sources.reviewed_at | datetime(3) | YES | NULL | No | No | VendorCandidateSource.reviewedAt | MATCH |
| vendor_candidate_sources.rejection_reason | text | YES | NULL | No | No | VendorCandidateSource.rejectionReason | MATCH |
| vendor_candidate_sources.review_notes | text | YES | NULL | No | No | VendorCandidateSource.reviewNotes | MATCH |
| vendor_candidate_sources.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | VendorCandidateSource.createdAt | MATCH |
| vendor_candidate_sources.updated_at | datetime(3) | NO | NULL | No | No | VendorCandidateSource.updatedAt | MATCH |
| vendor_contacts.id | bigint | NO | NULL | Yes | PRIMARY | VendorContact.id | MATCH |
| vendor_contacts.vendor_id | bigint | NO | NULL | No | No | VendorContact.vendorId | MATCH |
| vendor_contacts.contact_name | varchar(200) | NO | NULL | No | No | VendorContact.contactName | MATCH |
| vendor_contacts.email | varchar(320) | NO | NULL | No | No | VendorContact.email | MATCH |
| vendor_contacts.normalized_email | varchar(320) | NO | NULL | No | No | VendorContact.normalizedEmail | MATCH |
| vendor_contacts.email_domain | varchar(255) | NO | NULL | No | No | VendorContact.emailDomain | MATCH |
| vendor_contacts.phone | varchar(30) | YES | NULL | No | No | VendorContact.phone | MATCH |
| vendor_contacts.is_primary | tinyint(1) | NO | 0 | No | No | VendorContact.isPrimary | MATCH |
| vendor_contacts.is_active | tinyint(1) | NO | 1 | No | No | VendorContact.isActive | MATCH |
| vendor_contacts.allow_domain_matching | tinyint(1) | NO | 0 | No | No | VendorContact.allowDomainMatching | MATCH |
| vendor_contacts.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | VendorContact.createdAt | MATCH |
| vendor_contacts.updated_at | datetime(3) | NO | NULL | No | No | VendorContact.updatedAt | MATCH |
| vendor_requirement_shares.id | bigint | NO | NULL | Yes | PRIMARY | VendorRequirementShare.id | MATCH |
| vendor_requirement_shares.vendor_id | bigint | NO | NULL | No | uq_vendor_active_requirement_share | VendorRequirementShare.vendorId | MATCH |
| vendor_requirement_shares.requirement_id | bigint | NO | NULL | No | uq_vendor_active_requirement_share | VendorRequirementShare.requirementId | MATCH |
| vendor_requirement_shares.shared_by | bigint | NO | NULL | No | No | VendorRequirementShare.sharedById | MATCH |
| vendor_requirement_shares.shared_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | VendorRequirementShare.sharedAt | MATCH |
| vendor_requirement_shares.share_status | enum('SHARED','WITHDRAWN','CLOSED') | NO | SHARED | No | No | VendorRequirementShare.shareStatus | MATCH |
| vendor_requirement_shares.withdrawn_by | bigint | YES | NULL | No | No | VendorRequirementShare.withdrawnById | MATCH |
| vendor_requirement_shares.withdrawn_at | datetime(3) | YES | NULL | No | No | VendorRequirementShare.withdrawnAt | MATCH |
| vendor_requirement_shares.notes | text | YES | NULL | No | No | VendorRequirementShare.notes | MATCH |
| vendor_requirement_shares.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | VendorRequirementShare.createdAt | MATCH |
| vendor_requirement_shares.updated_at | datetime(3) | NO | NULL | No | No | VendorRequirementShare.updatedAt | MATCH |
| vendor_response_records.id | bigint | NO | NULL | Yes | PRIMARY | VendorResponseRecord.id | MATCH |
| vendor_response_records.vendor_id | bigint | YES | NULL | No | No | VendorResponseRecord.vendorId | MATCH |
| vendor_response_records.vendor_requirement_share_id | bigint | YES | NULL | No | No | VendorResponseRecord.vendorRequirementShareId | MATCH |
| vendor_response_records.communication_log_id | bigint | NO | NULL | No | vendor_response_records_communication_log_id_key | VendorResponseRecord.communicationLogId | MATCH |
| vendor_response_records.matched_requirement_id | bigint | YES | NULL | No | No | VendorResponseRecord.matchedRequirementId | MATCH |
| vendor_response_records.sender_email | varchar(320) | NO | NULL | No | No | VendorResponseRecord.senderEmail | MATCH |
| vendor_response_records.email_subject | varchar(500) | YES | NULL | No | No | VendorResponseRecord.emailSubject | MATCH |
| vendor_response_records.received_at | datetime(3) | NO | NULL | No | No | VendorResponseRecord.receivedAt | MATCH |
| vendor_response_records.vendor_match_method | enum('EXACT_EMAIL','DOMAIN','MANUAL') | YES | NULL | No | No | VendorResponseRecord.vendorMatchMethod | MATCH |
| vendor_response_records.requirement_match_method | enum('THREAD','REQUIREMENT_CODE','CONTENT','MANUAL') | YES | NULL | No | No | VendorResponseRecord.requirementMatchMethod | MATCH |
| vendor_response_records.processing_status | enum('RECEIVED','PROCESSING','PROCESSED','REVIEW_REQUIRED','FAILED') | NO | RECEIVED | No | No | VendorResponseRecord.processingStatus | MATCH |
| vendor_response_records.failure_reason | text | YES | NULL | No | No | VendorResponseRecord.failureReason | MATCH |
| vendor_response_records.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | VendorResponseRecord.createdAt | MATCH |
| vendor_response_records.updated_at | datetime(3) | NO | NULL | No | No | VendorResponseRecord.updatedAt | MATCH |
| vendor_users.id | bigint | NO | NULL | Yes | PRIMARY | VendorUser.id | MATCH |
| vendor_users.vendor_id | bigint | NO | NULL | No | vendor_users_vendor_id_user_id_key | VendorUser.vendorId | MATCH |
| vendor_users.user_id | bigint | NO | NULL | No | vendor_users_user_id_key, vendor_users_vendor_id_user_id_key | VendorUser.userId | MATCH |
| vendor_users.is_primary_contact | tinyint(1) | NO | 0 | No | No | VendorUser.isPrimaryContact | MATCH |
| vendor_users.is_active | tinyint(1) | NO | 1 | No | No | VendorUser.isActive | MATCH |
| vendor_users.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | VendorUser.createdAt | MATCH |
| vendor_users.updated_at | datetime(3) | NO | NULL | No | No | VendorUser.updatedAt | MATCH |
| vendors.id | bigint | NO | NULL | Yes | PRIMARY | Vendor.id | MATCH |
| vendors.vendor_code | varchar(50) | NO | NULL | No | vendors_vendor_code_key | Vendor.vendorCode | MATCH |
| vendors.vendor_name | varchar(200) | NO | NULL | No | No | Vendor.vendorName | MATCH |
| vendors.account_status | enum('ACTIVE','INACTIVE','SUSPENDED') | NO | ACTIVE | No | No | Vendor.accountStatus | MATCH |
| vendors.notes | text | YES | NULL | No | No | Vendor.notes | MATCH |
| vendors.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | Vendor.createdAt | MATCH |
| vendors.updated_at | datetime(3) | NO | NULL | No | No | Vendor.updatedAt | MATCH |
| vendors.deleted_at | datetime(3) | YES | NULL | No | No | Vendor.deletedAt | MATCH |
| workflow_executions.id | bigint | NO | NULL | Yes | PRIMARY | WorkflowExecution.id | MATCH |
| workflow_executions.workflow_name | varchar(150) | NO | NULL | No | No | WorkflowExecution.workflowName | MATCH |
| workflow_executions.workflow_type | varchar(100) | NO | NULL | No | No | WorkflowExecution.workflowType | MATCH |
| workflow_executions.status | enum('PENDING','RUNNING','COMPLETED','FAILED','TIMED_OUT') | NO | PENDING | No | No | WorkflowExecution.status | MATCH |
| workflow_executions.triggered_by_id | bigint | YES | NULL | No | No | WorkflowExecution.triggeredById | MATCH |
| workflow_executions.input_payload | json | YES | NULL | No | No | WorkflowExecution.inputPayload | MATCH |
| workflow_executions.output_payload | json | YES | NULL | No | No | WorkflowExecution.outputPayload | MATCH |
| workflow_executions.error_message | text | YES | NULL | No | No | WorkflowExecution.errorMessage | MATCH |
| workflow_executions.started_at | datetime(3) | YES | NULL | No | No | WorkflowExecution.startedAt | MATCH |
| workflow_executions.completed_at | datetime(3) | YES | NULL | No | No | WorkflowExecution.completedAt | MATCH |
| workflow_executions.duration_ms | int | YES | NULL | No | No | WorkflowExecution.durationMs | MATCH |
| workflow_executions.created_at | datetime(3) | NO | CURRENT_TIMESTAMP(3) | No | No | WorkflowExecution.createdAt | MATCH |
| workflow_executions.correlation_id | varchar(100) | YES | NULL | No | No | WorkflowExecution.correlationId | MATCH |

## E. Relationship audit

All Prisma scalar-backed relations are checked by ordered FK column lists, referenced table/columns and referential actions. Composite resume/candidate ownership is included. Junctions candidate_skills and requirement_skills both reference the same skills table; role/permission and team/user junctions retain history. Requirement source/document tables, submission uniqueness, separate interview feedback/schedule histories, offer documents and notification delivery/attempt entities are present.

| Table | FK | Column | References | ON DELETE | ON UPDATE |
|---|---|---|---|---|---|
| activity_logs | activity_logs_user_id_fkey | user_id | users.id | RESTRICT | CASCADE |
| audit_logs | audit_logs_actor_user_id_fkey | actor_user_id | users.id | RESTRICT | CASCADE |
| candidate_ai_extractions | candidate_ai_extractions_ai_execution_id_fkey | ai_execution_id | workflow_executions.id | RESTRICT | CASCADE |
| candidate_ai_extractions | candidate_ai_extractions_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | CASCADE |
| candidate_ai_extractions | candidate_ai_extractions_resume_id_fkey | resume_id | candidate_resume_versions.id | RESTRICT | CASCADE |
| candidate_ai_extractions | candidate_ai_extractions_reviewed_by_id_fkey | reviewed_by_id | users.id | RESTRICT | CASCADE |
| candidate_education | candidate_education_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | CASCADE |
| candidate_profiles | candidate_profiles_created_by_id_fkey | created_by_id | users.id | RESTRICT | CASCADE |
| candidate_profiles | candidate_profiles_updated_by_id_fkey | updated_by_id | users.id | RESTRICT | CASCADE |
| candidate_resume_versions | candidate_resume_versions_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | CASCADE |
| candidate_resume_versions | candidate_resume_versions_uploaded_by_id_fkey | uploaded_by_id | users.id | RESTRICT | CASCADE |
| candidate_search_index | candidate_search_index_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | CASCADE |
| candidate_skills | candidate_skills_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | CASCADE |
| candidate_skills | candidate_skills_skill_id_fkey | skill_id | skills.id | RESTRICT | CASCADE |
| candidate_work_experience | candidate_work_experience_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | CASCADE |
| client_contacts | client_contacts_client_id_fkey | client_id | clients.id | RESTRICT | CASCADE |
| client_sender_rules | client_sender_rules_client_id_fkey | client_id | clients.id | RESTRICT | CASCADE |
| clients | clients_created_by_id_fkey | created_by_id | users.id | RESTRICT | CASCADE |
| communication_attachments | communication_attachments_communication_id_fkey | communication_id | communication_logs.id | RESTRICT | CASCADE |
| communication_attachments | communication_attachments_uploaded_by_id_fkey | uploaded_by_id | users.id | RESTRICT | CASCADE |
| communication_attempts | communication_attempts_communication_id_fkey | communication_id | communication_logs.id | RESTRICT | CASCADE |
| communication_logs | communication_logs_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | CASCADE |
| communication_logs | communication_logs_client_id_fkey | client_id | clients.id | RESTRICT | CASCADE |
| communication_logs | communication_logs_offer_id_fkey | offer_id | offers.id | RESTRICT | CASCADE |
| communication_logs | communication_logs_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| communication_logs | communication_logs_submission_id_fkey | submission_id | submissions.id | RESTRICT | CASCADE |
| communication_logs | communication_logs_user_id_fkey | user_id | users.id | RESTRICT | CASCADE |
| communication_recipients | communication_recipients_communication_id_fkey | communication_id | communication_logs.id | RESTRICT | CASCADE |
| document_assets | document_assets_uploaded_by_id_fkey | uploaded_by_id | users.id | RESTRICT | CASCADE |
| interview_feedback | interview_feedback_recorded_by_id_fkey | recorded_by_id | users.id | RESTRICT | CASCADE |
| interview_feedback | interview_feedback_round_id_fkey | round_id | interview_rounds.id | RESTRICT | CASCADE |
| interview_rounds | interview_rounds_cancelled_by_id_fkey | cancelled_by_id | users.id | RESTRICT | CASCADE |
| interview_rounds | interview_rounds_replaced_round_id_fkey | replaced_round_id | interview_rounds.id | RESTRICT | CASCADE |
| interview_rounds | interview_rounds_scheduled_by_id_fkey | scheduled_by_id | users.id | RESTRICT | CASCADE |
| interview_rounds | interview_rounds_submission_id_fkey | submission_id | submissions.id | RESTRICT | CASCADE |
| interview_schedule_history | interview_schedule_history_changed_by_id_fkey | changed_by_id | users.id | RESTRICT | CASCADE |
| interview_schedule_history | interview_schedule_history_round_id_fkey | round_id | interview_rounds.id | RESTRICT | CASCADE |
| notification_deliveries | notification_deliveries_notification_id_fkey | notification_id | notifications.id | RESTRICT | CASCADE |
| notification_delivery_attempts | notification_delivery_attempts_delivery_id_fkey | delivery_id | notification_deliveries.id | RESTRICT | CASCADE |
| notifications | notifications_recipient_user_id_fkey | recipient_user_id | users.id | RESTRICT | CASCADE |
| offer_documents | offer_documents_offer_id_fkey | offer_id | offers.id | RESTRICT | CASCADE |
| offer_documents | offer_documents_uploaded_by_id_fkey | uploaded_by_id | users.id | RESTRICT | CASCADE |
| offer_status_history | offer_status_history_offer_id_fkey | offer_id | offers.id | RESTRICT | CASCADE |
| offer_status_history | offer_status_history_recorded_by_id_fkey | recorded_by_id | users.id | RESTRICT | CASCADE |
| offers | offers_created_by_id_fkey | created_by_id | users.id | RESTRICT | CASCADE |
| offers | offers_replaced_offer_id_fkey | replaced_offer_id | offers.id | RESTRICT | CASCADE |
| offers | offers_submission_id_fkey | submission_id | submissions.id | RESTRICT | CASCADE |
| offers | offers_updated_by_id_fkey | updated_by_id | users.id | RESTRICT | CASCADE |
| performance_target_history | performance_target_history_modified_by_id_fkey | modified_by_id | users.id | RESTRICT | CASCADE |
| performance_target_history | performance_target_history_target_id_fkey | target_id | performance_targets.id | RESTRICT | CASCADE |
| performance_targets | performance_targets_assigned_by_id_fkey | assigned_by_id | users.id | RESTRICT | CASCADE |
| performance_targets | performance_targets_client_id_fkey | client_id | clients.id | RESTRICT | RESTRICT |
| performance_targets | performance_targets_team_id_fkey | team_id | teams.id | RESTRICT | RESTRICT |
| performance_targets | performance_targets_user_id_fkey | user_id | users.id | RESTRICT | RESTRICT |
| report_generation_jobs | report_generation_jobs_requested_by_id_fkey | requested_by_id | users.id | RESTRICT | CASCADE |
| requirement_ai_extractions | requirement_ai_extractions_ai_execution_id_fkey | ai_execution_id | workflow_executions.id | RESTRICT | CASCADE |
| requirement_ai_extractions | requirement_ai_extractions_applied_by_id_fkey | applied_by_id | users.id | RESTRICT | CASCADE |
| requirement_ai_extractions | requirement_ai_extractions_document_id_fkey | document_id | requirement_documents.id | RESTRICT | CASCADE |
| requirement_ai_extractions | requirement_ai_extractions_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| requirement_ai_extractions | requirement_ai_extractions_source_id_fkey | source_id | requirement_sources.id | RESTRICT | CASCADE |
| requirement_assignments | requirement_assignments_assigned_by_id_fkey | assigned_by_id | users.id | RESTRICT | CASCADE |
| requirement_assignments | requirement_assignments_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| requirement_assignments | requirement_assignments_unassigned_by_id_fkey | unassigned_by_id | users.id | RESTRICT | CASCADE |
| requirement_assignments | requirement_assignments_user_id_fkey | user_id | users.id | RESTRICT | CASCADE |
| requirement_documents | requirement_documents_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| requirement_documents | requirement_documents_uploaded_by_id_fkey | uploaded_by_id | users.id | RESTRICT | CASCADE |
| requirement_skills | requirement_skills_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| requirement_skills | requirement_skills_skill_id_fkey | skill_id | skills.id | RESTRICT | CASCADE |
| requirement_sources | requirement_sources_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| requirement_status_history | requirement_status_history_changed_by_id_fkey | changed_by_id | users.id | RESTRICT | CASCADE |
| requirement_status_history | requirement_status_history_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| requirements | requirements_client_contact_id_fkey | client_contact_id | client_contacts.id | RESTRICT | CASCADE |
| requirements | requirements_client_id_fkey | client_id | clients.id | RESTRICT | CASCADE |
| requirements | requirements_created_by_id_fkey | created_by_id | users.id | RESTRICT | CASCADE |
| requirements | requirements_lead_id_fkey | lead_id | users.id | RESTRICT | CASCADE |
| role_permissions | role_permissions_permission_id_fkey | permission_id | permissions.id | RESTRICT | CASCADE |
| role_permissions | role_permissions_role_id_fkey | role_id | roles.id | RESTRICT | CASCADE |
| submission_ai_matches | submission_ai_matches_ai_execution_id_fkey | ai_execution_id | workflow_executions.id | RESTRICT | CASCADE |
| submission_ai_matches | submission_ai_matches_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | CASCADE |
| submission_ai_matches | submission_ai_matches_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| submission_ai_matches | submission_ai_matches_resume_id_candidate_id_fkey | resume_id | candidate_resume_versions.id | RESTRICT | CASCADE |
| submission_ai_matches | submission_ai_matches_resume_id_candidate_id_fkey | candidate_id | candidate_resume_versions.candidate_id | RESTRICT | CASCADE |
| submission_ai_matches | submission_ai_matches_submission_id_fkey | submission_id | submissions.id | RESTRICT | CASCADE |
| submission_profile_snapshots | submission_profile_snapshots_resume_id_fkey | resume_id | candidate_resume_versions.id | RESTRICT | CASCADE |
| submission_profile_snapshots | submission_profile_snapshots_sent_by_id_fkey | sent_by_id | users.id | RESTRICT | CASCADE |
| submission_profile_snapshots | submission_profile_snapshots_sent_to_client_id_fkey | sent_to_client_id | clients.id | RESTRICT | CASCADE |
| submission_profile_snapshots | submission_profile_snapshots_submission_id_fkey | submission_id | submissions.id | RESTRICT | CASCADE |
| submission_status_history | submission_status_history_changed_by_id_fkey | changed_by_id | users.id | RESTRICT | CASCADE |
| submission_status_history | submission_status_history_submission_id_fkey | submission_id | submissions.id | RESTRICT | CASCADE |
| submissions | submissions_assignment_id_fkey | assignment_id | requirement_assignments.id | RESTRICT | CASCADE |
| submissions | submissions_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | CASCADE |
| submissions | submissions_lead_reviewed_by_id_fkey | lead_reviewed_by_id | users.id | RESTRICT | CASCADE |
| submissions | submissions_recruiter_id_fkey | recruiter_id | users.id | RESTRICT | CASCADE |
| submissions | submissions_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| submissions | submissions_resume_id_candidate_id_fkey | resume_id | candidate_resume_versions.id | RESTRICT | CASCADE |
| submissions | submissions_resume_id_candidate_id_fkey | candidate_id | candidate_resume_versions.candidate_id | RESTRICT | CASCADE |
| submissions | submissions_submitted_to_client_by_id_fkey | submitted_to_client_by_id | users.id | RESTRICT | CASCADE |
| submissions | submissions_vendor_candidate_source_id_candidate_id_fkey | vendor_candidate_source_id | vendor_candidate_sources.id | RESTRICT | RESTRICT |
| submissions | submissions_vendor_candidate_source_id_candidate_id_fkey | candidate_id | vendor_candidate_sources.candidate_id | RESTRICT | RESTRICT |
| system_configurations | system_configurations_category_id_fkey | category_id | system_config_categories.id | RESTRICT | CASCADE |
| system_configurations | system_configurations_updated_by_fkey | updated_by | users.id | RESTRICT | CASCADE |
| system_error_logs | system_error_logs_resolved_by_id_fkey | resolved_by_id | users.id | RESTRICT | CASCADE |
| system_error_logs | system_error_logs_user_id_fkey | user_id | users.id | RESTRICT | CASCADE |
| system_feature_toggles | system_feature_toggles_category_id_fkey | category_id | system_config_categories.id | RESTRICT | CASCADE |
| system_feature_toggles | system_feature_toggles_updated_by_fkey | updated_by | users.id | RESTRICT | CASCADE |
| team_members | team_members_team_id_fkey | team_id | teams.id | RESTRICT | CASCADE |
| team_members | team_members_user_id_fkey | user_id | users.id | RESTRICT | CASCADE |
| teams | teams_lead_id_fkey | lead_id | users.id | RESTRICT | CASCADE |
| transaction_logs | transaction_logs_actor_user_id_fkey | actor_user_id | users.id | RESTRICT | CASCADE |
| user_roles | user_roles_assigned_by_id_fkey | assigned_by_id | users.id | RESTRICT | CASCADE |
| user_roles | user_roles_role_id_fkey | role_id | roles.id | RESTRICT | CASCADE |
| user_roles | user_roles_user_id_fkey | user_id | users.id | RESTRICT | CASCADE |
| user_sessions | user_sessions_user_id_fkey | user_id | users.id | RESTRICT | CASCADE |
| vendor_ai_extractions | vendor_ai_extractions_vendor_response_record_id_fkey | vendor_response_record_id | vendor_response_records.id | RESTRICT | CASCADE |
| vendor_candidate_sources | vendor_candidate_sources_candidate_id_fkey | candidate_id | candidate_profiles.id | RESTRICT | RESTRICT |
| vendor_candidate_sources | vendor_candidate_sources_resume_version_id_candidate_id_fkey | resume_version_id | candidate_resume_versions.id | RESTRICT | RESTRICT |
| vendor_candidate_sources | vendor_candidate_sources_resume_version_id_candidate_id_fkey | candidate_id | candidate_resume_versions.candidate_id | RESTRICT | RESTRICT |
| vendor_candidate_sources | vendor_candidate_sources_reviewed_by_fkey | reviewed_by | users.id | RESTRICT | CASCADE |
| vendor_candidate_sources | vendor_candidate_sources_vendor_response_record_id_fkey | vendor_response_record_id | vendor_response_records.id | RESTRICT | CASCADE |
| vendor_contacts | vendor_contacts_vendor_id_fkey | vendor_id | vendors.id | RESTRICT | CASCADE |
| vendor_requirement_shares | vendor_requirement_shares_requirement_id_fkey | requirement_id | requirements.id | RESTRICT | CASCADE |
| vendor_requirement_shares | vendor_requirement_shares_shared_by_fkey | shared_by | users.id | RESTRICT | CASCADE |
| vendor_requirement_shares | vendor_requirement_shares_vendor_id_fkey | vendor_id | vendors.id | RESTRICT | CASCADE |
| vendor_requirement_shares | vendor_requirement_shares_withdrawn_by_fkey | withdrawn_by | users.id | RESTRICT | CASCADE |
| vendor_response_records | vendor_response_records_communication_log_id_fkey | communication_log_id | communication_logs.id | RESTRICT | CASCADE |
| vendor_response_records | vendor_response_records_matched_requirement_id_fkey | matched_requirement_id | requirements.id | RESTRICT | CASCADE |
| vendor_response_records | vendor_response_records_vendor_id_fkey | vendor_id | vendors.id | RESTRICT | CASCADE |
| vendor_response_records | vendor_response_records_vendor_requirement_share_id_fkey | vendor_requirement_share_id | vendor_requirement_shares.id | RESTRICT | CASCADE |
| vendor_users | vendor_users_user_id_fkey | user_id | users.id | RESTRICT | CASCADE |
| vendor_users | vendor_users_vendor_id_fkey | vendor_id | vendors.id | RESTRICT | CASCADE |
| workflow_executions | workflow_executions_triggered_by_id_fkey | triggered_by_id | users.id | RESTRICT | CASCADE |

## F. Constraint and index audit

| Table | Index | Position | Column / expression | Unique | Type | Direction |
|---|---|---:|---|---|---|---|
| _prisma_migrations | PRIMARY | 1 | id | Yes | BTREE | A |
| activity_logs | activity_logs_activity_type_idx | 1 | activity_type | No | BTREE | A |
| activity_logs | activity_logs_correlation_id_idx | 1 | correlation_id | No | BTREE | A |
| activity_logs | activity_logs_created_at_idx | 1 | created_at | No | BTREE | A |
| activity_logs | activity_logs_user_id_idx | 1 | user_id | No | BTREE | A |
| activity_logs | PRIMARY | 1 | id | Yes | BTREE | A |
| audit_logs | audit_logs_action_idx | 1 | action | No | BTREE | A |
| audit_logs | audit_logs_actor_user_id_idx | 1 | actor_user_id | No | BTREE | A |
| audit_logs | audit_logs_correlation_id_idx | 1 | correlation_id | No | BTREE | A |
| audit_logs | audit_logs_created_at_idx | 1 | created_at | No | BTREE | A |
| audit_logs | audit_logs_entity_id_idx | 1 | entity_id | No | BTREE | A |
| audit_logs | audit_logs_entity_name_idx | 1 | entity_name | No | BTREE | A |
| audit_logs | PRIMARY | 1 | id | Yes | BTREE | A |
| candidate_ai_extractions | candidate_ai_extractions_ai_execution_id_idx | 1 | ai_execution_id | No | BTREE | A |
| candidate_ai_extractions | candidate_ai_extractions_candidate_id_idx | 1 | candidate_id | No | BTREE | A |
| candidate_ai_extractions | candidate_ai_extractions_resume_id_idx | 1 | resume_id | No | BTREE | A |
| candidate_ai_extractions | candidate_ai_extractions_review_status_idx | 1 | review_status | No | BTREE | A |
| candidate_ai_extractions | candidate_ai_extractions_reviewed_by_id_idx | 1 | reviewed_by_id | No | BTREE | A |
| candidate_ai_extractions | PRIMARY | 1 | id | Yes | BTREE | A |
| candidate_education | candidate_education_candidate_id_idx | 1 | candidate_id | No | BTREE | A |
| candidate_education | PRIMARY | 1 | id | Yes | BTREE | A |
| candidate_profiles | candidate_profiles_candidate_code_key | 1 | candidate_code | Yes | BTREE | A |
| candidate_profiles | candidate_profiles_created_by_id_idx | 1 | created_by_id | No | BTREE | A |
| candidate_profiles | candidate_profiles_current_company_idx | 1 | current_company | No | BTREE | A |
| candidate_profiles | candidate_profiles_current_designation_idx | 1 | current_designation | No | BTREE | A |
| candidate_profiles | candidate_profiles_current_location_idx | 1 | current_location | No | BTREE | A |
| candidate_profiles | candidate_profiles_deleted_at_idx | 1 | deleted_at | No | BTREE | A |
| candidate_profiles | candidate_profiles_email_idx | 1 | email | No | BTREE | A |
| candidate_profiles | candidate_profiles_email_key | 1 | email | Yes | BTREE | A |
| candidate_profiles | candidate_profiles_first_name_last_name_idx | 1 | first_name | No | BTREE | A |
| candidate_profiles | candidate_profiles_first_name_last_name_idx | 2 | last_name | No | BTREE | A |
| candidate_profiles | candidate_profiles_phone_idx | 1 | phone | No | BTREE | A |
| candidate_profiles | candidate_profiles_primary_skill_idx | 1 | primary_skill | No | BTREE | A |
| candidate_profiles | candidate_profiles_status_idx | 1 | status | No | BTREE | A |
| candidate_profiles | candidate_profiles_total_experience_years_idx | 1 | total_experience_years | No | BTREE | A |
| candidate_profiles | candidate_profiles_updated_by_id_fkey | 1 | updated_by_id | No | BTREE | A |
| candidate_profiles | PRIMARY | 1 | id | Yes | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_candidate_id_created_at_idx | 1 | candidate_id | No | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_candidate_id_created_at_idx | 2 | created_at | No | BTREE | D |
| candidate_resume_versions | candidate_resume_versions_candidate_id_idx | 1 | candidate_id | No | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_candidate_id_version_key | 1 | candidate_id | Yes | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_candidate_id_version_key | 2 | version | Yes | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_extracted_text_idx | 1 | extracted_text | No | FULLTEXT | — |
| candidate_resume_versions | candidate_resume_versions_id_candidate_id_key | 1 | id | Yes | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_id_candidate_id_key | 2 | candidate_id | Yes | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_is_current_idx | 1 | is_current | No | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_storage_key_idx | 1 | storage_key | No | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_storage_key_key | 1 | storage_key | Yes | BTREE | A |
| candidate_resume_versions | candidate_resume_versions_uploaded_by_id_idx | 1 | uploaded_by_id | No | BTREE | A |
| candidate_resume_versions | PRIMARY | 1 | id | Yes | BTREE | A |
| candidate_search_index | candidate_search_index_search_text_idx | 1 | search_text | No | FULLTEXT | — |
| candidate_search_index | PRIMARY | 1 | candidate_id | Yes | BTREE | A |
| candidate_skills | candidate_skills_skill_id_idx | 1 | skill_id | No | BTREE | A |
| candidate_skills | PRIMARY | 1 | candidate_id | Yes | BTREE | A |
| candidate_skills | PRIMARY | 2 | skill_id | Yes | BTREE | A |
| candidate_work_experience | candidate_work_experience_candidate_id_idx | 1 | candidate_id | No | BTREE | A |
| candidate_work_experience | PRIMARY | 1 | id | Yes | BTREE | A |
| client_contacts | client_contacts_client_id_idx | 1 | client_id | No | BTREE | A |
| client_contacts | client_contacts_email_idx | 1 | email | No | BTREE | A |
| client_contacts | client_contacts_is_primary_idx | 1 | is_primary | No | BTREE | A |
| client_contacts | PRIMARY | 1 | id | Yes | BTREE | A |
| client_sender_rules | client_sender_rules_client_id_idx | 1 | client_id | No | BTREE | A |
| client_sender_rules | client_sender_rules_sender_email_key | 1 | sender_email | Yes | BTREE | A |
| client_sender_rules | PRIMARY | 1 | id | Yes | BTREE | A |
| clients | clients_code_idx | 1 | code | No | BTREE | A |
| clients | clients_code_key | 1 | code | Yes | BTREE | A |
| clients | clients_created_by_id_idx | 1 | created_by_id | No | BTREE | A |
| clients | clients_deleted_at_idx | 1 | deleted_at | No | BTREE | A |
| clients | clients_name_idx | 1 | name | No | BTREE | A |
| clients | clients_name_key | 1 | name | Yes | BTREE | A |
| clients | clients_status_idx | 1 | status | No | BTREE | A |
| clients | PRIMARY | 1 | id | Yes | BTREE | A |
| communication_attachments | communication_attachments_communication_id_idx | 1 | communication_id | No | BTREE | A |
| communication_attachments | communication_attachments_storage_key_key | 1 | storage_key | Yes | BTREE | A |
| communication_attachments | communication_attachments_uploaded_by_id_fkey | 1 | uploaded_by_id | No | BTREE | A |
| communication_attachments | PRIMARY | 1 | id | Yes | BTREE | A |
| communication_attempts | communication_attempts_attempted_at_idx | 1 | attempted_at | No | BTREE | A |
| communication_attempts | communication_attempts_communication_id_attempt_number_key | 1 | communication_id | Yes | BTREE | A |
| communication_attempts | communication_attempts_communication_id_attempt_number_key | 2 | attempt_number | Yes | BTREE | A |
| communication_attempts | communication_attempts_communication_id_idx | 1 | communication_id | No | BTREE | A |
| communication_attempts | communication_attempts_status_idx | 1 | status | No | BTREE | A |
| communication_attempts | PRIMARY | 1 | id | Yes | BTREE | A |
| communication_logs | communication_logs_candidate_id_idx | 1 | candidate_id | No | BTREE | A |
| communication_logs | communication_logs_channel_idx | 1 | channel | No | BTREE | A |
| communication_logs | communication_logs_client_id_idx | 1 | client_id | No | BTREE | A |
| communication_logs | communication_logs_conversation_id_idx | 1 | conversation_id | No | BTREE | A |
| communication_logs | communication_logs_created_at_idx | 1 | created_at | No | BTREE | A |
| communication_logs | communication_logs_deleted_at_idx | 1 | deleted_at | No | BTREE | A |
| communication_logs | communication_logs_direction_idx | 1 | direction | No | BTREE | A |
| communication_logs | communication_logs_graph_message_dedup_key_key | 1 | graph_message_dedup_key | Yes | BTREE | A |
| communication_logs | communication_logs_message_id_idx | 1 | message_id | No | BTREE | A |
| communication_logs | communication_logs_offer_id_fkey | 1 | offer_id | No | BTREE | A |
| communication_logs | communication_logs_requirement_id_idx | 1 | requirement_id | No | BTREE | A |
| communication_logs | communication_logs_sender_idx | 1 | sender | No | BTREE | A |
| communication_logs | communication_logs_status_idx | 1 | status | No | BTREE | A |
| communication_logs | communication_logs_submission_id_idx | 1 | submission_id | No | BTREE | A |
| communication_logs | communication_logs_user_id_fkey | 1 | user_id | No | BTREE | A |
| communication_logs | PRIMARY | 1 | id | Yes | BTREE | A |
| communication_recipients | communication_recipients_communication_id_type_idx | 1 | communication_id | No | BTREE | A |
| communication_recipients | communication_recipients_communication_id_type_idx | 2 | type | No | BTREE | A |
| communication_recipients | communication_recipients_email_idx | 1 | email | No | BTREE | A |
| communication_recipients | PRIMARY | 1 | id | Yes | BTREE | A |
| document_assets | document_assets_deleted_at_idx | 1 | deleted_at | No | BTREE | A |
| document_assets | document_assets_entity_type_entity_id_idx | 1 | entity_type | No | BTREE | A |
| document_assets | document_assets_entity_type_entity_id_idx | 2 | entity_id | No | BTREE | A |
| document_assets | document_assets_storage_key_idx | 1 | storage_key | No | BTREE | A |
| document_assets | document_assets_storage_key_key | 1 | storage_key | Yes | BTREE | A |
| document_assets | document_assets_uploaded_by_id_idx | 1 | uploaded_by_id | No | BTREE | A |
| document_assets | PRIMARY | 1 | id | Yes | BTREE | A |
| interview_feedback | interview_feedback_recorded_by_id_fkey | 1 | recorded_by_id | No | BTREE | A |
| interview_feedback | interview_feedback_round_id_is_current_idx | 1 | round_id | No | BTREE | A |
| interview_feedback | interview_feedback_round_id_is_current_idx | 2 | is_current | No | BTREE | A |
| interview_feedback | PRIMARY | 1 | id | Yes | BTREE | A |
| interview_feedback | uq_round_current_feedback | 1 | round_id | Yes | BTREE | A |
| interview_feedback | uq_round_current_feedback | 2 | (case when `is_current` then 1 else NULL end) | Yes | BTREE | A |
| interview_rounds | interview_rounds_cancelled_by_id_fkey | 1 | cancelled_by_id | No | BTREE | A |
| interview_rounds | interview_rounds_deleted_at_idx | 1 | deleted_at | No | BTREE | A |
| interview_rounds | interview_rounds_is_active_idx | 1 | is_active | No | BTREE | A |
| interview_rounds | interview_rounds_replaced_round_id_fkey | 1 | replaced_round_id | No | BTREE | A |
| interview_rounds | interview_rounds_scheduled_at_idx | 1 | scheduled_at | No | BTREE | A |
| interview_rounds | interview_rounds_scheduled_by_id_fkey | 1 | scheduled_by_id | No | BTREE | A |
| interview_rounds | interview_rounds_status_idx | 1 | status | No | BTREE | A |
| interview_rounds | interview_rounds_submission_id_idx | 1 | submission_id | No | BTREE | A |
| interview_rounds | interview_rounds_submission_id_is_active_idx | 1 | submission_id | No | BTREE | A |
| interview_rounds | interview_rounds_submission_id_is_active_idx | 2 | is_active | No | BTREE | A |
| interview_rounds | PRIMARY | 1 | id | Yes | BTREE | A |
| interview_rounds | uq_submission_active_interview | 1 | submission_id | Yes | BTREE | A |
| interview_rounds | uq_submission_active_interview | 2 | (case when `is_active` then 1 else NULL end) | Yes | BTREE | A |
| interview_schedule_history | interview_schedule_history_changed_by_id_fkey | 1 | changed_by_id | No | BTREE | A |
| interview_schedule_history | interview_schedule_history_round_id_changed_at_idx | 1 | round_id | No | BTREE | A |
| interview_schedule_history | interview_schedule_history_round_id_changed_at_idx | 2 | changed_at | No | BTREE | A |
| interview_schedule_history | PRIMARY | 1 | id | Yes | BTREE | A |
| legacy_v2_deferred_records | PRIMARY | 1 | source_collection | Yes | BTREE | A |
| legacy_v2_deferred_records | PRIMARY | 2 | source_object_id | Yes | BTREE | A |
| notification_deliveries | notification_deliveries_notification_id_channel_key | 1 | notification_id | Yes | BTREE | A |
| notification_deliveries | notification_deliveries_notification_id_channel_key | 2 | channel | Yes | BTREE | A |
| notification_deliveries | notification_deliveries_status_next_retry_at_idx | 1 | status | No | BTREE | A |
| notification_deliveries | notification_deliveries_status_next_retry_at_idx | 2 | next_retry_at | No | BTREE | A |
| notification_deliveries | PRIMARY | 1 | id | Yes | BTREE | A |
| notification_delivery_attempts | notification_delivery_attempts_attempt_number_idx | 1 | attempt_number | No | BTREE | A |
| notification_delivery_attempts | notification_delivery_attempts_attempted_at_idx | 1 | attempted_at | No | BTREE | A |
| notification_delivery_attempts | notification_delivery_attempts_delivery_id_attempt_number_key | 1 | delivery_id | Yes | BTREE | A |
| notification_delivery_attempts | notification_delivery_attempts_delivery_id_attempt_number_key | 2 | attempt_number | Yes | BTREE | A |
| notification_delivery_attempts | notification_delivery_attempts_delivery_id_idx | 1 | delivery_id | No | BTREE | A |
| notification_delivery_attempts | notification_delivery_attempts_status_idx | 1 | status | No | BTREE | A |
| notification_delivery_attempts | PRIMARY | 1 | id | Yes | BTREE | A |
| notifications | notifications_created_at_idx | 1 | created_at | No | BTREE | A |
| notifications | notifications_is_read_idx | 1 | is_read | No | BTREE | A |
| notifications | notifications_recipient_user_id_idx | 1 | recipient_user_id | No | BTREE | A |
| notifications | notifications_recipient_user_id_is_read_created_at_idx | 1 | recipient_user_id | No | BTREE | A |
| notifications | notifications_recipient_user_id_is_read_created_at_idx | 2 | is_read | No | BTREE | A |
| notifications | notifications_recipient_user_id_is_read_created_at_idx | 3 | created_at | No | BTREE | D |
| notifications | PRIMARY | 1 | id | Yes | BTREE | A |
| offer_documents | offer_documents_offer_id_idx | 1 | offer_id | No | BTREE | A |
| offer_documents | offer_documents_storage_key_key | 1 | storage_key | Yes | BTREE | A |
| offer_documents | offer_documents_uploaded_by_id_fkey | 1 | uploaded_by_id | No | BTREE | A |
| offer_documents | PRIMARY | 1 | id | Yes | BTREE | A |
| offer_status_history | offer_status_history_event_date_idx | 1 | event_date | No | BTREE | A |
| offer_status_history | offer_status_history_offer_id_idx | 1 | offer_id | No | BTREE | A |
| offer_status_history | offer_status_history_recorded_by_id_idx | 1 | recorded_by_id | No | BTREE | A |
| offer_status_history | PRIMARY | 1 | id | Yes | BTREE | A |
| offers | offers_created_by_id_fkey | 1 | created_by_id | No | BTREE | A |
| offers | offers_deleted_at_idx | 1 | deleted_at | No | BTREE | A |
| offers | offers_is_current_idx | 1 | is_current | No | BTREE | A |
| offers | offers_joining_date_idx | 1 | joining_date | No | BTREE | A |
| offers | offers_offer_code_key | 1 | offer_code | Yes | BTREE | A |
| offers | offers_replaced_offer_id_fkey | 1 | replaced_offer_id | No | BTREE | A |
| offers | offers_status_idx | 1 | status | No | BTREE | A |
| offers | offers_submission_id_idx | 1 | submission_id | No | BTREE | A |
| offers | offers_submission_id_version_key | 1 | submission_id | Yes | BTREE | A |
| offers | offers_submission_id_version_key | 2 | version | Yes | BTREE | A |
| offers | offers_updated_by_id_fkey | 1 | updated_by_id | No | BTREE | A |
| offers | offers_validity_date_idx | 1 | validity_date | No | BTREE | A |
| offers | PRIMARY | 1 | id | Yes | BTREE | A |
| offers | uq_submission_current_offer | 1 | submission_id | Yes | BTREE | A |
| offers | uq_submission_current_offer | 2 | (case when `is_current` then 1 else NULL end) | Yes | BTREE | A |
| performance_target_history | performance_target_history_changed_at_idx | 1 | changed_at | No | BTREE | A |
| performance_target_history | performance_target_history_modified_by_id_idx | 1 | modified_by_id | No | BTREE | A |
| performance_target_history | performance_target_history_target_id_idx | 1 | target_id | No | BTREE | A |
| performance_target_history | PRIMARY | 1 | id | Yes | BTREE | A |
| performance_targets | performance_targets_assigned_by_id_idx | 1 | assigned_by_id | No | BTREE | A |
| performance_targets | performance_targets_client_id_fkey | 1 | client_id | No | BTREE | A |
| performance_targets | performance_targets_end_date_idx | 1 | end_date | No | BTREE | A |
| performance_targets | performance_targets_role_code_idx | 1 | role_code | No | BTREE | A |
| performance_targets | performance_targets_scope_client_id_start_date_end_date_idx | 1 | scope | No | BTREE | A |
| performance_targets | performance_targets_scope_client_id_start_date_end_date_idx | 2 | client_id | No | BTREE | A |
| performance_targets | performance_targets_scope_client_id_start_date_end_date_idx | 3 | start_date | No | BTREE | A |
| performance_targets | performance_targets_scope_client_id_start_date_end_date_idx | 4 | end_date | No | BTREE | A |
| performance_targets | performance_targets_scope_team_id_start_date_end_date_idx | 1 | scope | No | BTREE | A |
| performance_targets | performance_targets_scope_team_id_start_date_end_date_idx | 2 | team_id | No | BTREE | A |
| performance_targets | performance_targets_scope_team_id_start_date_end_date_idx | 3 | start_date | No | BTREE | A |
| performance_targets | performance_targets_scope_team_id_start_date_end_date_idx | 4 | end_date | No | BTREE | A |
| performance_targets | performance_targets_scope_user_id_start_date_end_date_idx | 1 | scope | No | BTREE | A |
| performance_targets | performance_targets_scope_user_id_start_date_end_date_idx | 2 | user_id | No | BTREE | A |
| performance_targets | performance_targets_scope_user_id_start_date_end_date_idx | 3 | start_date | No | BTREE | A |
| performance_targets | performance_targets_scope_user_id_start_date_end_date_idx | 4 | end_date | No | BTREE | A |
| performance_targets | performance_targets_start_date_idx | 1 | start_date | No | BTREE | A |
| performance_targets | performance_targets_team_id_fkey | 1 | team_id | No | BTREE | A |
| performance_targets | performance_targets_user_id_idx | 1 | user_id | No | BTREE | A |
| performance_targets | PRIMARY | 1 | id | Yes | BTREE | A |
| permissions | permissions_code_idx | 1 | code | No | BTREE | A |
| permissions | permissions_code_key | 1 | code | Yes | BTREE | A |
| permissions | permissions_module_idx | 1 | module | No | BTREE | A |
| permissions | permissions_name_key | 1 | name | Yes | BTREE | A |
| permissions | PRIMARY | 1 | id | Yes | BTREE | A |
| report_generation_jobs | PRIMARY | 1 | id | Yes | BTREE | A |
| report_generation_jobs | report_generation_jobs_created_at_idx | 1 | created_at | No | BTREE | A |
| report_generation_jobs | report_generation_jobs_report_type_idx | 1 | report_type | No | BTREE | A |
| report_generation_jobs | report_generation_jobs_requested_by_id_idx | 1 | requested_by_id | No | BTREE | A |
| report_generation_jobs | report_generation_jobs_status_idx | 1 | status | No | BTREE | A |
| requirement_ai_extractions | PRIMARY | 1 | id | Yes | BTREE | A |
| requirement_ai_extractions | requirement_ai_extractions_ai_execution_id_idx | 1 | ai_execution_id | No | BTREE | A |
| requirement_ai_extractions | requirement_ai_extractions_applied_by_id_fkey | 1 | applied_by_id | No | BTREE | A |
| requirement_ai_extractions | requirement_ai_extractions_document_id_fkey | 1 | document_id | No | BTREE | A |
| requirement_ai_extractions | requirement_ai_extractions_is_auto_applied_idx | 1 | is_auto_applied | No | BTREE | A |
| requirement_ai_extractions | requirement_ai_extractions_requirement_id_idx | 1 | requirement_id | No | BTREE | A |
| requirement_ai_extractions | requirement_ai_extractions_source_id_fkey | 1 | source_id | No | BTREE | A |
| requirement_assignments | PRIMARY | 1 | id | Yes | BTREE | A |
| requirement_assignments | requirement_assignments_assigned_at_idx | 1 | assigned_at | No | BTREE | A |
| requirement_assignments | requirement_assignments_assigned_by_id_fkey | 1 | assigned_by_id | No | BTREE | A |
| requirement_assignments | requirement_assignments_requirement_id_idx | 1 | requirement_id | No | BTREE | A |
| requirement_assignments | requirement_assignments_requirement_id_user_id_status_idx | 1 | requirement_id | No | BTREE | A |
| requirement_assignments | requirement_assignments_requirement_id_user_id_status_idx | 2 | user_id | No | BTREE | A |
| requirement_assignments | requirement_assignments_requirement_id_user_id_status_idx | 3 | status | No | BTREE | A |
| requirement_assignments | requirement_assignments_status_idx | 1 | status | No | BTREE | A |
| requirement_assignments | requirement_assignments_unassigned_by_id_fkey | 1 | unassigned_by_id | No | BTREE | A |
| requirement_assignments | requirement_assignments_user_id_idx | 1 | user_id | No | BTREE | A |
| requirement_assignments | uq_requirement_active_assignment | 1 | requirement_id | Yes | BTREE | A |
| requirement_assignments | uq_requirement_active_assignment | 2 | user_id | Yes | BTREE | A |
| requirement_assignments | uq_requirement_active_assignment | 3 | (case when (`status` = _utf8mb4\'ACTIVE\') then 1 else NULL end) | Yes | BTREE | A |
| requirement_documents | PRIMARY | 1 | id | Yes | BTREE | A |
| requirement_documents | requirement_documents_requirement_id_idx | 1 | requirement_id | No | BTREE | A |
| requirement_documents | requirement_documents_storage_key_key | 1 | storage_key | Yes | BTREE | A |
| requirement_documents | requirement_documents_uploaded_by_id_fkey | 1 | uploaded_by_id | No | BTREE | A |
| requirement_skills | PRIMARY | 1 | requirement_id | Yes | BTREE | A |
| requirement_skills | PRIMARY | 2 | skill_id | Yes | BTREE | A |
| requirement_skills | requirement_skills_skill_id_classification_idx | 1 | skill_id | No | BTREE | A |
| requirement_skills | requirement_skills_skill_id_classification_idx | 2 | classification | No | BTREE | A |
| requirement_sources | PRIMARY | 1 | id | Yes | BTREE | A |
| requirement_sources | requirement_sources_requirement_id_idx | 1 | requirement_id | No | BTREE | A |
| requirement_status_history | PRIMARY | 1 | id | Yes | BTREE | A |
| requirement_status_history | requirement_status_history_changed_at_idx | 1 | changed_at | No | BTREE | A |
| requirement_status_history | requirement_status_history_changed_by_id_idx | 1 | changed_by_id | No | BTREE | A |
| requirement_status_history | requirement_status_history_requirement_id_idx | 1 | requirement_id | No | BTREE | A |
| requirements | PRIMARY | 1 | id | Yes | BTREE | A |
| requirements | requirements_client_contact_id_fkey | 1 | client_contact_id | No | BTREE | A |
| requirements | requirements_client_id_idx | 1 | client_id | No | BTREE | A |
| requirements | requirements_created_by_id_idx | 1 | created_by_id | No | BTREE | A |
| requirements | requirements_deleted_at_idx | 1 | deleted_at | No | BTREE | A |
| requirements | requirements_lead_id_idx | 1 | lead_id | No | BTREE | A |
| requirements | requirements_priority_idx | 1 | priority | No | BTREE | A |
| requirements | requirements_requirement_code_idx | 1 | requirement_code | No | BTREE | A |
| requirements | requirements_requirement_code_key | 1 | requirement_code | Yes | BTREE | A |
| requirements | requirements_status_idx | 1 | status | No | BTREE | A |
| role_permissions | PRIMARY | 1 | role_id | Yes | BTREE | A |
| role_permissions | PRIMARY | 2 | permission_id | Yes | BTREE | A |
| role_permissions | role_permissions_permission_id_fkey | 1 | permission_id | No | BTREE | A |
| roles | PRIMARY | 1 | id | Yes | BTREE | A |
| roles | roles_code_key | 1 | code | Yes | BTREE | A |
| roles | roles_name_key | 1 | name | Yes | BTREE | A |
| skills | PRIMARY | 1 | id | Yes | BTREE | A |
| skills | skills_name_key | 1 | name | Yes | BTREE | A |
| submission_ai_matches | PRIMARY | 1 | id | Yes | BTREE | A |
| submission_ai_matches | submission_ai_matches_ai_execution_id_fkey | 1 | ai_execution_id | No | BTREE | A |
| submission_ai_matches | submission_ai_matches_candidate_id_idx | 1 | candidate_id | No | BTREE | A |
| submission_ai_matches | submission_ai_matches_overall_score_idx | 1 | overall_score | No | BTREE | A |
| submission_ai_matches | submission_ai_matches_requirement_id_idx | 1 | requirement_id | No | BTREE | A |
| submission_ai_matches | submission_ai_matches_resume_id_candidate_id_fkey | 1 | resume_id | No | BTREE | A |
| submission_ai_matches | submission_ai_matches_resume_id_candidate_id_fkey | 2 | candidate_id | No | BTREE | A |
| submission_ai_matches | submission_ai_matches_resume_id_idx | 1 | resume_id | No | BTREE | A |
| submission_ai_matches | submission_ai_matches_submission_id_idx | 1 | submission_id | No | BTREE | A |
| submission_profile_snapshots | PRIMARY | 1 | id | Yes | BTREE | A |
| submission_profile_snapshots | submission_profile_snapshots_resume_id_fkey | 1 | resume_id | No | BTREE | A |
| submission_profile_snapshots | submission_profile_snapshots_sent_at_idx | 1 | sent_at | No | BTREE | A |
| submission_profile_snapshots | submission_profile_snapshots_sent_by_id_fkey | 1 | sent_by_id | No | BTREE | A |
| submission_profile_snapshots | submission_profile_snapshots_sent_to_client_id_idx | 1 | sent_to_client_id | No | BTREE | A |
| submission_profile_snapshots | submission_profile_snapshots_submission_id_idx | 1 | submission_id | No | BTREE | A |
| submission_profile_snapshots | submission_profile_snapshots_submission_id_snapshot_version_key | 1 | submission_id | Yes | BTREE | A |
| submission_profile_snapshots | submission_profile_snapshots_submission_id_snapshot_version_key | 2 | snapshot_version | Yes | BTREE | A |
| submission_status_history | PRIMARY | 1 | id | Yes | BTREE | A |
| submission_status_history | submission_status_history_changed_at_idx | 1 | changed_at | No | BTREE | A |
| submission_status_history | submission_status_history_changed_by_id_idx | 1 | changed_by_id | No | BTREE | A |
| submission_status_history | submission_status_history_submission_id_idx | 1 | submission_id | No | BTREE | A |
| submissions | PRIMARY | 1 | id | Yes | BTREE | A |
| submissions | submissions_assignment_id_fkey | 1 | assignment_id | No | BTREE | A |
| submissions | submissions_candidate_id_idx | 1 | candidate_id | No | BTREE | A |
| submissions | submissions_deleted_at_idx | 1 | deleted_at | No | BTREE | A |
| submissions | submissions_lead_reviewed_by_id_fkey | 1 | lead_reviewed_by_id | No | BTREE | A |
| submissions | submissions_recruiter_id_idx | 1 | recruiter_id | No | BTREE | A |
| submissions | submissions_requirement_id_candidate_id_key | 1 | requirement_id | Yes | BTREE | A |
| submissions | submissions_requirement_id_candidate_id_key | 2 | candidate_id | Yes | BTREE | A |
| submissions | submissions_requirement_id_idx | 1 | requirement_id | No | BTREE | A |
| submissions | submissions_resume_id_candidate_id_fkey | 1 | resume_id | No | BTREE | A |
| submissions | submissions_resume_id_candidate_id_fkey | 2 | candidate_id | No | BTREE | A |
| submissions | submissions_resume_id_idx | 1 | resume_id | No | BTREE | A |
| submissions | submissions_status_idx | 1 | status | No | BTREE | A |
| submissions | submissions_submitted_to_client_by_id_fkey | 1 | submitted_to_client_by_id | No | BTREE | A |
| submissions | submissions_vendor_candidate_source_id_candidate_id_idx | 1 | vendor_candidate_source_id | No | BTREE | A |
| submissions | submissions_vendor_candidate_source_id_candidate_id_idx | 2 | candidate_id | No | BTREE | A |
| system_config_categories | PRIMARY | 1 | id | Yes | BTREE | A |
| system_config_categories | system_config_categories_category_key_key | 1 | category_key | Yes | BTREE | A |
| system_configurations | PRIMARY | 1 | id | Yes | BTREE | A |
| system_configurations | system_configurations_category_id_is_active_idx | 1 | category_id | No | BTREE | A |
| system_configurations | system_configurations_category_id_is_active_idx | 2 | is_active | No | BTREE | A |
| system_configurations | system_configurations_config_key_key | 1 | config_key | Yes | BTREE | A |
| system_configurations | system_configurations_updated_by_idx | 1 | updated_by | No | BTREE | A |
| system_error_logs | PRIMARY | 1 | id | Yes | BTREE | A |
| system_error_logs | system_error_logs_correlation_id_idx | 1 | correlation_id | No | BTREE | A |
| system_error_logs | system_error_logs_created_at_idx | 1 | created_at | No | BTREE | A |
| system_error_logs | system_error_logs_error_code_idx | 1 | error_code | No | BTREE | A |
| system_error_logs | system_error_logs_is_resolved_idx | 1 | is_resolved | No | BTREE | A |
| system_error_logs | system_error_logs_resolved_by_id_fkey | 1 | resolved_by_id | No | BTREE | A |
| system_error_logs | system_error_logs_source_idx | 1 | source | No | BTREE | A |
| system_error_logs | system_error_logs_user_id_idx | 1 | user_id | No | BTREE | A |
| system_feature_toggles | PRIMARY | 1 | id | Yes | BTREE | A |
| system_feature_toggles | system_feature_toggles_category_id_idx | 1 | category_id | No | BTREE | A |
| system_feature_toggles | system_feature_toggles_feature_key_key | 1 | feature_key | Yes | BTREE | A |
| system_feature_toggles | system_feature_toggles_updated_by_idx | 1 | updated_by | No | BTREE | A |
| team_members | PRIMARY | 1 | id | Yes | BTREE | A |
| team_members | team_members_team_id_idx | 1 | team_id | No | BTREE | A |
| team_members | team_members_user_id_team_id_ended_at_idx | 1 | user_id | No | BTREE | A |
| team_members | team_members_user_id_team_id_ended_at_idx | 2 | team_id | No | BTREE | A |
| team_members | team_members_user_id_team_id_ended_at_idx | 3 | ended_at | No | BTREE | A |
| team_members | uq_user_active_team | 1 | user_id | Yes | BTREE | A |
| team_members | uq_user_active_team | 2 | team_id | Yes | BTREE | A |
| team_members | uq_user_active_team | 3 | (case when (`ended_at` is null) then 1 else NULL end) | Yes | BTREE | A |
| teams | PRIMARY | 1 | id | Yes | BTREE | A |
| teams | teams_code_key | 1 | code | Yes | BTREE | A |
| teams | teams_is_active_idx | 1 | is_active | No | BTREE | A |
| teams | teams_lead_id_idx | 1 | lead_id | No | BTREE | A |
| teams | teams_name_key | 1 | name | Yes | BTREE | A |
| transaction_logs | PRIMARY | 1 | id | Yes | BTREE | A |
| transaction_logs | transaction_logs_actor_user_id_idx | 1 | actor_user_id | No | BTREE | A |
| transaction_logs | transaction_logs_correlation_id_idx | 1 | correlation_id | No | BTREE | A |
| transaction_logs | transaction_logs_created_at_idx | 1 | created_at | No | BTREE | A |
| transaction_logs | transaction_logs_reference_id_idx | 1 | reference_id | No | BTREE | A |
| transaction_logs | transaction_logs_reference_type_idx | 1 | reference_type | No | BTREE | A |
| transaction_logs | transaction_logs_transaction_type_idx | 1 | transaction_type | No | BTREE | A |
| user_roles | PRIMARY | 1 | id | Yes | BTREE | A |
| user_roles | uq_user_active_role | 1 | user_id | Yes | BTREE | A |
| user_roles | uq_user_active_role | 2 | role_id | Yes | BTREE | A |
| user_roles | uq_user_active_role | 3 | (case when (`ended_at` is null) then 1 else NULL end) | Yes | BTREE | A |
| user_roles | user_roles_assigned_by_id_fkey | 1 | assigned_by_id | No | BTREE | A |
| user_roles | user_roles_role_id_idx | 1 | role_id | No | BTREE | A |
| user_roles | user_roles_user_id_role_id_ended_at_idx | 1 | user_id | No | BTREE | A |
| user_roles | user_roles_user_id_role_id_ended_at_idx | 2 | role_id | No | BTREE | A |
| user_roles | user_roles_user_id_role_id_ended_at_idx | 3 | ended_at | No | BTREE | A |
| user_sessions | PRIMARY | 1 | id | Yes | BTREE | A |
| user_sessions | user_sessions_expires_at_idx | 1 | expires_at | No | BTREE | A |
| user_sessions | user_sessions_is_valid_idx | 1 | is_valid | No | BTREE | A |
| user_sessions | user_sessions_token_hash_idx | 1 | token_hash | No | BTREE | A |
| user_sessions | user_sessions_token_hash_key | 1 | token_hash | Yes | BTREE | A |
| user_sessions | user_sessions_user_id_idx | 1 | user_id | No | BTREE | A |
| users | PRIMARY | 1 | id | Yes | BTREE | A |
| users | users_deleted_at_idx | 1 | deleted_at | No | BTREE | A |
| users | users_email_idx | 1 | email | No | BTREE | A |
| users | users_email_key | 1 | email | Yes | BTREE | A |
| users | users_is_active_idx | 1 | is_active | No | BTREE | A |
| vendor_ai_extractions | PRIMARY | 1 | id | Yes | BTREE | A |
| vendor_ai_extractions | vendor_ai_extractions_processing_status_created_at_idx | 1 | processing_status | No | BTREE | A |
| vendor_ai_extractions | vendor_ai_extractions_processing_status_created_at_idx | 2 | created_at | No | BTREE | A |
| vendor_ai_extractions | vendor_ai_extractions_vendor_response_record_id_extraction_v_key | 1 | vendor_response_record_id | Yes | BTREE | A |
| vendor_ai_extractions | vendor_ai_extractions_vendor_response_record_id_extraction_v_key | 2 | extraction_version | Yes | BTREE | A |
| vendor_candidate_sources | PRIMARY | 1 | id | Yes | BTREE | A |
| vendor_candidate_sources | vendor_candidate_sources_candidate_id_idx | 1 | candidate_id | No | BTREE | A |
| vendor_candidate_sources | vendor_candidate_sources_id_candidate_id_key | 1 | id | Yes | BTREE | A |
| vendor_candidate_sources | vendor_candidate_sources_id_candidate_id_key | 2 | candidate_id | Yes | BTREE | A |
| vendor_candidate_sources | vendor_candidate_sources_resume_version_id_candidate_id_fkey | 1 | resume_version_id | No | BTREE | A |
| vendor_candidate_sources | vendor_candidate_sources_resume_version_id_candidate_id_fkey | 2 | candidate_id | No | BTREE | A |
| vendor_candidate_sources | vendor_candidate_sources_review_status_idx | 1 | review_status | No | BTREE | A |
| vendor_candidate_sources | vendor_candidate_sources_reviewed_by_fkey | 1 | reviewed_by | No | BTREE | A |
| vendor_candidate_sources | vendor_candidate_sources_vendor_response_record_id_idx | 1 | vendor_response_record_id | No | BTREE | A |
| vendor_contacts | PRIMARY | 1 | id | Yes | BTREE | A |
| vendor_contacts | uq_vendor_active_contact_email | 1 | (case when `is_active` then `normalized_email` else NULL end) | Yes | BTREE | A |
| vendor_contacts | vendor_contacts_email_domain_idx | 1 | email_domain | No | BTREE | A |
| vendor_contacts | vendor_contacts_email_domain_is_active_allow_domain_matching_idx | 1 | email_domain | No | BTREE | A |
| vendor_contacts | vendor_contacts_email_domain_is_active_allow_domain_matching_idx | 2 | is_active | No | BTREE | A |
| vendor_contacts | vendor_contacts_email_domain_is_active_allow_domain_matching_idx | 3 | allow_domain_matching | No | BTREE | A |
| vendor_contacts | vendor_contacts_normalized_email_idx | 1 | normalized_email | No | BTREE | A |
| vendor_contacts | vendor_contacts_vendor_id_fkey | 1 | vendor_id | No | BTREE | A |
| vendor_requirement_shares | PRIMARY | 1 | id | Yes | BTREE | A |
| vendor_requirement_shares | uq_vendor_active_requirement_share | 1 | vendor_id | Yes | BTREE | A |
| vendor_requirement_shares | uq_vendor_active_requirement_share | 2 | requirement_id | Yes | BTREE | A |
| vendor_requirement_shares | uq_vendor_active_requirement_share | 3 | (case when (`share_status` = _utf8mb4\'SHARED\') then 1 else NULL end) | Yes | BTREE | A |
| vendor_requirement_shares | vendor_requirement_shares_requirement_id_share_status_idx | 1 | requirement_id | No | BTREE | A |
| vendor_requirement_shares | vendor_requirement_shares_requirement_id_share_status_idx | 2 | share_status | No | BTREE | A |
| vendor_requirement_shares | vendor_requirement_shares_shared_by_fkey | 1 | shared_by | No | BTREE | A |
| vendor_requirement_shares | vendor_requirement_shares_vendor_id_share_status_idx | 1 | vendor_id | No | BTREE | A |
| vendor_requirement_shares | vendor_requirement_shares_vendor_id_share_status_idx | 2 | share_status | No | BTREE | A |
| vendor_requirement_shares | vendor_requirement_shares_withdrawn_by_fkey | 1 | withdrawn_by | No | BTREE | A |
| vendor_response_records | PRIMARY | 1 | id | Yes | BTREE | A |
| vendor_response_records | vendor_response_records_communication_log_id_key | 1 | communication_log_id | Yes | BTREE | A |
| vendor_response_records | vendor_response_records_matched_requirement_id_fkey | 1 | matched_requirement_id | No | BTREE | A |
| vendor_response_records | vendor_response_records_processing_status_received_at_idx | 1 | processing_status | No | BTREE | A |
| vendor_response_records | vendor_response_records_processing_status_received_at_idx | 2 | received_at | No | BTREE | A |
| vendor_response_records | vendor_response_records_vendor_id_received_at_idx | 1 | vendor_id | No | BTREE | A |
| vendor_response_records | vendor_response_records_vendor_id_received_at_idx | 2 | received_at | No | BTREE | A |
| vendor_response_records | vendor_response_records_vendor_requirement_share_id_fkey | 1 | vendor_requirement_share_id | No | BTREE | A |
| vendor_users | PRIMARY | 1 | id | Yes | BTREE | A |
| vendor_users | vendor_users_user_id_key | 1 | user_id | Yes | BTREE | A |
| vendor_users | vendor_users_vendor_id_is_active_idx | 1 | vendor_id | No | BTREE | A |
| vendor_users | vendor_users_vendor_id_is_active_idx | 2 | is_active | No | BTREE | A |
| vendor_users | vendor_users_vendor_id_user_id_key | 1 | vendor_id | Yes | BTREE | A |
| vendor_users | vendor_users_vendor_id_user_id_key | 2 | user_id | Yes | BTREE | A |
| vendors | PRIMARY | 1 | id | Yes | BTREE | A |
| vendors | vendors_account_status_deleted_at_idx | 1 | account_status | No | BTREE | A |
| vendors | vendors_account_status_deleted_at_idx | 2 | deleted_at | No | BTREE | A |
| vendors | vendors_vendor_code_key | 1 | vendor_code | Yes | BTREE | A |
| workflow_executions | PRIMARY | 1 | id | Yes | BTREE | A |
| workflow_executions | workflow_executions_correlation_id_idx | 1 | correlation_id | No | BTREE | A |
| workflow_executions | workflow_executions_created_at_idx | 1 | created_at | No | BTREE | A |
| workflow_executions | workflow_executions_status_idx | 1 | status | No | BTREE | A |
| workflow_executions | workflow_executions_triggered_by_id_idx | 1 | triggered_by_id | No | BTREE | A |
| workflow_executions | workflow_executions_workflow_name_idx | 1 | workflow_name | No | BTREE | A |
| workflow_executions | workflow_executions_workflow_type_idx | 1 | workflow_type | No | BTREE | A |

| Table | CHECK | Enforced | Clause |
|---|---|---|---|
| candidate_resume_versions | ck_resume_version | YES | (`version` >= 0) |
| communication_logs | ck_graph_message_identity | YES | (((`graph_mailbox_id` is null) and (`graph_message_dedup_key` is null)) or ((`graph_mailbox_id` is not null) and (`message_id` is not null) and (`graph_message_dedup_key` is not null) and (`graph_message_dedup_key` = sha2(concat(`provider`,char(0),`graph_mailbox_id`,char(0),`message_id`),256)))) |
| interview_feedback | ck_fail_notes | YES | ((`outcome` <> _utf8mb4\'FAIL\') or ((`notes` is not null) and (char_length(trim(`notes`)) > 0))) |
| notification_deliveries | ck_delivery_attempts | YES | (`attempts_count` between 0 and 5) |
| notification_delivery_attempts | ck_attempt_number | YES | (`attempt_number` between 1 and 5) |
| offers | ck_joined_date | YES | ((`status` <> _utf8mb4\'JOINED\') or (`actual_joining_date` is not null)) |
| offers | ck_offer_dates | YES | (`validity_date` <= `joining_date`) |
| offers | ck_offer_decline | YES | ((`status` <> _utf8mb4\'DECLINED\') or ((`decline_reason` is not null) and (char_length(trim(`decline_reason`)) > 0))) |
| performance_targets | ck_target_scope | YES | (((`scope` = _utf8mb4\'RECRUITER\') and (`user_id` is not null) and (`team_id` is null) and (`client_id` is null)) or ((`scope` = _utf8mb4\'TEAM\') and (`user_id` is null) and (`team_id` is not null) and (`client_id` is null)) or ((`scope` = _utf8mb4\'CLIENT\') and (`user_id` is null) and (`team_id` is null) and (`client_id` is not null))) |
| submissions | ck_lead_rejection | YES | ((`status` <> _utf8mb4\'LEAD_REJECTED\') or ((`lead_review_notes` is not null) and (char_length(trim(`lead_review_notes`)) > 0))) |
| submissions | ck_resubmission_count | YES | (`resubmission_count` >= 0) |
| system_configurations | ck_system_config_application_mode | YES | (`application_mode` in (_utf8mb4\'HOT_RELOAD\',_utf8mb4\'RESTART_REQUIRED\')) |
| system_configurations | ck_system_config_data_type | YES | (`data_type` in (_utf8mb4\'STRING\',_utf8mb4\'INTEGER\',_utf8mb4\'DECIMAL\',_utf8mb4\'BOOLEAN\',_utf8mb4\'JSON\')) |
| system_configurations | ck_system_config_version | YES | (`version` >= 1) |
| system_feature_toggles | ck_system_feature_version | YES | (`version` >= 1) |
| vendor_candidate_sources | ck_vendor_approved_candidate | YES | ((`review_status` not in (_utf8mb4\'APPROVED_NEW\',_utf8mb4\'LINKED_EXISTING\')) or (`candidate_id` is not null)) |
| vendor_candidate_sources | ck_vendor_rejection_reason | YES | ((`review_status` <> _utf8mb4\'REJECTED\') or ((`rejection_reason` is not null) and (char_length(trim(`rejection_reason`)) > 0))) |
| vendor_candidate_sources | ck_vendor_resume_candidate | YES | ((`resume_version_id` is null) or (`candidate_id` is not null)) |
| vendor_contacts | ck_vendor_contact_normalization | YES | ((cast(`normalized_email` as char charset binary) = cast(lower(trim(`email`)) as char charset binary)) and (cast(`email_domain` as char charset binary) = cast(lower(substring_index(trim(`email`),_utf8mb4\'@\',-(1))) as char charset binary))) |

### Approved enum vocabulary

| Enum | Approved and verified values |
|---|---|
| RequirementStatus | NEW ASSIGNED IN_PROGRESS ON_HOLD CLOSED CANCELLED |
| AssignmentType | SELF MANUAL |
| SkillClassification | MANDATORY PREFERRED |
| SubmissionStatus | DRAFT SUBMITTED_TO_LEAD LEAD_REJECTED APPROVED SUBMITTED_TO_CLIENT CLIENT_REJECTED INTERVIEW_L1 INTERVIEW_L2 INTERVIEW_FINAL SELECTED CLOSED_NOT_PLACED JOINED |
| InterviewRoundType | L1 L2 FINAL |
| InterviewStatus | SCHEDULED RESCHEDULED COMPLETED_FEEDBACK_PENDING PASS FAIL HOLD CANCELLED |
| InterviewOutcome | PASS FAIL HOLD |
| OfferStatus | DRAFT RELEASED ACCEPTED DECLINED JOINED REPLACED |
| TargetScope | RECRUITER TEAM CLIENT |
| TargetPeriodType | MONTHLY QUARTERLY YEARLY |
| VendorAccountStatus | ACTIVE INACTIVE SUSPENDED |
| VendorShareStatus | SHARED WITHDRAWN CLOSED |
| VendorMatchMethod | EXACT_EMAIL DOMAIN MANUAL |
| VendorRequirementMatchMethod | THREAD REQUIREMENT_CODE CONTENT MANUAL |
| VendorResponseProcessingStatus | RECEIVED PROCESSING PROCESSED REVIEW_REQUIRED FAILED |
| VendorCandidateReviewStatus | PENDING APPROVED_NEW LINKED_EXISTING REJECTED CLARIFICATION_REQUIRED |
| VendorExtractionStatus | PENDING SUCCESS FAILED |

SQL review: executable statements **none (empty diff)**; destructive operations detected **false**. The SQL review artifact is outside Prisma migrations and is not an added migration.

## G. Missing tables and corrections

Audit findings: **0**. Missing tables/models or structural discrepancies: **0**. This read-only audit command does not add or modify schema or create migration folders. See vendor-management-migration-report.md for the separately authorized Vendor deployment. The current live-to-schema SQL review is mysql-migrated-schema-diff.sql.


## H. Read-only audit safety report

This audit invocation executed SELECT/SHOW metadata and row-count queries only. Database writes, transformations, DROP/TRUNCATE/RENAME/reset/db-push operations by the auditor: **none**. The auditor does not apply migrations. Existing migration checksums/completion and local files were compared without editing history. Modeled-schema drift: **none**. Before/after observed row counts unchanged: **true**. Counts are point-in-time observations, not a substitute for backups or protection against unrelated concurrent writers.

Backup: this audit command does not create or certify data backups. The separately authorized Vendor migration has a dump/restore-verified backup recorded in vendor-management-backup-verification.json; see its migration report. Every future deployment must establish an appropriate recoverable backup before execution.

## I. Remaining issues and runtime boundaries

Only the seven approved Vendor V1.0 entities are included. No notification preference, report download or performance snapshot tables are invented. The existing delivery model supports independent IN_APP and EMAIL records; email state remains off the root notifications row.

Vendor V1.0 has tested server-side role/audience/scope boundaries and explicit review/attribution services, but trusted authentication/data-scope and Graph transport adapters must still be wired by the application. Other modules still need their service workflows: immutable resume/snapshot APIs, reschedule history, transactional status/counter updates, retry workers and audit grants. These are not missing approved database tables. The remaining requirement transition graph, client score weights/reporting details and V1-to-V3 migration mapping are separate decisions; see unresolved-database-decisions.md.

No manual migration command is required when this audit has zero findings. Run pnpm db:audit to repeat the live read-only inventory and comparison. Vendor implementation/verification results are recorded in vendor-management-migration-report.md.
