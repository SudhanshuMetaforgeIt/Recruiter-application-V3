# ERD compliance audit

Latest module addition: Vendor V1.0 has now added seven approved models. Current totals and exact fields are in schema-model-inventory.md; live structural audit is mysql-migrated-schema-audit.md. The baseline discrepancy matrix below remains historical initial-phase evidence.

Migration follow-up: the six conditional unique indexes and ten CHECK constraints referenced as deployment prerequisites below are now applied and verified in mra_v3. See migration-execution-report.md. Service-level enforcement gaps remain.

Audit date: 2026-11-19. Baseline is the pre-edit working-tree schema, preserved in schema-before-audit.prisma; it was not a clean Git checkout. The supplied task is the approved requirements source; no separate field-level ERD was available. Descriptive fields added to missing entities are minimal technical representations, not new lifecycle or authorization policies.

Original models: 37. Final models: 51. Added: 14. Removed: 0. Existing models retain their Prisma names.

## Discrepancy matrix

| Module | Model | Approved ERD | Current Schema (baseline) | Issue | Severity | Correction |
|---|---|---|---|---|---|---|
| IAM | User | See supplied module requirements and inventory | users | Core representation matches supplied requirements | MATCH | Retained; timestamps standardized where applicable |
| IAM | Role | See supplied module requirements and inventory | roles | Core representation matches supplied requirements | MATCH | Retained; timestamps standardized where applicable |
| IAM | Permission | See supplied module requirements and inventory | permissions | Core representation matches supplied requirements | MATCH | Retained; timestamps standardized where applicable |
| IAM | RolePermission | See supplied module requirements and inventory | role_permissions | Deletion could remove history or erase provenance | HIGH | Restrict foreign keys; preserve existing fields |
| IAM | UserRole | See supplied module requirements and inventory | user_roles | Composite PK and cascade deletion prevent repeat assignment history | HIGH | Surrogate PK, endedAt, history index, Restrict; active uniqueness awaits database constraint |
| IAM | Team | See supplied module requirements and inventory | teams | Deletion could remove history or erase provenance | HIGH | Restrict foreign keys; preserve existing fields |
| IAM | UserTeam | See supplied module requirements and inventory | user_teams | Wrong table and no membership history | HIGH | team_members mapping, surrogate PK, endedAt, history index, Restrict |
| IAM | Session | See supplied module requirements and inventory | sessions | sessions table differs from approved user_sessions | MEDIUM | Map user_sessions; hashed token retained |
| Candidate | Candidate | See supplied module requirements and inventory | candidates | JSON skills, nullable candidate code, wrong table | CRITICAL | candidate_profiles; required unique code; relational skills, education, work experience and search index; email collation remains a deployment prerequisite |
| Candidate | CandidateResume | See supplied module requirements and inventory | candidate_resumes | Wrong table; no searchable resume text; cascading deletion | HIGH | candidate_resume_versions; extractedText full-text index, latest-first index, Restrict; exact version references retained |
| Candidate | CandidateAiExtraction | See supplied module requirements and inventory | candidate_ai_extractions | Deletion could remove history or erase provenance | HIGH | Restrict foreign keys; preserve existing fields |
| Requirement | Client | See supplied module requirements and inventory | clients | Core representation matches supplied requirements | MATCH | Retained; timestamps standardized where applicable |
| Requirement | ClientContact | See supplied module requirements and inventory | client_contacts | Deletion could remove history or erase provenance | HIGH | Restrict foreign keys; preserve existing fields |
| Requirement | Requirement | See supplied module requirements and inventory | requirements | JSON skills and unapproved lifecycle; no filled-position count | CRITICAL | Relational shared skills, sources, documents; exact approved statuses; filledPositionCount |
| Requirement | RequirementAssignment | See supplied module requirements and inventory | requirement_assignments | Unapproved assignment types; active duplicates possible | HIGH | SELF/MANUAL, nondeleting history, assignment link; conditional database uniqueness specified separately |
| Requirement | RequirementStatusHistory | See supplied module requirements and inventory | requirement_status_history | Deletion could remove history or erase provenance | HIGH | Restrict foreign keys; preserve existing fields |
| Requirement | RequirementAiExtraction | See supplied module requirements and inventory | requirement_ai_extractions | No exact source/document FK or failure/applied value payload | HIGH | Source/document relations; nullable raw result for failures; errorMessage and appliedValues; no mandatory review |
| Submission | Submission | See supplied module requirements and inventory | submissions | Unapproved statuses and no assignment/resubmission metadata | HIGH | Exact 12 statuses, optional assignment, resubmission count/timestamp; pair uniqueness retained |
| Submission | SubmissionProfileSnapshot | See supplied module requirements and inventory | submission_profile_snapshots | No resume FK or version uniqueness | HIGH | Exact resume FK; unique submission/snapshotVersion; Restrict |
| Submission | SubmissionAiMatch | See supplied module requirements and inventory | submission_ai_matches | Deletion could remove history or erase provenance | HIGH | Restrict foreign keys; preserve existing fields |
| Submission | SubmissionStatusHistory | See supplied module requirements and inventory | submission_status_history | Deletion could remove history or erase provenance | HIGH | Restrict foreign keys; preserve existing fields |
| Interview | InterviewRound | See supplied module requirements and inventory | interview_rounds | Extra round types; feedback stored on mutable round; no schedule history | CRITICAL | Exact types/statuses; separate feedback and schedule histories; no round ordering prerequisites |
| Offer | Offer | See supplied module requirements and inventory | offers | Unapproved statuses and no relational documents | HIGH | Exact six statuses; document relation; unique submission/version; conditional current uniqueness specified separately |
| Offer | OfferOutcomeHistory | See supplied module requirements and inventory | offer_outcome_history | Wrong table name and cascade history deletion | MEDIUM | offer_status_history mapping; Restrict |
| Communication | Communication | See supplied module requirements and inventory | communications | JSON TO/CC/BCC and attachments; missing offer FK | CRITICAL | Relational recipients/attachments, offer FK, Graph indexes; communication_logs mapping; bodies and soft deletion retained |
| Communication | CommunicationAttempt | See supplied module requirements and inventory | communication_attempts | Deletion could remove history or erase provenance | HIGH | Restrict foreign keys; preserve existing fields |
| Notifications | Notification | See supplied module requirements and inventory | notifications | Email state and retries coupled to root notification | CRITICAL | Delivery state moved to independent channel delivery records; compound inbox/unread index |
| Notifications | NotificationDeliveryAttempt | See supplied module requirements and inventory | notification_delivery_attempts | Attempt attached to root notification | HIGH | FK to delivery; unique delivery/attemptNumber |
| Logging | AuditLog | See supplied module requirements and inventory | audit_logs | Cross-service correlation ID missing | MEDIUM | Indexed correlationId; preserve logging payloads and append-only audit shape |
| Logging | ActivityLog | See supplied module requirements and inventory | activity_logs | Cross-service correlation ID missing | MEDIUM | Indexed correlationId; preserve logging payloads and append-only audit shape |
| Logging | WorkflowExecution | See supplied module requirements and inventory | workflow_executions | Cross-service correlation ID missing | MEDIUM | Indexed correlationId; preserve logging payloads and append-only audit shape |
| Logging | TransactionLog | See supplied module requirements and inventory | transaction_logs | Cross-service correlation ID missing | MEDIUM | Indexed correlationId; preserve logging payloads and append-only audit shape |
| Logging | SystemErrorLog | See supplied module requirements and inventory | system_error_logs | Cross-service correlation ID missing | MEDIUM | Indexed correlationId; preserve logging payloads and append-only audit shape |
| Reports | PerformanceTarget | See supplied module requirements and inventory | performance_targets | User-only targets | HIGH | RECRUITER/TEAM/CLIENT scope with nullable FKs and scope indexes; exactly-one-scope SQL check specified separately |
| Reports | PerformanceTargetHistory | See supplied module requirements and inventory | performance_target_history | Deletion could remove history or erase provenance | HIGH | Restrict foreign keys; preserve existing fields |
| Reports | ReportGenerationJob | See supplied module requirements and inventory | report_generation_jobs | Core representation matches supplied requirements | MATCH | Retained; timestamps standardized where applicable |
| Shared | DocumentAsset | See supplied module requirements and inventory | document_assets | Core representation matches supplied requirements | MATCH | Retained; timestamps standardized where applicable |
| Candidate | Skill | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Candidate | CandidateSkill | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Candidate | CandidateEducation | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Candidate | CandidateWorkExperience | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Candidate | CandidateSearchIndex | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Requirement | RequirementSkill | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Requirement | RequirementSource | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Notifications | NotificationDelivery | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Communication | CommunicationRecipient | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Interview | InterviewScheduleHistory | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Interview | InterviewFeedback | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Requirement | RequirementDocument | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Offer | OfferDocument | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |
| Communication | CommunicationAttachment | See supplied module requirements and inventory | Absent | Approved relational entity missing | HIGH | Added fields, FKs and indexes listed in model inventory |

## Detailed field and relation comparison

Every baseline and final field is compared below, including unchanged fields. Defaults, lengths, nullability, relation targets, mappings and delete actions are included verbatim. Physical constraints absent from PSL are listed in constraint-enforcement-plan.md.

| Model | Field | Baseline declaration | Final declaration | Result |
|---|---|---|---|---|
| User | activityLogs | `activityLogs                      ActivityLog[]               @relation("UserActivityLogs")` | `activityLogs                     ActivityLog[]               @relation("UserActivityLogs")` | MATCH |
| User | appliedRequirementAiExtractions | `appliedRequirementAiExtractions   RequirementAiExtraction[]   @relation("RequirementAiAppliedBy")` | `appliedRequirementAiExtractions  RequirementAiExtraction[]   @relation("RequirementAiAppliedBy")` | MATCH |
| User | assignedPerformanceTargets | `assignedPerformanceTargets        PerformanceTarget[]         @relation("PerformanceTargetAssignedBy")` | `assignedPerformanceTargets       PerformanceTarget[]         @relation("PerformanceTargetAssignedBy")` | MATCH |
| User | assignedRoles | `assignedRoles UserRole[] @relation("UserRoleAssigner")` | `assignedRoles UserRole[] @relation("UserRoleAssigner")` | MATCH |
| User | auditLogs | `auditLogs                         AuditLog[]                  @relation("AuditLogActor")` | `auditLogs                        AuditLog[]                  @relation("AuditLogActor")` | MATCH |
| User | cancelledInterviews | `cancelledInterviews               InterviewRound[]            @relation("InterviewCancelledBy")` | `cancelledInterviews              InterviewRound[]            @relation("InterviewCancelledBy")` | MATCH |
| User | clientSubmittedSubmissions | `clientSubmittedSubmissions        Submission[]                @relation("SubmissionClientSubmittedBy")` | `clientSubmittedSubmissions       Submission[]                @relation("SubmissionClientSubmittedBy")` | MATCH |
| User | communicationAttachments | — | `communicationAttachments         CommunicationAttachment[]` | ADDED |
| User | communications | `communications                    Communication[]             @relation("UserCommunications")` | `communications                   Communication[]             @relation("UserCommunications")` | MATCH |
| User | createdAt | `createdAt    DateTime  @default(now()) @map("created_at")` | `createdAt    DateTime  @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| User | createdCandidates | `createdCandidates                 Candidate[]                 @relation("CandidateCreatedBy")` | `createdCandidates                Candidate[]                 @relation("CandidateCreatedBy")` | MATCH |
| User | createdClients | `createdClients                    Client[]                    @relation("ClientCreatedBy")` | `createdClients                   Client[]                    @relation("ClientCreatedBy")` | MATCH |
| User | createdOffers | `createdOffers                     Offer[]                     @relation("OfferCreatedBy")` | `createdOffers                    Offer[]                     @relation("OfferCreatedBy")` | MATCH |
| User | createdRequirementAssignments | `createdRequirementAssignments     RequirementAssignment[]     @relation("RequirementAssignmentAssigner")` | `createdRequirementAssignments    RequirementAssignment[]     @relation("RequirementAssignmentAssigner")` | MATCH |
| User | createdRequirements | `createdRequirements               Requirement[]               @relation("RequirementCreatedBy")` | `createdRequirements              Requirement[]               @relation("RequirementCreatedBy")` | MATCH |
| User | deletedAt | `deletedAt    DateTime? @map("deleted_at")` | `deletedAt    DateTime? @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| User | email | `email        String    @unique @db.VarChar(255)` | `email        String    @unique @db.VarChar(255)` | MATCH |
| User | firstName | `firstName    String    @map("first_name") @db.VarChar(100)` | `firstName    String    @map("first_name") @db.VarChar(100)` | MATCH |
| User | id | `id           BigInt    @id @default(autoincrement())` | `id           BigInt    @id @default(autoincrement())` | MATCH |
| User | interviewFeedback | — | `interviewFeedback                InterviewFeedback[]` | ADDED |
| User | interviewScheduleChanges | — | `interviewScheduleChanges         InterviewScheduleHistory[]` | ADDED |
| User | isActive | `isActive     Boolean   @default(true) @map("is_active")` | `isActive     Boolean   @default(true) @map("is_active")` | MATCH |
| User | isSuperAdmin | `isSuperAdmin Boolean   @default(false) @map("is_super_admin")` | `isSuperAdmin Boolean   @default(false) @map("is_super_admin")` | MATCH |
| User | lastLoginAt | `lastLoginAt  DateTime? @map("last_login_at")` | `lastLoginAt  DateTime? @map("last_login_at") @db.DateTime(3)` | CORRECTED |
| User | lastName | `lastName     String    @map("last_name") @db.VarChar(100)` | `lastName     String    @map("last_name") @db.VarChar(100)` | MATCH |
| User | leadReviewedSubmissions | `leadReviewedSubmissions           Submission[]                @relation("SubmissionLeadReviewedBy")` | `leadReviewedSubmissions          Submission[]                @relation("SubmissionLeadReviewedBy")` | MATCH |
| User | ledRequirements | `ledRequirements                   Requirement[]               @relation("RequirementLead")` | `ledRequirements                  Requirement[]               @relation("RequirementLead")` | MATCH |
| User | ledTeams | `ledTeams      Team[]     @relation("TeamLead")` | `ledTeams      Team[]     @relation("TeamLead")` | MATCH |
| User | modifiedPerformanceTargetHistory | `modifiedPerformanceTargetHistory  PerformanceTargetHistory[]  @relation("TargetModifiedBy")` | `modifiedPerformanceTargetHistory PerformanceTargetHistory[]  @relation("TargetModifiedBy")` | MATCH |
| User | notifications | `notifications                     Notification[]              @relation("UserNotifications")` | `notifications                    Notification[]              @relation("UserNotifications")` | MATCH |
| User | offerDocuments | — | `offerDocuments                   OfferDocument[]` | ADDED |
| User | passwordHash | `passwordHash String    @map("password_hash") @db.VarChar(255)` | `passwordHash String    @map("password_hash") @db.VarChar(255)` | MATCH |
| User | performanceTargets | `performanceTargets                PerformanceTarget[]         @relation("UserPerformanceTargets")` | `performanceTargets               PerformanceTarget[]         @relation("UserPerformanceTargets")` | MATCH |
| User | phone | `phone        String?   @db.VarChar(50)` | `phone        String?   @db.VarChar(50)` | MATCH |
| User | recordedOfferOutcomes | `recordedOfferOutcomes             OfferOutcomeHistory[]       @relation("OfferOutcomeRecordedBy")` | `recordedOfferOutcomes            OfferOutcomeHistory[]       @relation("OfferOutcomeRecordedBy")` | MATCH |
| User | recruiterAssignments | `recruiterAssignments              RequirementAssignment[]     @relation("RequirementRecruiter")` | `recruiterAssignments             RequirementAssignment[]     @relation("RequirementRecruiter")` | MATCH |
| User | recruiterSubmissions | `recruiterSubmissions              Submission[]                @relation("SubmissionRecruiter")` | `recruiterSubmissions             Submission[]                @relation("SubmissionRecruiter")` | MATCH |
| User | requestedReportJobs | `requestedReportJobs               ReportGenerationJob[]       @relation("ReportJobRequestedBy")` | `requestedReportJobs              ReportGenerationJob[]       @relation("ReportJobRequestedBy")` | MATCH |
| User | requirementDocuments | — | `requirementDocuments             RequirementDocument[]` | ADDED |
| User | requirementStatusChanges | `requirementStatusChanges          RequirementStatusHistory[]  @relation("RequirementStatusChanger")` | `requirementStatusChanges         RequirementStatusHistory[]  @relation("RequirementStatusChanger")` | MATCH |
| User | resolvedSystemErrorLogs | `resolvedSystemErrorLogs           SystemErrorLog[]            @relation("ErrorLogResolvedBy")` | `resolvedSystemErrorLogs          SystemErrorLog[]            @relation("ErrorLogResolvedBy")` | MATCH |
| User | reviewedCandidateAiExtractions | `reviewedCandidateAiExtractions    CandidateAiExtraction[]     @relation("CandidateAiExtractionReviewedBy")` | `reviewedCandidateAiExtractions   CandidateAiExtraction[]     @relation("CandidateAiExtractionReviewedBy")` | MATCH |
| User | scheduledInterviews | `scheduledInterviews               InterviewRound[]            @relation("InterviewScheduledBy")` | `scheduledInterviews              InterviewRound[]            @relation("InterviewScheduledBy")` | MATCH |
| User | sentSubmissionSnapshots | `sentSubmissionSnapshots           SubmissionProfileSnapshot[] @relation("SnapshotSentBy")` | `sentSubmissionSnapshots          SubmissionProfileSnapshot[] @relation("SnapshotSentBy")` | MATCH |
| User | sessions | `sessions      Session[]` | `sessions      Session[]` | MATCH |
| User | submissionStatusChanges | `submissionStatusChanges           SubmissionStatusHistory[]   @relation("SubmissionStatusChanger")` | `submissionStatusChanges          SubmissionStatusHistory[]   @relation("SubmissionStatusChanger")` | MATCH |
| User | systemErrorLogs | `systemErrorLogs                   SystemErrorLog[]            @relation("ErrorLogUser")` | `systemErrorLogs                  SystemErrorLog[]            @relation("ErrorLogUser")` | MATCH |
| User | transactionLogs | `transactionLogs                   TransactionLog[]            @relation("TransactionLogActor")` | `transactionLogs                  TransactionLog[]            @relation("TransactionLogActor")` | MATCH |
| User | triggeredWorkflows | `triggeredWorkflows                WorkflowExecution[]         @relation("WorkflowTriggeredBy")` | `triggeredWorkflows               WorkflowExecution[]         @relation("WorkflowTriggeredBy")` | MATCH |
| User | unassignedRequirementAssignments | `unassignedRequirementAssignments   RequirementAssignment[]     @relation("RequirementAssignmentUnassigner")` | `unassignedRequirementAssignments RequirementAssignment[]     @relation("RequirementAssignmentUnassigner")` | MATCH |
| User | updatedAt | `updatedAt    DateTime  @updatedAt @map("updated_at")` | `updatedAt    DateTime  @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| User | updatedCandidates | `updatedCandidates                 Candidate[]                 @relation("CandidateUpdatedBy")` | `updatedCandidates                Candidate[]                 @relation("CandidateUpdatedBy")` | MATCH |
| User | updatedOffers | `updatedOffers                     Offer[]                     @relation("OfferUpdatedBy")` | `updatedOffers                    Offer[]                     @relation("OfferUpdatedBy")` | MATCH |
| User | uploadedDocuments | `uploadedDocuments                 DocumentAsset[]             @relation("DocumentAssetUploadedBy")` | `uploadedDocuments                DocumentAsset[]             @relation("DocumentAssetUploadedBy")` | MATCH |
| User | uploadedResumes | `uploadedResumes                   CandidateResume[]           @relation("ResumeUploadedBy")` | `uploadedResumes                  CandidateResume[]           @relation("ResumeUploadedBy")` | MATCH |
| User | userRoles | `userRoles     UserRole[] @relation("UserAssignedRoles")` | `userRoles     UserRole[] @relation("UserAssignedRoles")` | MATCH |
| User | userTeams | `userTeams     UserTeam[]` | `userTeams     UserTeam[]` | MATCH |
| Role | code | `code        String   @unique @db.VarChar(50)` | `code        String   @unique @db.VarChar(50)` | MATCH |
| Role | createdAt | `createdAt   DateTime @default(now()) @map("created_at")` | `createdAt   DateTime @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Role | description | `description String?  @db.VarChar(255)` | `description String?  @db.VarChar(255)` | MATCH |
| Role | id | `id          BigInt   @id @default(autoincrement())` | `id          BigInt   @id @default(autoincrement())` | MATCH |
| Role | isSystem | `isSystem    Boolean  @default(false) @map("is_system")` | `isSystem    Boolean  @default(false) @map("is_system")` | MATCH |
| Role | name | `name        String   @unique @db.VarChar(50)` | `name        String   @unique @db.VarChar(50)` | MATCH |
| Role | rolePermissions | `rolePermissions RolePermission[]` | `rolePermissions RolePermission[]` | MATCH |
| Role | updatedAt | `updatedAt   DateTime @updatedAt @map("updated_at")` | `updatedAt   DateTime @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Role | userRoles | `userRoles       UserRole[]` | `userRoles       UserRole[]` | MATCH |
| Permission | code | `code        String   @unique @db.VarChar(100)` | `code        String   @unique @db.VarChar(100)` | MATCH |
| Permission | createdAt | `createdAt   DateTime @default(now()) @map("created_at")` | `createdAt   DateTime @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Permission | description | `description String?  @db.VarChar(255)` | `description String?  @db.VarChar(255)` | MATCH |
| Permission | id | `id          BigInt   @id @default(autoincrement())` | `id          BigInt   @id @default(autoincrement())` | MATCH |
| Permission | module | `module      String   @db.VarChar(50)` | `module      String   @db.VarChar(50)` | MATCH |
| Permission | name | `name        String   @unique @db.VarChar(100)` | `name        String   @unique @db.VarChar(100)` | MATCH |
| Permission | rolePermissions | `rolePermissions RolePermission[]` | `rolePermissions RolePermission[]` | MATCH |
| Permission | updatedAt | `updatedAt   DateTime @updatedAt @map("updated_at")` | `updatedAt   DateTime @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| RolePermission | assignedAt | `assignedAt   DateTime @default(now()) @map("assigned_at")` | `assignedAt   DateTime @default(now()) @map("assigned_at") @db.DateTime(3)` | CORRECTED |
| RolePermission | permission | `permission Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)` | `permission Permission @relation(fields: [permissionId], references: [id], onDelete: Restrict)` | CORRECTED |
| RolePermission | permissionId | `permissionId BigInt   @map("permission_id")` | `permissionId BigInt   @map("permission_id")` | MATCH |
| RolePermission | role | `role       Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)` | `role       Role       @relation(fields: [roleId], references: [id], onDelete: Restrict)` | CORRECTED |
| RolePermission | roleId | `roleId       BigInt   @map("role_id")` | `roleId       BigInt   @map("role_id")` | MATCH |
| UserRole | assignedAt | `assignedAt   DateTime @default(now()) @map("assigned_at")` | `assignedAt   DateTime @default(now()) @map("assigned_at") @db.DateTime(3)` | CORRECTED |
| UserRole | assignedBy | `assignedBy User? @relation("UserRoleAssigner", fields: [assignedById], references: [id], onDelete: SetNull)` | `assignedBy User?     @relation("UserRoleAssigner", fields: [assignedById], references: [id], onDelete: Restrict)` | CORRECTED |
| UserRole | assignedById | `assignedById BigInt?  @map("assigned_by_id")` | `assignedById BigInt?  @map("assigned_by_id")` | MATCH |
| UserRole | endedAt | — | `endedAt    DateTime? @map("ended_at") @db.DateTime(3)` | ADDED |
| UserRole | id | — | `id         BigInt    @id @default(autoincrement())` | ADDED |
| UserRole | role | `role       Role  @relation(fields: [roleId], references: [id], onDelete: Cascade)` | `role       Role      @relation(fields: [roleId], references: [id], onDelete: Restrict)` | CORRECTED |
| UserRole | roleId | `roleId       BigInt   @map("role_id")` | `roleId       BigInt   @map("role_id")` | MATCH |
| UserRole | user | `user       User  @relation("UserAssignedRoles", fields: [userId], references: [id], onDelete: Cascade)` | `user       User      @relation("UserAssignedRoles", fields: [userId], references: [id], onDelete: Restrict)` | CORRECTED |
| UserRole | userId | `userId       BigInt   @map("user_id")` | `userId       BigInt   @map("user_id")` | MATCH |
| Team | code | `code        String?   @unique @db.VarChar(50)` | `code        String?   @unique @db.VarChar(50)` | MATCH |
| Team | createdAt | `createdAt   DateTime  @default(now()) @map("created_at")` | `createdAt   DateTime  @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Team | deletedAt | `deletedAt   DateTime? @map("deleted_at")` | `deletedAt   DateTime? @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| Team | description | `description String?   @db.Text` | `description String?   @db.Text` | MATCH |
| Team | id | `id          BigInt    @id @default(autoincrement())` | `id          BigInt    @id @default(autoincrement())` | MATCH |
| Team | isActive | `isActive    Boolean   @default(true) @map("is_active")` | `isActive    Boolean   @default(true) @map("is_active")` | MATCH |
| Team | lead | `lead      User?      @relation("TeamLead", fields: [leadId], references: [id], onDelete: SetNull)` | `lead               User?               @relation("TeamLead", fields: [leadId], references: [id], onDelete: Restrict)` | CORRECTED |
| Team | leadId | `leadId      BigInt?   @map("lead_id")` | `leadId      BigInt?   @map("lead_id")` | MATCH |
| Team | name | `name        String    @unique @db.VarChar(100)` | `name        String    @unique @db.VarChar(100)` | MATCH |
| Team | performanceTargets | — | `performanceTargets PerformanceTarget[]` | ADDED |
| Team | updatedAt | `updatedAt   DateTime  @updatedAt @map("updated_at")` | `updatedAt   DateTime  @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Team | userTeams | `userTeams UserTeam[]` | `userTeams          UserTeam[]` | MATCH |
| UserTeam | endedAt | — | `endedAt DateTime? @map("ended_at") @db.DateTime(3)` | ADDED |
| UserTeam | id | — | `id      BigInt    @id @default(autoincrement())` | ADDED |
| UserTeam | isPrimary | `isPrimary Boolean  @default(false) @map("is_primary")` | `isPrimary Boolean  @default(false) @map("is_primary")` | MATCH |
| UserTeam | joinedAt | `joinedAt  DateTime @default(now()) @map("joined_at")` | `joinedAt  DateTime @default(now()) @map("joined_at") @db.DateTime(3)` | CORRECTED |
| UserTeam | team | `team Team @relation(fields: [teamId], references: [id], onDelete: Cascade)` | `team    Team      @relation(fields: [teamId], references: [id], onDelete: Restrict)` | CORRECTED |
| UserTeam | teamId | `teamId    BigInt   @map("team_id")` | `teamId    BigInt   @map("team_id")` | MATCH |
| UserTeam | user | `user User @relation(fields: [userId], references: [id], onDelete: Cascade)` | `user    User      @relation(fields: [userId], references: [id], onDelete: Restrict)` | CORRECTED |
| UserTeam | userId | `userId    BigInt   @map("user_id")` | `userId    BigInt   @map("user_id")` | MATCH |
| Session | createdAt | `createdAt      DateTime  @default(now()) @map("created_at")` | `createdAt      DateTime  @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Session | expiresAt | `expiresAt      DateTime  @map("expires_at")` | `expiresAt      DateTime  @map("expires_at") @db.DateTime(3)` | CORRECTED |
| Session | id | `id             BigInt    @id @default(autoincrement())` | `id             BigInt    @id @default(autoincrement())` | MATCH |
| Session | ipAddress | `ipAddress      String?   @map("ip_address") @db.VarChar(45)` | `ipAddress      String?   @map("ip_address") @db.VarChar(45)` | MATCH |
| Session | isValid | `isValid        Boolean   @default(true) @map("is_valid")` | `isValid        Boolean   @default(true) @map("is_valid")` | MATCH |
| Session | lastActivityAt | `lastActivityAt DateTime? @map("last_activity_at")` | `lastActivityAt DateTime? @map("last_activity_at") @db.DateTime(3)` | CORRECTED |
| Session | tokenHash | `tokenHash      String    @unique @map("token_hash") @db.VarChar(255)` | `tokenHash      String    @unique @map("token_hash") @db.VarChar(255)` | MATCH |
| Session | updatedAt | `updatedAt      DateTime  @updatedAt @map("updated_at")` | `updatedAt      DateTime  @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Session | user | `user User @relation(fields: [userId], references: [id], onDelete: Cascade)` | `user User @relation(fields: [userId], references: [id], onDelete: Restrict)` | CORRECTED |
| Session | userAgent | `userAgent      String?   @map("user_agent") @db.Text` | `userAgent      String?   @map("user_agent") @db.Text` | MATCH |
| Session | userId | `userId         BigInt    @map("user_id")` | `userId         BigInt    @map("user_id")` | MATCH |
| Candidate | aiExtractions | `aiExtractions  CandidateAiExtraction[]` | `aiExtractions  CandidateAiExtraction[]` | MATCH |
| Candidate | aiMatches | `aiMatches      SubmissionAiMatch[]` | `aiMatches      SubmissionAiMatch[]` | MATCH |
| Candidate | alternatePhone | `alternatePhone         String?         @map("alternate_phone") @db.VarChar(50)` | `alternatePhone          String?         @map("alternate_phone") @db.VarChar(50)` | MATCH |
| Candidate | candidateCode | `candidateCode          String?         @unique @map("candidate_code") @db.VarChar(50)` | `candidateCode           String          @unique @map("candidate_code") @db.VarChar(50)` | CORRECTED |
| Candidate | communications | `communications Communication[]` | `communications Communication[]` | MATCH |
| Candidate | createdAt | `createdAt              DateTime        @default(now()) @map("created_at")` | `createdAt               DateTime        @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Candidate | createdBy | `createdBy      User                    @relation("CandidateCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)` | `createdBy      User                      @relation("CandidateCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)` | MATCH |
| Candidate | createdById | `createdById            BigInt          @map("created_by_id")` | `createdById             BigInt          @map("created_by_id")` | MATCH |
| Candidate | currency | `currency               String          @default("INR") @db.VarChar(10)` | `currency                String          @default("INR") @db.VarChar(10)` | MATCH |
| Candidate | currentCompany | `currentCompany         String?         @map("current_company") @db.VarChar(200)` | `currentCompany          String?         @map("current_company") @db.VarChar(200)` | MATCH |
| Candidate | currentCtc | `currentCtc             Decimal?        @map("current_ctc") @db.Decimal(12, 2)` | `currentCtc              Decimal?        @map("current_ctc") @db.Decimal(12, 2)` | MATCH |
| Candidate | currentDesignation | `currentDesignation     String?         @map("current_designation") @db.VarChar(200)` | `currentDesignation      String?         @map("current_designation") @db.VarChar(200)` | MATCH |
| Candidate | currentLocation | `currentLocation        String?         @map("current_location") @db.VarChar(150)` | `currentLocation         String?         @map("current_location") @db.VarChar(150)` | MATCH |
| Candidate | deletedAt | `deletedAt              DateTime?       @map("deleted_at")` | `deletedAt               DateTime?       @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| Candidate | education | — | `education      CandidateEducation[]` | ADDED |
| Candidate | email | `email                  String          @unique @db.VarChar(255)` | `email                   String          @unique @db.VarChar(255)` | MATCH |
| Candidate | expectedCtc | `expectedCtc            Decimal?        @map("expected_ctc") @db.Decimal(12, 2)` | `expectedCtc             Decimal?        @map("expected_ctc") @db.Decimal(12, 2)` | MATCH |
| Candidate | firstName | `firstName              String          @map("first_name") @db.VarChar(100)` | `firstName               String          @map("first_name") @db.VarChar(100)` | MATCH |
| Candidate | id | `id                     BigInt          @id @default(autoincrement())` | `id                      BigInt          @id @default(autoincrement())` | MATCH |
| Candidate | lastName | `lastName               String          @map("last_name") @db.VarChar(100)` | `lastName                String          @map("last_name") @db.VarChar(100)` | MATCH |
| Candidate | noticePeriodDays | `noticePeriodDays       Int?            @map("notice_period_days")` | `noticePeriodDays        Int?            @map("notice_period_days")` | MATCH |
| Candidate | phone | `phone                  String          @db.VarChar(50)` | `phone                   String          @db.VarChar(50)` | MATCH |
| Candidate | preferredLocation | `preferredLocation      String?         @map("preferred_location") @db.VarChar(150)` | `preferredLocation       String?         @map("preferred_location") @db.VarChar(150)` | MATCH |
| Candidate | primarySkill | `primarySkill           String?         @map("primary_skill") @db.VarChar(150)` | `primarySkill            String?         @map("primary_skill") @db.VarChar(150)` | MATCH |
| Candidate | relevantExperienceYears | `relevantExperienceYears Decimal?       @map("relevant_experience_years") @db.Decimal(4, 2)` | `relevantExperienceYears Decimal?        @map("relevant_experience_years") @db.Decimal(4, 2)` | MATCH |
| Candidate | resumes | `resumes        CandidateResume[]` | `resumes        CandidateResume[]` | MATCH |
| Candidate | searchIndex | — | `searchIndex    CandidateSearchIndex?` | ADDED |
| Candidate | skills | `skills                 Json?` | `skills         CandidateSkill[]` | CORRECTED |
| Candidate | source | `source                 String?         @db.VarChar(100)` | `source                  String?         @db.VarChar(100)` | MATCH |
| Candidate | status | `status                 CandidateStatus @default(ACTIVE)` | `status                  CandidateStatus @default(ACTIVE)` | MATCH |
| Candidate | submissions | `submissions    Submission[]` | `submissions    Submission[]` | MATCH |
| Candidate | summary | `summary                String?         @db.Text` | `summary                 String?         @db.Text` | MATCH |
| Candidate | totalExperienceYears | `totalExperienceYears   Decimal?        @map("total_experience_years") @db.Decimal(4, 2)` | `totalExperienceYears    Decimal?        @map("total_experience_years") @db.Decimal(4, 2)` | MATCH |
| Candidate | updatedAt | `updatedAt              DateTime        @updatedAt @map("updated_at")` | `updatedAt               DateTime        @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Candidate | updatedBy | `updatedBy      User?                   @relation("CandidateUpdatedBy", fields: [updatedById], references: [id], onDelete: SetNull)` | `updatedBy      User?                     @relation("CandidateUpdatedBy", fields: [updatedById], references: [id], onDelete: Restrict)` | CORRECTED |
| Candidate | updatedById | `updatedById            BigInt?         @map("updated_by_id")` | `updatedById             BigInt?         @map("updated_by_id")` | MATCH |
| Candidate | workExperience | — | `workExperience CandidateWorkExperience[]` | ADDED |
| CandidateResume | aiExtractions | `aiExtractions CandidateAiExtraction[]` | `aiExtractions CandidateAiExtraction[]` | MATCH |
| CandidateResume | aiMatches | `aiMatches     SubmissionAiMatch[]` | `aiMatches     SubmissionAiMatch[]` | MATCH |
| CandidateResume | candidate | `candidate     Candidate               @relation(fields: [candidateId], references: [id], onDelete: Cascade)` | `candidate     Candidate               @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | CORRECTED |
| CandidateResume | candidateId | `candidateId   BigInt   @map("candidate_id")` | `candidateId   BigInt   @map("candidate_id")` | MATCH |
| CandidateResume | createdAt | `createdAt     DateTime @default(now()) @map("created_at")` | `createdAt     DateTime @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| CandidateResume | extractedText | — | `extractedText String?                 @map("extracted_text") @db.LongText` | ADDED |
| CandidateResume | fileHash | `fileHash      String?  @map("file_hash") @db.VarChar(128)` | `fileHash      String?  @map("file_hash") @db.VarChar(128)` | MATCH |
| CandidateResume | fileName | `fileName      String   @map("file_name") @db.VarChar(255)` | `fileName      String   @map("file_name") @db.VarChar(255)` | MATCH |
| CandidateResume | fileSizeBytes | `fileSizeBytes BigInt   @map("file_size_bytes")` | `fileSizeBytes BigInt   @map("file_size_bytes")` | MATCH |
| CandidateResume | id | `id            BigInt   @id @default(autoincrement())` | `id            BigInt   @id @default(autoincrement())` | MATCH |
| CandidateResume | isCurrent | `isCurrent     Boolean  @default(true) @map("is_current")` | `isCurrent     Boolean  @default(true) @map("is_current")` | MATCH |
| CandidateResume | mimeType | `mimeType      String   @map("mime_type") @db.VarChar(100)` | `mimeType      String   @map("mime_type") @db.VarChar(100)` | MATCH |
| CandidateResume | snapshots | — | `snapshots SubmissionProfileSnapshot[]` | ADDED |
| CandidateResume | storageKey | `storageKey    String   @unique @map("storage_key") @db.VarChar(500)` | `storageKey    String   @unique @map("storage_key") @db.VarChar(500)` | MATCH |
| CandidateResume | submissions | `submissions   Submission[]` | `submissions   Submission[]` | MATCH |
| CandidateResume | uploadedBy | `uploadedBy    User                    @relation("ResumeUploadedBy", fields: [uploadedById], references: [id], onDelete: Restrict)` | `uploadedBy    User                    @relation("ResumeUploadedBy", fields: [uploadedById], references: [id], onDelete: Restrict)` | MATCH |
| CandidateResume | uploadedById | `uploadedById  BigInt   @map("uploaded_by_id")` | `uploadedById  BigInt   @map("uploaded_by_id")` | MATCH |
| CandidateResume | version | `version       Int      @default(0) // Starts at 0, immutable incremental version` | `version       Int      @default(0) // Starts at 0, immutable incremental version` | MATCH |
| CandidateAiExtraction | aiExecutionId | `aiExecutionId   BigInt?                  @map("ai_execution_id")` | `aiExecutionId   BigInt?                  @map("ai_execution_id")` | MATCH |
| CandidateAiExtraction | candidate | `candidate         Candidate?         @relation(fields: [candidateId], references: [id], onDelete: SetNull)` | `candidate         Candidate?         @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | CORRECTED |
| CandidateAiExtraction | candidateId | `candidateId     BigInt?                  @map("candidate_id")` | `candidateId     BigInt?                  @map("candidate_id")` | MATCH |
| CandidateAiExtraction | confidenceScore | `confidenceScore Decimal?                 @map("confidence_score") @db.Decimal(5, 2)` | `confidenceScore Decimal?                 @map("confidence_score") @db.Decimal(5, 2)` | MATCH |
| CandidateAiExtraction | createdAt | `createdAt       DateTime                 @default(now()) @map("created_at")` | `createdAt       DateTime                 @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| CandidateAiExtraction | errorMessage | — | `errorMessage      String?            @map("error_message") @db.Text` | ADDED |
| CandidateAiExtraction | id | `id              BigInt                   @id @default(autoincrement())` | `id              BigInt                   @id @default(autoincrement())` | MATCH |
| CandidateAiExtraction | parsedData | `parsedData      Json?                    @map("parsed_data")` | `parsedData      Json?                    @map("parsed_data")` | MATCH |
| CandidateAiExtraction | rawExtraction | `rawExtraction   Json                     @map("raw_extraction")` | `rawExtraction   Json?                    @map("raw_extraction")` | CORRECTED |
| CandidateAiExtraction | resume | `resume            CandidateResume    @relation(fields: [resumeId], references: [id], onDelete: Cascade)` | `resume            CandidateResume    @relation(fields: [resumeId], references: [id], onDelete: Restrict)` | CORRECTED |
| CandidateAiExtraction | resumeId | `resumeId        BigInt                   @map("resume_id") // Exact resume version reference` | `resumeId        BigInt                   @map("resume_id") // Exact resume version reference` | MATCH |
| CandidateAiExtraction | reviewNotes | `reviewNotes     String?                  @map("review_notes") @db.Text` | `reviewNotes     String?                  @map("review_notes") @db.Text` | MATCH |
| CandidateAiExtraction | reviewStatus | `reviewStatus    AiExtractionReviewStatus @default(PENDING_REVIEW) @map("review_status")` | `reviewStatus    AiExtractionReviewStatus @default(PENDING_REVIEW) @map("review_status")` | MATCH |
| CandidateAiExtraction | reviewedAt | `reviewedAt      DateTime?                @map("reviewed_at")` | `reviewedAt      DateTime?                @map("reviewed_at") @db.DateTime(3)` | CORRECTED |
| CandidateAiExtraction | reviewedBy | `reviewedBy        User?              @relation("CandidateAiExtractionReviewedBy", fields: [reviewedById], references: [id], onDelete: SetNull)` | `reviewedBy        User?              @relation("CandidateAiExtractionReviewedBy", fields: [reviewedById], references: [id], onDelete: Restrict)` | CORRECTED |
| CandidateAiExtraction | reviewedById | `reviewedById    BigInt?                  @map("reviewed_by_id")` | `reviewedById    BigInt?                  @map("reviewed_by_id")` | MATCH |
| CandidateAiExtraction | updatedAt | `updatedAt       DateTime                 @updatedAt @map("updated_at")` | `updatedAt       DateTime                 @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| CandidateAiExtraction | workflowExecution | `workflowExecution WorkflowExecution? @relation(fields: [aiExecutionId], references: [id], onDelete: SetNull)` | `workflowExecution WorkflowExecution? @relation(fields: [aiExecutionId], references: [id], onDelete: Restrict)` | CORRECTED |
| Client | code | `code        String?      @unique @db.VarChar(50)` | `code        String?      @unique @db.VarChar(50)` | MATCH |
| Client | communications | `communications            Communication[]` | `communications             Communication[]` | MATCH |
| Client | contacts | `contacts                  ClientContact[]` | `contacts                   ClientContact[]` | MATCH |
| Client | createdAt | `createdAt   DateTime     @default(now()) @map("created_at")` | `createdAt   DateTime     @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Client | createdBy | `createdBy                 User                        @relation("ClientCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)` | `createdBy                  User                        @relation("ClientCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)` | MATCH |
| Client | createdById | `createdById BigInt       @map("created_by_id")` | `createdById BigInt       @map("created_by_id")` | MATCH |
| Client | deletedAt | `deletedAt   DateTime?    @map("deleted_at")` | `deletedAt   DateTime?    @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| Client | id | `id          BigInt       @id @default(autoincrement())` | `id          BigInt       @id @default(autoincrement())` | MATCH |
| Client | industry | `industry    String?      @db.VarChar(100)` | `industry    String?      @db.VarChar(100)` | MATCH |
| Client | name | `name        String       @unique @db.VarChar(150)` | `name        String       @unique @db.VarChar(150)` | MATCH |
| Client | performanceTargets | — | `performanceTargets         PerformanceTarget[]` | ADDED |
| Client | requirements | `requirements              Requirement[]` | `requirements               Requirement[]` | MATCH |
| Client | status | `status      ClientStatus @default(ACTIVE)` | `status      ClientStatus @default(ACTIVE)` | MATCH |
| Client | submissionProfileSnapshots | `submissionProfileSnapshots SubmissionProfileSnapshot[]` | `submissionProfileSnapshots SubmissionProfileSnapshot[]` | MATCH |
| Client | tier | `tier        String?      @db.VarChar(50)` | `tier        String?      @db.VarChar(50)` | MATCH |
| Client | updatedAt | `updatedAt   DateTime     @updatedAt @map("updated_at")` | `updatedAt   DateTime     @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Client | website | `website     String?      @db.VarChar(255)` | `website     String?      @db.VarChar(255)` | MATCH |
| ClientContact | client | `client       Client        @relation(fields: [clientId], references: [id], onDelete: Cascade)` | `client       Client        @relation(fields: [clientId], references: [id], onDelete: Restrict)` | CORRECTED |
| ClientContact | clientId | `clientId    BigInt    @map("client_id")` | `clientId    BigInt    @map("client_id")` | MATCH |
| ClientContact | createdAt | `createdAt   DateTime  @default(now()) @map("created_at")` | `createdAt   DateTime  @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| ClientContact | deletedAt | `deletedAt   DateTime? @map("deleted_at")` | `deletedAt   DateTime? @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| ClientContact | designation | `designation String?   @db.VarChar(100)` | `designation String?   @db.VarChar(100)` | MATCH |
| ClientContact | email | `email       String    @db.VarChar(255)` | `email       String    @db.VarChar(255)` | MATCH |
| ClientContact | id | `id          BigInt    @id @default(autoincrement())` | `id          BigInt    @id @default(autoincrement())` | MATCH |
| ClientContact | isPrimary | `isPrimary   Boolean   @default(false) @map("is_primary")` | `isPrimary   Boolean   @default(false) @map("is_primary")` | MATCH |
| ClientContact | name | `name        String    @db.VarChar(100)` | `name        String    @db.VarChar(100)` | MATCH |
| ClientContact | phone | `phone       String?   @db.VarChar(50)` | `phone       String?   @db.VarChar(50)` | MATCH |
| ClientContact | requirements | `requirements Requirement[]` | `requirements Requirement[]` | MATCH |
| ClientContact | updatedAt | `updatedAt   DateTime  @updatedAt @map("updated_at")` | `updatedAt   DateTime  @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Requirement | aiExtractions | `aiExtractions  RequirementAiExtraction[]` | `aiExtractions       RequirementAiExtraction[]` | MATCH |
| Requirement | aiMatches | `aiMatches      SubmissionAiMatch[]` | `aiMatches           SubmissionAiMatch[]` | MATCH |
| Requirement | assignments | `assignments    RequirementAssignment[]` | `assignments         RequirementAssignment[]` | MATCH |
| Requirement | client | `client         Client                     @relation(fields: [clientId], references: [id], onDelete: Restrict)` | `client              Client                     @relation(fields: [clientId], references: [id], onDelete: Restrict)` | MATCH |
| Requirement | clientContact | `clientContact  ClientContact?             @relation(fields: [clientContactId], references: [id], onDelete: SetNull)` | `clientContact       ClientContact?             @relation(fields: [clientContactId], references: [id], onDelete: Restrict)` | CORRECTED |
| Requirement | clientContactId | `clientContactId          BigInt?             @map("client_contact_id")` | `clientContactId          BigInt?             @map("client_contact_id")` | MATCH |
| Requirement | clientId | `clientId                 BigInt              @map("client_id")` | `clientId                 BigInt              @map("client_id")` | MATCH |
| Requirement | closedAt | `closedAt                 DateTime?           @map("closed_at")` | `closedAt                 DateTime?           @map("closed_at") @db.DateTime(3)` | CORRECTED |
| Requirement | communications | `communications Communication[]` | `communications      Communication[]` | MATCH |
| Requirement | createdAt | `createdAt                DateTime            @default(now()) @map("created_at")` | `createdAt                DateTime            @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Requirement | createdBy | `createdBy      User                       @relation("RequirementCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)` | `createdBy           User                       @relation("RequirementCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)` | MATCH |
| Requirement | createdById | `createdById              BigInt              @map("created_by_id")` | `createdById              BigInt              @map("created_by_id")` | MATCH |
| Requirement | currency | `currency                 String              @default("INR") @db.VarChar(10)` | `currency                 String              @default("INR") @db.VarChar(10)` | MATCH |
| Requirement | deletedAt | `deletedAt                DateTime?           @map("deleted_at")` | `deletedAt                DateTime?           @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| Requirement | department | `department               String?             @db.VarChar(150)` | `department               String?             @db.VarChar(150)` | MATCH |
| Requirement | documents | — | `documents           RequirementDocument[]` | ADDED |
| Requirement | filledPositionCount | — | `filledPositionCount Int                        @default(0) @map("filled_position_count")` | ADDED |
| Requirement | id | `id                       BigInt              @id @default(autoincrement())` | `id                       BigInt              @id @default(autoincrement())` | MATCH |
| Requirement | jobDescriptionRaw | `jobDescriptionRaw        String?             @map("job_description_raw") @db.LongText` | `jobDescriptionRaw        String?             @map("job_description_raw") @db.LongText` | MATCH |
| Requirement | jobDescriptionStorageKey | `jobDescriptionStorageKey String?             @map("job_description_storage_key") @db.VarChar(500)` | `jobDescriptionStorageKey String?             @map("job_description_storage_key") @db.VarChar(500)` | MATCH |
| Requirement | lead | `lead           User?                      @relation("RequirementLead", fields: [leadId], references: [id], onDelete: SetNull)` | `lead                User?                      @relation("RequirementLead", fields: [leadId], references: [id], onDelete: Restrict)` | CORRECTED |
| Requirement | leadId | `leadId                   BigInt?             @map("lead_id")` | `leadId                   BigInt?             @map("lead_id")` | MATCH |
| Requirement | location | `location                 String?             @db.VarChar(200)` | `location                 String?             @db.VarChar(200)` | MATCH |
| Requirement | maxExperienceYears | `maxExperienceYears       Decimal?            @map("max_experience_years") @db.Decimal(4, 2)` | `maxExperienceYears       Decimal?            @map("max_experience_years") @db.Decimal(4, 2)` | MATCH |
| Requirement | maxSalary | `maxSalary                Decimal?            @map("max_salary") @db.Decimal(12, 2)` | `maxSalary                Decimal?            @map("max_salary") @db.Decimal(12, 2)` | MATCH |
| Requirement | minExperienceYears | `minExperienceYears       Decimal?            @map("min_experience_years") @db.Decimal(4, 2)` | `minExperienceYears       Decimal?            @map("min_experience_years") @db.Decimal(4, 2)` | MATCH |
| Requirement | minSalary | `minSalary                Decimal?            @map("min_salary") @db.Decimal(12, 2)` | `minSalary                Decimal?            @map("min_salary") @db.Decimal(12, 2)` | MATCH |
| Requirement | numberOfPositions | `numberOfPositions        Int                 @default(1) @map("number_of_positions")` | `numberOfPositions        Int                 @default(1) @map("number_of_positions")` | MATCH |
| Requirement | primarySkills | `primarySkills            Json?               @map("primary_skills")` | — | REMOVED |
| Requirement | priority | `priority                 RequirementPriority @default(MEDIUM)` | `priority                 RequirementPriority @default(MEDIUM)` | MATCH |
| Requirement | qualification | `qualification            String?             @db.VarChar(255)` | `qualification            String?             @db.VarChar(255)` | MATCH |
| Requirement | requirementCode | `requirementCode          String              @unique @map("requirement_code") @db.VarChar(30) // REQ-YYYY-DD-MM-NNNNNN` | `requirementCode          String              @unique @map("requirement_code") @db.VarChar(30) // REQ-YYYY-DD-MM-NNNNNN` | MATCH |
| Requirement | secondarySkills | `secondarySkills          Json?               @map("secondary_skills")` | — | REMOVED |
| Requirement | skills | — | `skills              RequirementSkill[]` | ADDED |
| Requirement | sources | — | `sources             RequirementSource[]` | ADDED |
| Requirement | status | `status                   RequirementStatus   @default(OPEN)` | `status                   RequirementStatus   @default(NEW)` | CORRECTED |
| Requirement | statusHistory | `statusHistory  RequirementStatusHistory[]` | `statusHistory       RequirementStatusHistory[]` | MATCH |
| Requirement | submissions | `submissions    Submission[]` | `submissions         Submission[]` | MATCH |
| Requirement | targetClosureDate | `targetClosureDate        DateTime?           @map("target_closure_date")` | `targetClosureDate        DateTime?           @map("target_closure_date") @db.DateTime(3)` | CORRECTED |
| Requirement | title | `title                    String              @db.VarChar(255)` | `title                    String              @db.VarChar(255)` | MATCH |
| Requirement | updatedAt | `updatedAt                DateTime            @updatedAt @map("updated_at")` | `updatedAt                DateTime            @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Requirement | workMode | `workMode                 WorkMode            @default(HYBRID) @map("work_mode")` | `workMode                 WorkMode            @default(HYBRID) @map("work_mode")` | MATCH |
| RequirementAssignment | assignedAt | `assignedAt     DateTime         @default(now()) @map("assigned_at")` | `assignedAt     DateTime         @default(now()) @map("assigned_at") @db.DateTime(3)` | CORRECTED |
| RequirementAssignment | assignedBy | `assignedBy   User        @relation("RequirementAssignmentAssigner", fields: [assignedById], references: [id], onDelete: Restrict)` | `assignedBy   User         @relation("RequirementAssignmentAssigner", fields: [assignedById], references: [id], onDelete: Restrict)` | MATCH |
| RequirementAssignment | assignedById | `assignedById   BigInt           @map("assigned_by_id") // Assigning user or self` | `assignedById   BigInt           @map("assigned_by_id") // Assigning user or self` | MATCH |
| RequirementAssignment | assignmentType | `assignmentType AssignmentType   @default(LEAD_ASSIGNED) @map("assignment_type")` | `assignmentType AssignmentType   @default(MANUAL) @map("assignment_type")` | CORRECTED |
| RequirementAssignment | id | `id             BigInt           @id @default(autoincrement())` | `id             BigInt           @id @default(autoincrement())` | MATCH |
| RequirementAssignment | notes | `notes          String?          @db.Text` | `notes          String?          @db.Text` | MATCH |
| RequirementAssignment | recruiter | `recruiter    User        @relation("RequirementRecruiter", fields: [userId], references: [id], onDelete: Restrict)` | `recruiter    User         @relation("RequirementRecruiter", fields: [userId], references: [id], onDelete: Restrict)` | MATCH |
| RequirementAssignment | requirement | `requirement  Requirement @relation(fields: [requirementId], references: [id], onDelete: Cascade)` | `requirement  Requirement  @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | CORRECTED |
| RequirementAssignment | requirementId | `requirementId  BigInt           @map("requirement_id")` | `requirementId  BigInt           @map("requirement_id")` | MATCH |
| RequirementAssignment | status | `status         AssignmentStatus @default(ACTIVE)` | `status         AssignmentStatus @default(ACTIVE)` | MATCH |
| RequirementAssignment | submissions | — | `submissions  Submission[]` | ADDED |
| RequirementAssignment | unassignedAt | `unassignedAt   DateTime?        @map("unassigned_at")` | `unassignedAt   DateTime?        @map("unassigned_at") @db.DateTime(3)` | CORRECTED |
| RequirementAssignment | unassignedBy | `unassignedBy User?       @relation("RequirementAssignmentUnassigner", fields: [unassignedById], references: [id], onDelete: SetNull)` | `unassignedBy User?        @relation("RequirementAssignmentUnassigner", fields: [unassignedById], references: [id], onDelete: Restrict)` | CORRECTED |
| RequirementAssignment | unassignedById | `unassignedById BigInt?          @map("unassigned_by_id")` | `unassignedById BigInt?          @map("unassigned_by_id")` | MATCH |
| RequirementAssignment | userId | `userId         BigInt           @map("user_id") // Assigned Recruiter` | `userId         BigInt           @map("user_id") // Assigned Recruiter` | MATCH |
| RequirementStatusHistory | changedAt | `changedAt     DateTime           @default(now()) @map("changed_at")` | `changedAt     DateTime           @default(now()) @map("changed_at") @db.DateTime(3)` | CORRECTED |
| RequirementStatusHistory | changedBy | `changedBy   User        @relation("RequirementStatusChanger", fields: [changedById], references: [id], onDelete: Restrict)` | `changedBy   User        @relation("RequirementStatusChanger", fields: [changedById], references: [id], onDelete: Restrict)` | MATCH |
| RequirementStatusHistory | changedById | `changedById   BigInt             @map("changed_by_id")` | `changedById   BigInt             @map("changed_by_id")` | MATCH |
| RequirementStatusHistory | fromStatus | `fromStatus    RequirementStatus? @map("from_status")` | `fromStatus    RequirementStatus? @map("from_status")` | MATCH |
| RequirementStatusHistory | id | `id            BigInt             @id @default(autoincrement())` | `id            BigInt             @id @default(autoincrement())` | MATCH |
| RequirementStatusHistory | reason | `reason        String?            @db.Text` | `reason        String?            @db.Text` | MATCH |
| RequirementStatusHistory | requirement | `requirement Requirement @relation(fields: [requirementId], references: [id], onDelete: Cascade)` | `requirement Requirement @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | CORRECTED |
| RequirementStatusHistory | requirementId | `requirementId BigInt             @map("requirement_id")` | `requirementId BigInt             @map("requirement_id")` | MATCH |
| RequirementStatusHistory | toStatus | `toStatus      RequirementStatus  @map("to_status")` | `toStatus      RequirementStatus  @map("to_status")` | MATCH |
| RequirementAiExtraction | aiExecutionId | `aiExecutionId       BigInt?   @map("ai_execution_id")` | `aiExecutionId       BigInt?   @map("ai_execution_id")` | MATCH |
| RequirementAiExtraction | appliedAt | `appliedAt           DateTime? @map("applied_at")` | `appliedAt           DateTime? @map("applied_at") @db.DateTime(3)` | CORRECTED |
| RequirementAiExtraction | appliedBy | `appliedBy         User?              @relation("RequirementAiAppliedBy", fields: [appliedById], references: [id], onDelete: SetNull)` | `appliedBy         User?                @relation("RequirementAiAppliedBy", fields: [appliedById], references: [id], onDelete: Restrict)` | CORRECTED |
| RequirementAiExtraction | appliedById | `appliedById         BigInt?   @map("applied_by_id")` | `appliedById         BigInt?   @map("applied_by_id")` | MATCH |
| RequirementAiExtraction | appliedValues | — | `appliedValues     Json?                @map("applied_values")` | ADDED |
| RequirementAiExtraction | createdAt | `createdAt           DateTime  @default(now()) @map("created_at")` | `createdAt           DateTime  @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| RequirementAiExtraction | document | — | `document          RequirementDocument? @relation(fields: [documentId], references: [id], onDelete: Restrict)` | ADDED |
| RequirementAiExtraction | documentId | — | `documentId        BigInt?              @map("document_id")` | ADDED |
| RequirementAiExtraction | errorMessage | — | `errorMessage      String?              @map("error_message") @db.Text` | ADDED |
| RequirementAiExtraction | extractedDetails | `extractedDetails    Json?     @map("extracted_details")` | `extractedDetails    Json?     @map("extracted_details")` | MATCH |
| RequirementAiExtraction | extractedExperience | `extractedExperience Json?     @map("extracted_experience")` | `extractedExperience Json?     @map("extracted_experience")` | MATCH |
| RequirementAiExtraction | extractedSalary | `extractedSalary     Json?     @map("extracted_salary")` | `extractedSalary     Json?     @map("extracted_salary")` | MATCH |
| RequirementAiExtraction | extractedSkills | `extractedSkills     Json?     @map("extracted_skills")` | `extractedSkills     Json?     @map("extracted_skills")` | MATCH |
| RequirementAiExtraction | id | `id                  BigInt    @id @default(autoincrement())` | `id                  BigInt    @id @default(autoincrement())` | MATCH |
| RequirementAiExtraction | isAutoApplied | `isAutoApplied       Boolean   @default(false) @map("is_auto_applied")` | `isAutoApplied       Boolean   @default(false) @map("is_auto_applied")` | MATCH |
| RequirementAiExtraction | rawExtraction | `rawExtraction       Json      @map("raw_extraction")` | `rawExtraction       Json?     @map("raw_extraction")` | CORRECTED |
| RequirementAiExtraction | requirement | `requirement       Requirement        @relation(fields: [requirementId], references: [id], onDelete: Cascade)` | `requirement       Requirement          @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | CORRECTED |
| RequirementAiExtraction | requirementId | `requirementId       BigInt    @map("requirement_id")` | `requirementId       BigInt    @map("requirement_id")` | MATCH |
| RequirementAiExtraction | source | — | `source            RequirementSource?   @relation(fields: [sourceId], references: [id], onDelete: Restrict)` | ADDED |
| RequirementAiExtraction | sourceId | — | `sourceId          BigInt?              @map("source_id")` | ADDED |
| RequirementAiExtraction | updatedAt | `updatedAt           DateTime  @updatedAt @map("updated_at")` | `updatedAt           DateTime  @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| RequirementAiExtraction | workflowExecution | `workflowExecution WorkflowExecution? @relation(fields: [aiExecutionId], references: [id], onDelete: SetNull)` | `workflowExecution WorkflowExecution?   @relation(fields: [aiExecutionId], references: [id], onDelete: Restrict)` | CORRECTED |
| Submission | aiMatches | `aiMatches           SubmissionAiMatch[]` | `aiMatches           SubmissionAiMatch[]` | MATCH |
| Submission | assignment | — | `assignment          RequirementAssignment?      @relation(fields: [assignmentId], references: [id], onDelete: Restrict)` | ADDED |
| Submission | assignmentId | — | `assignmentId        BigInt?                     @map("assignment_id")` | ADDED |
| Submission | candidate | `candidate           Candidate                   @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | `candidate           Candidate                   @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | MATCH |
| Submission | candidateId | `candidateId           BigInt           @map("candidate_id")` | `candidateId           BigInt           @map("candidate_id")` | MATCH |
| Submission | clientFeedback | `clientFeedback        String?          @map("client_feedback") @db.Text` | `clientFeedback        String?          @map("client_feedback") @db.Text` | MATCH |
| Submission | clientRejectedAt | `clientRejectedAt      DateTime?        @map("client_rejected_at")` | `clientRejectedAt      DateTime?        @map("client_rejected_at") @db.DateTime(3)` | CORRECTED |
| Submission | clientRejectionReason | `clientRejectionReason String?          @map("client_rejection_reason") @db.Text` | `clientRejectionReason String?          @map("client_rejection_reason") @db.Text` | MATCH |
| Submission | communications | `communications      Communication[]` | `communications      Communication[]` | MATCH |
| Submission | createdAt | `createdAt             DateTime         @default(now()) @map("created_at")` | `createdAt             DateTime         @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Submission | currency | `currency              String           @default("INR") @db.VarChar(10)` | `currency              String           @default("INR") @db.VarChar(10)` | MATCH |
| Submission | currentRound | `currentRound          Int              @default(0) @map("current_round")` | `currentRound          Int              @default(0) @map("current_round")` | MATCH |
| Submission | deletedAt | `deletedAt             DateTime?        @map("deleted_at")` | `deletedAt             DateTime?        @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| Submission | id | `id                    BigInt           @id @default(autoincrement())` | `id                    BigInt           @id @default(autoincrement())` | MATCH |
| Submission | interviews | `interviews          InterviewRound[]` | `interviews          InterviewRound[]` | MATCH |
| Submission | lastResubmittedAt | — | `lastResubmittedAt   DateTime?                   @map("last_resubmitted_at") @db.DateTime(3)` | ADDED |
| Submission | leadReviewNotes | `leadReviewNotes       String?          @map("lead_review_notes") @db.Text` | `leadReviewNotes       String?          @map("lead_review_notes") @db.Text` | MATCH |
| Submission | leadReviewedAt | `leadReviewedAt        DateTime?        @map("lead_reviewed_at")` | `leadReviewedAt        DateTime?        @map("lead_reviewed_at") @db.DateTime(3)` | CORRECTED |
| Submission | leadReviewedBy | `leadReviewedBy      User?                       @relation("SubmissionLeadReviewedBy", fields: [leadReviewedById], references: [id], onDelete: SetNull)` | `leadReviewedBy      User?                       @relation("SubmissionLeadReviewedBy", fields: [leadReviewedById], references: [id], onDelete: Restrict)` | CORRECTED |
| Submission | leadReviewedById | `leadReviewedById      BigInt?          @map("lead_reviewed_by_id")` | `leadReviewedById      BigInt?          @map("lead_reviewed_by_id")` | MATCH |
| Submission | offers | `offers              Offer[]` | `offers              Offer[]` | MATCH |
| Submission | proposedBillRate | `proposedBillRate      Decimal?         @map("proposed_bill_rate") @db.Decimal(12, 2)` | `proposedBillRate      Decimal?         @map("proposed_bill_rate") @db.Decimal(12, 2)` | MATCH |
| Submission | proposedPayRate | `proposedPayRate       Decimal?         @map("proposed_pay_rate") @db.Decimal(12, 2)` | `proposedPayRate       Decimal?         @map("proposed_pay_rate") @db.Decimal(12, 2)` | MATCH |
| Submission | recruiter | `recruiter           User                        @relation("SubmissionRecruiter", fields: [recruiterId], references: [id], onDelete: Restrict)` | `recruiter           User                        @relation("SubmissionRecruiter", fields: [recruiterId], references: [id], onDelete: Restrict)` | MATCH |
| Submission | recruiterId | `recruiterId           BigInt           @map("recruiter_id")` | `recruiterId           BigInt           @map("recruiter_id")` | MATCH |
| Submission | requirement | `requirement         Requirement                 @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | `requirement         Requirement                 @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | MATCH |
| Submission | requirementId | `requirementId         BigInt           @map("requirement_id")` | `requirementId         BigInt           @map("requirement_id")` | MATCH |
| Submission | resubmissionCount | — | `resubmissionCount   Int                         @default(0) @map("resubmission_count")` | ADDED |
| Submission | resume | `resume              CandidateResume             @relation(fields: [resumeId], references: [id], onDelete: Restrict)` | `resume              CandidateResume             @relation(fields: [resumeId, candidateId], references: [id, candidateId], onDelete: Restrict)` | CORRECTED |
| Submission | resumeId | `resumeId              BigInt           @map("resume_id") // Exact resume version used` | `resumeId              BigInt           @map("resume_id") // Exact resume version used` | MATCH |
| Submission | snapshots | `snapshots           SubmissionProfileSnapshot[]` | `snapshots           SubmissionProfileSnapshot[]` | MATCH |
| Submission | status | `status                SubmissionStatus @default(DRAFT)` | `status                SubmissionStatus @default(DRAFT)` | MATCH |
| Submission | statusHistory | `statusHistory       SubmissionStatusHistory[]` | `statusHistory       SubmissionStatusHistory[]` | MATCH |
| Submission | submittedToClientAt | `submittedToClientAt   DateTime?        @map("submitted_to_client_at")` | `submittedToClientAt   DateTime?        @map("submitted_to_client_at") @db.DateTime(3)` | CORRECTED |
| Submission | submittedToClientBy | `submittedToClientBy User?                       @relation("SubmissionClientSubmittedBy", fields: [submittedToClientById], references: [id], onDelete: SetNull)` | `submittedToClientBy User?                       @relation("SubmissionClientSubmittedBy", fields: [submittedToClientById], references: [id], onDelete: Restrict)` | CORRECTED |
| Submission | submittedToClientById | `submittedToClientById BigInt?          @map("submitted_to_client_by_id")` | `submittedToClientById BigInt?          @map("submitted_to_client_by_id")` | MATCH |
| Submission | updatedAt | `updatedAt             DateTime         @updatedAt @map("updated_at")` | `updatedAt             DateTime         @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| SubmissionProfileSnapshot | candidateSnapshotData | `candidateSnapshotData Json    @map("candidate_snapshot_data")` | `candidateSnapshotData Json     @map("candidate_snapshot_data")` | MATCH |
| SubmissionProfileSnapshot | id | `id                   BigInt   @id @default(autoincrement())` | `id                    BigInt   @id @default(autoincrement())` | MATCH |
| SubmissionProfileSnapshot | resume | — | `resume       CandidateResume @relation(fields: [resumeId], references: [id], onDelete: Restrict)` | ADDED |
| SubmissionProfileSnapshot | resumeId | — | `resumeId     BigInt          @map("resume_id")` | ADDED |
| SubmissionProfileSnapshot | resumeVersion | `resumeVersion        Int      @map("resume_version")` | `resumeVersion         Int      @map("resume_version")` | MATCH |
| SubmissionProfileSnapshot | sentAt | `sentAt               DateTime @default(now()) @map("sent_at")` | `sentAt                DateTime @default(now()) @map("sent_at") @db.DateTime(3)` | CORRECTED |
| SubmissionProfileSnapshot | sentBy | `sentBy       User       @relation("SnapshotSentBy", fields: [sentById], references: [id], onDelete: Restrict)` | `sentBy       User            @relation("SnapshotSentBy", fields: [sentById], references: [id], onDelete: Restrict)` | MATCH |
| SubmissionProfileSnapshot | sentById | `sentById             BigInt   @map("sent_by_id")` | `sentById              BigInt   @map("sent_by_id")` | MATCH |
| SubmissionProfileSnapshot | sentToClient | `sentToClient Client     @relation(fields: [sentToClientId], references: [id], onDelete: Restrict)` | `sentToClient Client          @relation(fields: [sentToClientId], references: [id], onDelete: Restrict)` | MATCH |
| SubmissionProfileSnapshot | sentToClientId | `sentToClientId       BigInt   @map("sent_to_client_id")` | `sentToClientId        BigInt   @map("sent_to_client_id")` | MATCH |
| SubmissionProfileSnapshot | snapshotVersion | `snapshotVersion      Int      @default(1) @map("snapshot_version")` | `snapshotVersion       Int      @default(1) @map("snapshot_version")` | MATCH |
| SubmissionProfileSnapshot | submission | `submission   Submission @relation(fields: [submissionId], references: [id], onDelete: Cascade)` | `submission   Submission      @relation(fields: [submissionId], references: [id], onDelete: Restrict)` | CORRECTED |
| SubmissionProfileSnapshot | submissionId | `submissionId         BigInt   @map("submission_id")` | `submissionId          BigInt   @map("submission_id")` | MATCH |
| SubmissionAiMatch | aiExecutionId | `aiExecutionId   BigInt?  @map("ai_execution_id")` | `aiExecutionId   BigInt?  @map("ai_execution_id")` | MATCH |
| SubmissionAiMatch | candidate | `candidate         Candidate          @relation(fields: [candidateId], references: [id], onDelete: Cascade)` | `candidate         Candidate          @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | CORRECTED |
| SubmissionAiMatch | candidateId | `candidateId     BigInt   @map("candidate_id")` | `candidateId     BigInt   @map("candidate_id")` | MATCH |
| SubmissionAiMatch | domainScore | `domainScore     Decimal? @map("domain_score") @db.Decimal(5, 2)` | `domainScore     Decimal? @map("domain_score") @db.Decimal(5, 2)` | MATCH |
| SubmissionAiMatch | evaluatedAt | `evaluatedAt     DateTime @default(now()) @map("evaluated_at")` | `evaluatedAt     DateTime @default(now()) @map("evaluated_at") @db.DateTime(3)` | CORRECTED |
| SubmissionAiMatch | experienceScore | `experienceScore Decimal? @map("experience_score") @db.Decimal(5, 2)` | `experienceScore Decimal? @map("experience_score") @db.Decimal(5, 2)` | MATCH |
| SubmissionAiMatch | id | `id              BigInt   @id @default(autoincrement())` | `id              BigInt   @id @default(autoincrement())` | MATCH |
| SubmissionAiMatch | matchingDetails | `matchingDetails Json     @map("matching_details")` | `matchingDetails Json     @map("matching_details")` | MATCH |
| SubmissionAiMatch | overallScore | `overallScore    Decimal  @map("overall_score") @db.Decimal(5, 2)` | `overallScore    Decimal  @map("overall_score") @db.Decimal(5, 2)` | MATCH |
| SubmissionAiMatch | requirement | `requirement       Requirement        @relation(fields: [requirementId], references: [id], onDelete: Cascade)` | `requirement       Requirement        @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | CORRECTED |
| SubmissionAiMatch | requirementId | `requirementId   BigInt   @map("requirement_id")` | `requirementId   BigInt   @map("requirement_id")` | MATCH |
| SubmissionAiMatch | resume | `resume            CandidateResume    @relation(fields: [resumeId], references: [id], onDelete: Cascade)` | `resume            CandidateResume    @relation(fields: [resumeId, candidateId], references: [id, candidateId], onDelete: Restrict)` | CORRECTED |
| SubmissionAiMatch | resumeId | `resumeId        BigInt   @map("resume_id") // Exact resume version used` | `resumeId        BigInt   @map("resume_id") // Exact resume version used` | MATCH |
| SubmissionAiMatch | skillsScore | `skillsScore     Decimal? @map("skills_score") @db.Decimal(5, 2)` | `skillsScore     Decimal? @map("skills_score") @db.Decimal(5, 2)` | MATCH |
| SubmissionAiMatch | submission | `submission        Submission?        @relation(fields: [submissionId], references: [id], onDelete: SetNull)` | `submission        Submission?        @relation(fields: [submissionId], references: [id], onDelete: Restrict)` | CORRECTED |
| SubmissionAiMatch | submissionId | `submissionId    BigInt?  @map("submission_id")` | `submissionId    BigInt?  @map("submission_id")` | MATCH |
| SubmissionAiMatch | workflowExecution | `workflowExecution WorkflowExecution? @relation(fields: [aiExecutionId], references: [id], onDelete: SetNull)` | `workflowExecution WorkflowExecution? @relation(fields: [aiExecutionId], references: [id], onDelete: Restrict)` | CORRECTED |
| SubmissionStatusHistory | changedAt | `changedAt    DateTime          @default(now()) @map("changed_at")` | `changedAt    DateTime          @default(now()) @map("changed_at") @db.DateTime(3)` | CORRECTED |
| SubmissionStatusHistory | changedBy | `changedBy  User       @relation("SubmissionStatusChanger", fields: [changedById], references: [id], onDelete: Restrict)` | `changedBy  User       @relation("SubmissionStatusChanger", fields: [changedById], references: [id], onDelete: Restrict)` | MATCH |
| SubmissionStatusHistory | changedById | `changedById  BigInt            @map("changed_by_id")` | `changedById  BigInt            @map("changed_by_id")` | MATCH |
| SubmissionStatusHistory | fromStatus | `fromStatus   SubmissionStatus? @map("from_status")` | `fromStatus   SubmissionStatus? @map("from_status")` | MATCH |
| SubmissionStatusHistory | id | `id           BigInt            @id @default(autoincrement())` | `id           BigInt            @id @default(autoincrement())` | MATCH |
| SubmissionStatusHistory | notes | `notes        String?           @db.Text` | `notes        String?           @db.Text` | MATCH |
| SubmissionStatusHistory | submission | `submission Submission @relation(fields: [submissionId], references: [id], onDelete: Cascade)` | `submission Submission @relation(fields: [submissionId], references: [id], onDelete: Restrict)` | CORRECTED |
| SubmissionStatusHistory | submissionId | `submissionId BigInt            @map("submission_id")` | `submissionId BigInt            @map("submission_id")` | MATCH |
| SubmissionStatusHistory | toStatus | `toStatus     SubmissionStatus  @map("to_status")` | `toStatus     SubmissionStatus  @map("to_status")` | MATCH |
| InterviewRound | cancelledAt | `cancelledAt      DateTime?          @map("cancelled_at")` | `cancelledAt       DateTime?          @map("cancelled_at") @db.DateTime(3)` | CORRECTED |
| InterviewRound | cancelledBy | `cancelledBy    User?            @relation("InterviewCancelledBy", fields: [cancelledById], references: [id], onDelete: SetNull)` | `cancelledBy     User?                      @relation("InterviewCancelledBy", fields: [cancelledById], references: [id], onDelete: Restrict)` | CORRECTED |
| InterviewRound | cancelledById | `cancelledById    BigInt?            @map("cancelled_by_id")` | `cancelledById     BigInt?            @map("cancelled_by_id")` | MATCH |
| InterviewRound | cancelledReason | `cancelledReason  String?            @map("cancelled_reason") @db.Text` | `cancelledReason   String?            @map("cancelled_reason") @db.Text` | MATCH |
| InterviewRound | createdAt | `createdAt        DateTime           @default(now()) @map("created_at")` | `createdAt         DateTime           @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| InterviewRound | deletedAt | `deletedAt        DateTime?          @map("deleted_at")` | `deletedAt         DateTime?          @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| InterviewRound | durationMinutes | `durationMinutes  Int?               @default(60) @map("duration_minutes")` | `durationMinutes   Int?               @default(60) @map("duration_minutes")` | MATCH |
| InterviewRound | feedback | — | `feedback        InterviewFeedback[]` | ADDED |
| InterviewRound | feedbackNotes | `feedbackNotes    String?            @map("feedback_notes") @db.Text // Mandatory for Fail outcome` | — | REMOVED |
| InterviewRound | feedbackScore | `feedbackScore    Decimal?           @map("feedback_score") @db.Decimal(4, 2)` | — | REMOVED |
| InterviewRound | id | `id               BigInt             @id @default(autoincrement())` | `id                BigInt             @id @default(autoincrement())` | MATCH |
| InterviewRound | interviewerEmails | `interviewerEmails String?           @map("interviewer_emails") @db.VarChar(500)` | `interviewerEmails String?            @map("interviewer_emails") @db.VarChar(500)` | MATCH |
| InterviewRound | interviewerNames | `interviewerNames String?            @map("interviewer_names") @db.VarChar(255)` | `interviewerNames  String?            @map("interviewer_names") @db.VarChar(255)` | MATCH |
| InterviewRound | isActive | `isActive         Boolean            @default(true) @map("is_active") // Only one active round per submission` | `isActive          Boolean            @default(true) @map("is_active") // Only one active round per submission` | MATCH |
| InterviewRound | isReplacement | `isReplacement    Boolean            @default(false) @map("is_replacement")` | `isReplacement     Boolean            @default(false) @map("is_replacement")` | MATCH |
| InterviewRound | meetingLink | `meetingLink      String?            @map("meeting_link") @db.VarChar(500)` | `meetingLink       String?            @map("meeting_link") @db.VarChar(500)` | MATCH |
| InterviewRound | outcome | `outcome          InterviewOutcome?` | — | REMOVED |
| InterviewRound | replacedRound | `replacedRound  InterviewRound?  @relation("ReplacementInterviewRound", fields: [replacedRoundId], references: [id], onDelete: SetNull)` | `replacedRound   InterviewRound?            @relation("ReplacementInterviewRound", fields: [replacedRoundId], references: [id], onDelete: Restrict)` | CORRECTED |
| InterviewRound | replacedRoundId | `replacedRoundId  BigInt?            @map("replaced_round_id")` | `replacedRoundId   BigInt?            @map("replaced_round_id")` | MATCH |
| InterviewRound | replacements | `replacements   InterviewRound[] @relation("ReplacementInterviewRound")` | `replacements    InterviewRound[]           @relation("ReplacementInterviewRound")` | MATCH |
| InterviewRound | roundNumber | `roundNumber      Int                @map("round_number")` | `roundNumber       Int                @map("round_number")` | MATCH |
| InterviewRound | roundType | `roundType        InterviewRoundType @default(TECHNICAL_L1) @map("round_type")` | `roundType         InterviewRoundType @default(L1) @map("round_type")` | CORRECTED |
| InterviewRound | scheduleHistory | — | `scheduleHistory InterviewScheduleHistory[]` | ADDED |
| InterviewRound | scheduledAt | `scheduledAt      DateTime           @map("scheduled_at")` | `scheduledAt       DateTime           @map("scheduled_at") @db.DateTime(3)` | CORRECTED |
| InterviewRound | scheduledBy | `scheduledBy    User             @relation("InterviewScheduledBy", fields: [scheduledById], references: [id], onDelete: Restrict)` | `scheduledBy     User                       @relation("InterviewScheduledBy", fields: [scheduledById], references: [id], onDelete: Restrict)` | MATCH |
| InterviewRound | scheduledById | `scheduledById    BigInt             @map("scheduled_by_id")` | `scheduledById     BigInt             @map("scheduled_by_id")` | MATCH |
| InterviewRound | status | `status           InterviewStatus    @default(SCHEDULED)` | `status            InterviewStatus    @default(SCHEDULED)` | MATCH |
| InterviewRound | submission | `submission     Submission       @relation(fields: [submissionId], references: [id], onDelete: Restrict)` | `submission      Submission                 @relation(fields: [submissionId], references: [id], onDelete: Restrict)` | MATCH |
| InterviewRound | submissionId | `submissionId     BigInt             @map("submission_id")` | `submissionId      BigInt             @map("submission_id")` | MATCH |
| InterviewRound | updatedAt | `updatedAt        DateTime           @updatedAt @map("updated_at")` | `updatedAt         DateTime           @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Offer | acceptedAt | `acceptedAt            DateTime?   @map("accepted_at")` | `acceptedAt            DateTime?   @map("accepted_at") @db.DateTime(3)` | CORRECTED |
| Offer | actualJoiningDate | `actualJoiningDate     DateTime?   @map("actual_joining_date")` | `actualJoiningDate     DateTime?   @map("actual_joining_date") @db.DateTime(3)` | CORRECTED |
| Offer | baseSalary | `baseSalary            Decimal     @map("base_salary") @db.Decimal(12, 2)` | `baseSalary            Decimal     @map("base_salary") @db.Decimal(12, 2)` | MATCH |
| Offer | communications | — | `communications    Communication[]` | ADDED |
| Offer | createdAt | `createdAt             DateTime    @default(now()) @map("created_at")` | `createdAt             DateTime    @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Offer | createdBy | `createdBy         User                  @relation("OfferCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)` | `createdBy         User                  @relation("OfferCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)` | MATCH |
| Offer | createdById | `createdById           BigInt      @map("created_by_id")` | `createdById           BigInt      @map("created_by_id")` | MATCH |
| Offer | currency | `currency              String      @default("INR") @db.VarChar(10)` | `currency              String      @default("INR") @db.VarChar(10)` | MATCH |
| Offer | declineReason | `declineReason         String?     @map("decline_reason") @db.Text` | `declineReason         String?     @map("decline_reason") @db.Text` | MATCH |
| Offer | declinedAt | `declinedAt            DateTime?   @map("declined_at")` | `declinedAt            DateTime?   @map("declined_at") @db.DateTime(3)` | CORRECTED |
| Offer | deletedAt | `deletedAt             DateTime?   @map("deleted_at")` | `deletedAt             DateTime?   @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| Offer | documents | — | `documents         OfferDocument[]` | ADDED |
| Offer | id | `id                    BigInt      @id @default(autoincrement())` | `id                    BigInt      @id @default(autoincrement())` | MATCH |
| Offer | isCurrent | `isCurrent             Boolean     @default(true) @map("is_current") // Only one current offer per submission` | `isCurrent             Boolean     @default(true) @map("is_current") // Only one current offer per submission` | MATCH |
| Offer | joiningDate | `joiningDate           DateTime    @map("joining_date")` | `joiningDate           DateTime    @map("joining_date") @db.DateTime(3)` | CORRECTED |
| Offer | notes | `notes                 String?     @db.Text` | `notes                 String?     @db.Text` | MATCH |
| Offer | offerCode | `offerCode             String?     @unique @map("offer_code") @db.VarChar(50)` | `offerCode             String?     @unique @map("offer_code") @db.VarChar(50)` | MATCH |
| Offer | offerDate | `offerDate             DateTime    @default(now()) @map("offer_date")` | `offerDate             DateTime    @default(now()) @map("offer_date") @db.DateTime(3)` | CORRECTED |
| Offer | offerLetterStorageKey | `offerLetterStorageKey String?     @map("offer_letter_storage_key") @db.VarChar(500)` | `offerLetterStorageKey String?     @map("offer_letter_storage_key") @db.VarChar(500)` | MATCH |
| Offer | offeredDesignation | `offeredDesignation    String      @map("offered_designation") @db.VarChar(200)` | `offeredDesignation    String      @map("offered_designation") @db.VarChar(200)` | MATCH |
| Offer | offeredLocation | `offeredLocation       String?     @map("offered_location") @db.VarChar(200)` | `offeredLocation       String?     @map("offered_location") @db.VarChar(200)` | MATCH |
| Offer | outcomeHistory | `outcomeHistory    OfferOutcomeHistory[]` | `outcomeHistory    OfferOutcomeHistory[]` | MATCH |
| Offer | replacedOffer | `replacedOffer     Offer?                @relation("ReplacementOffer", fields: [replacedOfferId], references: [id], onDelete: SetNull)` | `replacedOffer     Offer?                @relation("ReplacementOffer", fields: [replacedOfferId], references: [id], onDelete: Restrict)` | CORRECTED |
| Offer | replacedOfferId | `replacedOfferId       BigInt?     @map("replaced_offer_id")` | `replacedOfferId       BigInt?     @map("replaced_offer_id")` | MATCH |
| Offer | replacementOffers | `replacementOffers Offer[]               @relation("ReplacementOffer")` | `replacementOffers Offer[]               @relation("ReplacementOffer")` | MATCH |
| Offer | status | `status                OfferStatus @default(DRAFT)` | `status                OfferStatus @default(DRAFT)` | MATCH |
| Offer | submission | `submission        Submission            @relation(fields: [submissionId], references: [id], onDelete: Restrict)` | `submission        Submission            @relation(fields: [submissionId], references: [id], onDelete: Restrict)` | MATCH |
| Offer | submissionId | `submissionId          BigInt      @map("submission_id")` | `submissionId          BigInt      @map("submission_id")` | MATCH |
| Offer | totalCtc | `totalCtc              Decimal     @map("total_ctc") @db.Decimal(12, 2)` | `totalCtc              Decimal     @map("total_ctc") @db.Decimal(12, 2)` | MATCH |
| Offer | updatedAt | `updatedAt             DateTime    @updatedAt @map("updated_at")` | `updatedAt             DateTime    @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Offer | updatedBy | `updatedBy         User?                 @relation("OfferUpdatedBy", fields: [updatedById], references: [id], onDelete: SetNull)` | `updatedBy         User?                 @relation("OfferUpdatedBy", fields: [updatedById], references: [id], onDelete: Restrict)` | CORRECTED |
| Offer | updatedById | `updatedById           BigInt?     @map("updated_by_id")` | `updatedById           BigInt?     @map("updated_by_id")` | MATCH |
| Offer | validityDate | `validityDate          DateTime    @map("validity_date") // Must be on or before joining date` | `validityDate          DateTime    @map("validity_date") @db.DateTime(3) // Must be on or before joining date` | CORRECTED |
| Offer | variableBonus | `variableBonus         Decimal?    @map("variable_bonus") @db.Decimal(12, 2)` | `variableBonus         Decimal?    @map("variable_bonus") @db.Decimal(12, 2)` | MATCH |
| Offer | version | `version               Int         @default(1) // Replacement offers create new version records` | `version               Int         @default(1) // Replacement offers create new version records` | MATCH |
| OfferOutcomeHistory | eventDate | `eventDate    DateTime     @default(now()) @map("event_date")` | `eventDate    DateTime     @default(now()) @map("event_date") @db.DateTime(3)` | CORRECTED |
| OfferOutcomeHistory | fromStatus | `fromStatus   OfferStatus? @map("from_status")` | `fromStatus   OfferStatus? @map("from_status")` | MATCH |
| OfferOutcomeHistory | id | `id           BigInt       @id @default(autoincrement())` | `id           BigInt       @id @default(autoincrement())` | MATCH |
| OfferOutcomeHistory | metadata | `metadata     Json?` | `metadata     Json?` | MATCH |
| OfferOutcomeHistory | offer | `offer      Offer @relation(fields: [offerId], references: [id], onDelete: Cascade)` | `offer      Offer @relation(fields: [offerId], references: [id], onDelete: Restrict)` | CORRECTED |
| OfferOutcomeHistory | offerId | `offerId      BigInt       @map("offer_id")` | `offerId      BigInt       @map("offer_id")` | MATCH |
| OfferOutcomeHistory | reason | `reason       String?      @db.Text` | `reason       String?      @db.Text` | MATCH |
| OfferOutcomeHistory | recordedBy | `recordedBy User  @relation("OfferOutcomeRecordedBy", fields: [recordedById], references: [id], onDelete: Restrict)` | `recordedBy User  @relation("OfferOutcomeRecordedBy", fields: [recordedById], references: [id], onDelete: Restrict)` | MATCH |
| OfferOutcomeHistory | recordedById | `recordedById BigInt       @map("recorded_by_id")` | `recordedById BigInt       @map("recorded_by_id")` | MATCH |
| OfferOutcomeHistory | toStatus | `toStatus     OfferStatus  @map("to_status")` | `toStatus     OfferStatus  @map("to_status")` | MATCH |
| Communication | attachments | — | `attachments CommunicationAttachment[]` | ADDED |
| Communication | attachmentsMetadata | `attachmentsMetadata Json?                  @map("attachments_metadata")` | — | REMOVED |
| Communication | attempts | `attempts     CommunicationAttempt[]` | `attempts    CommunicationAttempt[]` | MATCH |
| Communication | bodyHtml | `bodyHtml            String?                @map("body_html") @db.LongText` | `bodyHtml       String?                @map("body_html") @db.LongText` | MATCH |
| Communication | bodyText | `bodyText            String?                @map("body_text") @db.LongText` | `bodyText       String?                @map("body_text") @db.LongText` | MATCH |
| Communication | candidate | `candidate    Candidate?             @relation(fields: [candidateId], references: [id], onDelete: SetNull)` | `candidate   Candidate?                @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | CORRECTED |
| Communication | candidateId | `candidateId         BigInt?                @map("candidate_id")` | `candidateId    BigInt?                @map("candidate_id")` | MATCH |
| Communication | channel | `channel             CommunicationChannel   @default(EMAIL)` | `channel        CommunicationChannel   @default(EMAIL)` | MATCH |
| Communication | client | `client       Client?                @relation(fields: [clientId], references: [id], onDelete: SetNull)` | `client      Client?                   @relation(fields: [clientId], references: [id], onDelete: Restrict)` | CORRECTED |
| Communication | clientId | `clientId            BigInt?                @map("client_id")` | `clientId       BigInt?                @map("client_id")` | MATCH |
| Communication | conversationId | `conversationId      String?                @map("conversation_id") @db.VarChar(255)` | `conversationId String?                @map("conversation_id") @db.VarChar(255)` | MATCH |
| Communication | createdAt | `createdAt           DateTime               @default(now()) @map("created_at")` | `createdAt      DateTime               @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Communication | deletedAt | `deletedAt           DateTime?              @map("deleted_at")` | `deletedAt      DateTime?              @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| Communication | direction | `direction           CommunicationDirection` | `direction      CommunicationDirection` | MATCH |
| Communication | hasAttachments | `hasAttachments      Boolean                @default(false) @map("has_attachments")` | `hasAttachments Boolean                @default(false) @map("has_attachments")` | MATCH |
| Communication | id | `id                  BigInt                 @id @default(autoincrement())` | `id             BigInt                 @id @default(autoincrement())` | MATCH |
| Communication | messageId | `messageId           String?                @map("message_id") @db.VarChar(255)` | `messageId      String?                @map("message_id") @db.VarChar(255)` | MATCH |
| Communication | offer | — | `offer       Offer?                    @relation(fields: [offerId], references: [id], onDelete: Restrict)` | ADDED |
| Communication | offerId | — | `offerId     BigInt?                   @map("offer_id")` | ADDED |
| Communication | provider | `provider            CommunicationProvider  @default(MICROSOFT_GRAPH)` | `provider       CommunicationProvider  @default(MICROSOFT_GRAPH)` | MATCH |
| Communication | receivedAt | `receivedAt          DateTime?              @map("received_at")` | `receivedAt     DateTime?              @map("received_at") @db.DateTime(3)` | CORRECTED |
| Communication | recipientBcc | `recipientBcc        Json?                  @map("recipient_bcc") // Array of BCC recipient strings/objects` | — | REMOVED |
| Communication | recipientCc | `recipientCc         Json?                  @map("recipient_cc") // Array of CC recipient strings/objects` | — | REMOVED |
| Communication | recipientTo | `recipientTo         Json                   @map("recipient_to") // Array of TO recipient strings/objects` | — | REMOVED |
| Communication | recipients | — | `recipients  CommunicationRecipient[]` | ADDED |
| Communication | requirement | `requirement  Requirement?           @relation(fields: [requirementId], references: [id], onDelete: SetNull)` | `requirement Requirement?              @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | CORRECTED |
| Communication | requirementId | `requirementId       BigInt?                @map("requirement_id")` | `requirementId  BigInt?                @map("requirement_id")` | MATCH |
| Communication | sender | `sender              String                 @db.VarChar(255)` | `sender         String                 @db.VarChar(255)` | MATCH |
| Communication | sentAt | `sentAt              DateTime?              @map("sent_at")` | `sentAt         DateTime?              @map("sent_at") @db.DateTime(3)` | CORRECTED |
| Communication | status | `status              CommunicationStatus    @default(SENT)` | `status         CommunicationStatus    @default(SENT)` | MATCH |
| Communication | subject | `subject             String                 @db.VarChar(500)` | `subject        String                 @db.VarChar(500)` | MATCH |
| Communication | submission | `submission   Submission?            @relation(fields: [submissionId], references: [id], onDelete: SetNull)` | `submission  Submission?               @relation(fields: [submissionId], references: [id], onDelete: Restrict)` | CORRECTED |
| Communication | submissionId | `submissionId        BigInt?                @map("submission_id")` | `submissionId   BigInt?                @map("submission_id")` | MATCH |
| Communication | updatedAt | `updatedAt           DateTime               @updatedAt @map("updated_at")` | `updatedAt      DateTime               @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| Communication | user | `user         User?                  @relation("UserCommunications", fields: [userId], references: [id], onDelete: SetNull)` | `user        User?                     @relation("UserCommunications", fields: [userId], references: [id], onDelete: Restrict)` | CORRECTED |
| Communication | userId | `userId              BigInt?                @map("user_id")` | `userId         BigInt?                @map("user_id")` | MATCH |
| CommunicationAttempt | attemptNumber | `attemptNumber        Int            @map("attempt_number")` | `attemptNumber        Int            @map("attempt_number")` | MATCH |
| CommunicationAttempt | attemptedAt | `attemptedAt          DateTime       @default(now()) @map("attempted_at")` | `attemptedAt          DateTime       @default(now()) @map("attempted_at") @db.DateTime(3)` | CORRECTED |
| CommunicationAttempt | communication | `communication Communication @relation(fields: [communicationId], references: [id], onDelete: Cascade)` | `communication Communication @relation(fields: [communicationId], references: [id], onDelete: Restrict)` | CORRECTED |
| CommunicationAttempt | communicationId | `communicationId      BigInt         @map("communication_id")` | `communicationId      BigInt         @map("communication_id")` | MATCH |
| CommunicationAttempt | errorMessage | `errorMessage         String?        @map("error_message") @db.Text` | `errorMessage         String?        @map("error_message") @db.Text` | MATCH |
| CommunicationAttempt | id | `id                   BigInt         @id @default(autoincrement())` | `id                   BigInt         @id @default(autoincrement())` | MATCH |
| CommunicationAttempt | providerResponseBody | `providerResponseBody String?        @map("provider_response_body") @db.Text` | `providerResponseBody String?        @map("provider_response_body") @db.Text` | MATCH |
| CommunicationAttempt | providerResponseCode | `providerResponseCode String?        @map("provider_response_code") @db.VarChar(100)` | `providerResponseCode String?        @map("provider_response_code") @db.VarChar(100)` | MATCH |
| CommunicationAttempt | status | `status               DeliveryStatus` | `status               DeliveryStatus` | MATCH |
| Notification | actionUrl | `actionUrl           String?                 @map("action_url") @db.VarChar(500)` | `actionUrl       String?              @map("action_url") @db.VarChar(500)` | MATCH |
| Notification | createdAt | `createdAt           DateTime                @default(now()) @map("created_at")` | `createdAt       DateTime             @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| Notification | deliveries | — | `deliveries    NotificationDelivery[]` | ADDED |
| Notification | deliveryAttempts | `deliveryAttempts NotificationDeliveryAttempt[]` | — | REMOVED |
| Notification | deliveryChannel | `deliveryChannel     NotificationChannel     @default(IN_APP_AND_EMAIL) @map("delivery_channel")` | — | REMOVED |
| Notification | emailAttemptsCount | `emailAttemptsCount  Int                     @default(0) @map("email_attempts_count") // Up to 5 total attempts` | — | REMOVED |
| Notification | emailDeliveryStatus | `emailDeliveryStatus NotificationEmailStatus @default(NOT_APPLICABLE) @map("email_delivery_status")` | — | REMOVED |
| Notification | entityId | `entityId            BigInt?                 @map("entity_id")` | `entityId        BigInt?              @map("entity_id")` | MATCH |
| Notification | entityType | `entityType          String?                 @map("entity_type") @db.VarChar(100)` | `entityType      String?              @map("entity_type") @db.VarChar(100)` | MATCH |
| Notification | failedReason | `failedReason        String?                 @map("failed_reason") @db.Text` | — | REMOVED |
| Notification | id | `id                  BigInt                  @id @default(autoincrement())` | `id              BigInt               @id @default(autoincrement())` | MATCH |
| Notification | isDeadLetter | `isDeadLetter        Boolean                 @default(false) @map("is_dead_letter") // Marked after 5th failed attempt` | — | REMOVED |
| Notification | isRead | `isRead              Boolean                 @default(false) @map("is_read")` | `isRead          Boolean              @default(false) @map("is_read")` | MATCH |
| Notification | lastAttemptAt | `lastAttemptAt       DateTime?               @map("last_attempt_at")` | — | REMOVED |
| Notification | maxRetries | `maxRetries          Int                     @default(4) @map("max_retries") // Initial + 4 retries` | — | REMOVED |
| Notification | message | `message             String                  @db.Text` | `message         String               @db.Text` | MATCH |
| Notification | nextRetryAt | `nextRetryAt         DateTime?               @map("next_retry_at")` | — | REMOVED |
| Notification | readAt | `readAt              DateTime?               @map("read_at")` | `readAt          DateTime?            @map("read_at") @db.DateTime(3)` | CORRECTED |
| Notification | recipientUser | `recipientUser    User                         @relation("UserNotifications", fields: [recipientUserId], references: [id], onDelete: Cascade)` | `recipientUser User                   @relation("UserNotifications", fields: [recipientUserId], references: [id], onDelete: Restrict)` | CORRECTED |
| Notification | recipientUserId | `recipientUserId     BigInt                  @map("recipient_user_id")` | `recipientUserId BigInt               @map("recipient_user_id")` | MATCH |
| Notification | severity | `severity            NotificationSeverity    @default(INFO)` | `severity        NotificationSeverity @default(INFO)` | MATCH |
| Notification | title | `title               String                  @db.VarChar(255)` | `title           String               @db.VarChar(255)` | MATCH |
| Notification | type | `type                NotificationType        @default(SYSTEM)` | `type            NotificationType     @default(SYSTEM)` | MATCH |
| Notification | updatedAt | `updatedAt           DateTime                @updatedAt @map("updated_at")` | `updatedAt       DateTime             @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| NotificationDeliveryAttempt | attemptNumber | `attemptNumber    Int            @map("attempt_number") // 1 through 5` | `attemptNumber    Int                  @map("attempt_number") // 1 through 5` | MATCH |
| NotificationDeliveryAttempt | attemptedAt | `attemptedAt      DateTime       @default(now()) @map("attempted_at")` | `attemptedAt      DateTime             @default(now()) @map("attempted_at") @db.DateTime(3)` | CORRECTED |
| NotificationDeliveryAttempt | delivery | — | `delivery         NotificationDelivery @relation(fields: [deliveryId], references: [id], onDelete: Restrict)` | ADDED |
| NotificationDeliveryAttempt | deliveryId | — | `deliveryId       BigInt               @map("delivery_id")` | ADDED |
| NotificationDeliveryAttempt | errorMessage | `errorMessage     String?        @map("error_message") @db.Text` | `errorMessage     String?              @map("error_message") @db.Text` | MATCH |
| NotificationDeliveryAttempt | id | `id               BigInt         @id @default(autoincrement())` | `id               BigInt               @id @default(autoincrement())` | MATCH |
| NotificationDeliveryAttempt | notification | `notification Notification @relation(fields: [notificationId], references: [id], onDelete: Cascade)` | — | REMOVED |
| NotificationDeliveryAttempt | notificationId | `notificationId   BigInt         @map("notification_id")` | — | REMOVED |
| NotificationDeliveryAttempt | provider | `provider         String         @default("MICROSOFT_GRAPH") @db.VarChar(50)` | `provider         String               @default("MICROSOFT_GRAPH") @db.VarChar(50)` | MATCH |
| NotificationDeliveryAttempt | providerResponse | `providerResponse String?        @map("provider_response") @db.Text` | `providerResponse String?              @map("provider_response") @db.Text` | MATCH |
| NotificationDeliveryAttempt | status | `status           DeliveryStatus` | `status           DeliveryStatus` | MATCH |
| AuditLog | action | `action      String   @db.VarChar(100) // e.g. USER_LOGIN, CANDIDATE_CREATE, REPORT_DOWNLOAD` | `action      String   @db.VarChar(100) // e.g. USER_LOGIN, CANDIDATE_CREATE, REPORT_DOWNLOAD` | MATCH |
| AuditLog | actor | `actor User? @relation("AuditLogActor", fields: [actorUserId], references: [id], onDelete: SetNull)` | `actor         User?   @relation("AuditLogActor", fields: [actorUserId], references: [id], onDelete: Restrict)` | CORRECTED |
| AuditLog | actorUserId | `actorUserId BigInt?  @map("actor_user_id") // Nullable for system-initiated actions` | `actorUserId BigInt?  @map("actor_user_id") // Nullable for system-initiated actions` | MATCH |
| AuditLog | correlationId | — | `correlationId String? @map("correlation_id") @db.VarChar(100)` | ADDED |
| AuditLog | createdAt | `createdAt   DateTime @default(now()) @map("created_at")` | `createdAt   DateTime @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| AuditLog | details | `details     Json? // Detailed parameters, e.g. for report download tracking` | `details     Json? // Detailed parameters, e.g. for report download tracking` | MATCH |
| AuditLog | entityId | `entityId    BigInt?  @map("entity_id")` | `entityId    BigInt?  @map("entity_id")` | MATCH |
| AuditLog | entityName | `entityName  String   @map("entity_name") @db.VarChar(100)` | `entityName  String   @map("entity_name") @db.VarChar(100)` | MATCH |
| AuditLog | id | `id          BigInt   @id @default(autoincrement())` | `id          BigInt   @id @default(autoincrement())` | MATCH |
| AuditLog | ipAddress | `ipAddress   String?  @map("ip_address") @db.VarChar(45)` | `ipAddress   String?  @map("ip_address") @db.VarChar(45)` | MATCH |
| AuditLog | newValues | `newValues   Json?    @map("new_values")` | `newValues   Json?    @map("new_values")` | MATCH |
| AuditLog | oldValues | `oldValues   Json?    @map("old_values")` | `oldValues   Json?    @map("old_values")` | MATCH |
| AuditLog | userAgent | `userAgent   String?  @map("user_agent") @db.Text` | `userAgent   String?  @map("user_agent") @db.Text` | MATCH |
| ActivityLog | activityType | `activityType String   @map("activity_type") @db.VarChar(100)` | `activityType String   @map("activity_type") @db.VarChar(100)` | MATCH |
| ActivityLog | correlationId | — | `correlationId String? @map("correlation_id") @db.VarChar(100)` | ADDED |
| ActivityLog | createdAt | `createdAt    DateTime @default(now()) @map("created_at")` | `createdAt    DateTime @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| ActivityLog | description | `description  String   @db.Text` | `description  String   @db.Text` | MATCH |
| ActivityLog | id | `id           BigInt   @id @default(autoincrement())` | `id           BigInt   @id @default(autoincrement())` | MATCH |
| ActivityLog | metadata | `metadata     Json?` | `metadata     Json?` | MATCH |
| ActivityLog | user | `user User @relation("UserActivityLogs", fields: [userId], references: [id], onDelete: Cascade)` | `user          User    @relation("UserActivityLogs", fields: [userId], references: [id], onDelete: Restrict)` | CORRECTED |
| ActivityLog | userId | `userId       BigInt   @map("user_id")` | `userId       BigInt   @map("user_id")` | MATCH |
| WorkflowExecution | candidateAiExtractions | `candidateAiExtractions      CandidateAiExtraction[]` | `candidateAiExtractions   CandidateAiExtraction[]` | MATCH |
| WorkflowExecution | completedAt | `completedAt   DateTime?      @map("completed_at")` | `completedAt   DateTime?      @map("completed_at") @db.DateTime(3)` | CORRECTED |
| WorkflowExecution | correlationId | — | `correlationId            String?                   @map("correlation_id") @db.VarChar(100)` | ADDED |
| WorkflowExecution | createdAt | `createdAt     DateTime       @default(now()) @map("created_at")` | `createdAt     DateTime       @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| WorkflowExecution | durationMs | `durationMs    Int?           @map("duration_ms")` | `durationMs    Int?           @map("duration_ms")` | MATCH |
| WorkflowExecution | errorMessage | `errorMessage  String?        @map("error_message") @db.Text` | `errorMessage  String?        @map("error_message") @db.Text` | MATCH |
| WorkflowExecution | id | `id            BigInt         @id @default(autoincrement())` | `id            BigInt         @id @default(autoincrement())` | MATCH |
| WorkflowExecution | inputPayload | `inputPayload  Json?          @map("input_payload")` | `inputPayload  Json?          @map("input_payload")` | MATCH |
| WorkflowExecution | outputPayload | `outputPayload Json?          @map("output_payload")` | `outputPayload Json?          @map("output_payload")` | MATCH |
| WorkflowExecution | requirementAiExtractions | `requirementAiExtractions    RequirementAiExtraction[]` | `requirementAiExtractions RequirementAiExtraction[]` | MATCH |
| WorkflowExecution | startedAt | `startedAt     DateTime?      @map("started_at")` | `startedAt     DateTime?      @map("started_at") @db.DateTime(3)` | CORRECTED |
| WorkflowExecution | status | `status        WorkflowStatus @default(PENDING)` | `status        WorkflowStatus @default(PENDING)` | MATCH |
| WorkflowExecution | submissionAiMatches | `submissionAiMatches         SubmissionAiMatch[]` | `submissionAiMatches      SubmissionAiMatch[]` | MATCH |
| WorkflowExecution | triggeredBy | `triggeredBy                 User?                     @relation("WorkflowTriggeredBy", fields: [triggeredById], references: [id], onDelete: SetNull)` | `triggeredBy              User?                     @relation("WorkflowTriggeredBy", fields: [triggeredById], references: [id], onDelete: Restrict)` | CORRECTED |
| WorkflowExecution | triggeredById | `triggeredById BigInt?        @map("triggered_by_id")` | `triggeredById BigInt?        @map("triggered_by_id")` | MATCH |
| WorkflowExecution | workflowName | `workflowName  String         @map("workflow_name") @db.VarChar(150)` | `workflowName  String         @map("workflow_name") @db.VarChar(150)` | MATCH |
| WorkflowExecution | workflowType | `workflowType  String         @map("workflow_type") @db.VarChar(100) // e.g. AI_RESUME_PARSER, AI_JD_PARSER, AI_CANDIDATE_MATCH` | `workflowType  String         @map("workflow_type") @db.VarChar(100) // e.g. AI_RESUME_PARSER, AI_JD_PARSER, AI_CANDIDATE_MATCH` | MATCH |
| TransactionLog | actor | `actor User? @relation("TransactionLogActor", fields: [actorUserId], references: [id], onDelete: SetNull)` | `actor         User?   @relation("TransactionLogActor", fields: [actorUserId], references: [id], onDelete: Restrict)` | CORRECTED |
| TransactionLog | actorUserId | `actorUserId     BigInt?  @map("actor_user_id")` | `actorUserId     BigInt?  @map("actor_user_id")` | MATCH |
| TransactionLog | correlationId | — | `correlationId String? @map("correlation_id") @db.VarChar(100)` | ADDED |
| TransactionLog | createdAt | `createdAt       DateTime @default(now()) @map("created_at")` | `createdAt       DateTime @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| TransactionLog | id | `id              BigInt   @id @default(autoincrement())` | `id              BigInt   @id @default(autoincrement())` | MATCH |
| TransactionLog | payload | `payload         Json` | `payload         Json` | MATCH |
| TransactionLog | referenceId | `referenceId     BigInt   @map("reference_id")` | `referenceId     BigInt   @map("reference_id")` | MATCH |
| TransactionLog | referenceType | `referenceType   String   @map("reference_type") @db.VarChar(100) // e.g. SUBMISSION, OFFER, BILLING` | `referenceType   String   @map("reference_type") @db.VarChar(100) // e.g. SUBMISSION, OFFER, BILLING` | MATCH |
| TransactionLog | status | `status          String   @db.VarChar(50)` | `status          String   @db.VarChar(50)` | MATCH |
| TransactionLog | transactionType | `transactionType String   @map("transaction_type") @db.VarChar(100)` | `transactionType String   @map("transaction_type") @db.VarChar(100)` | MATCH |
| SystemErrorLog | correlationId | — | `correlationId String? @map("correlation_id") @db.VarChar(100)` | ADDED |
| SystemErrorLog | createdAt | `createdAt      DateTime  @default(now()) @map("created_at")` | `createdAt      DateTime  @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| SystemErrorLog | errorCode | `errorCode      String?   @map("error_code") @db.VarChar(100)` | `errorCode      String?   @map("error_code") @db.VarChar(100)` | MATCH |
| SystemErrorLog | errorMessage | `errorMessage   String    @map("error_message") @db.Text` | `errorMessage   String    @map("error_message") @db.Text` | MATCH |
| SystemErrorLog | id | `id             BigInt    @id @default(autoincrement())` | `id             BigInt    @id @default(autoincrement())` | MATCH |
| SystemErrorLog | ipAddress | `ipAddress      String?   @map("ip_address") @db.VarChar(45)` | `ipAddress      String?   @map("ip_address") @db.VarChar(45)` | MATCH |
| SystemErrorLog | isResolved | `isResolved     Boolean   @default(false) @map("is_resolved")` | `isResolved     Boolean   @default(false) @map("is_resolved")` | MATCH |
| SystemErrorLog | requestMethod | `requestMethod  String?   @map("request_method") @db.VarChar(10)` | `requestMethod  String?   @map("request_method") @db.VarChar(10)` | MATCH |
| SystemErrorLog | requestPayload | `requestPayload Json?     @map("request_payload")` | `requestPayload Json?     @map("request_payload")` | MATCH |
| SystemErrorLog | requestUrl | `requestUrl     String?   @map("request_url") @db.VarChar(500)` | `requestUrl     String?   @map("request_url") @db.VarChar(500)` | MATCH |
| SystemErrorLog | resolvedAt | `resolvedAt     DateTime? @map("resolved_at")` | `resolvedAt     DateTime? @map("resolved_at") @db.DateTime(3)` | CORRECTED |
| SystemErrorLog | resolvedBy | `resolvedBy User? @relation("ErrorLogResolvedBy", fields: [resolvedById], references: [id], onDelete: SetNull)` | `resolvedBy    User?   @relation("ErrorLogResolvedBy", fields: [resolvedById], references: [id], onDelete: Restrict)` | CORRECTED |
| SystemErrorLog | resolvedById | `resolvedById   BigInt?   @map("resolved_by_id")` | `resolvedById   BigInt?   @map("resolved_by_id")` | MATCH |
| SystemErrorLog | source | `source         String    @db.VarChar(150) // e.g. NEXTJS_API, FASTAPI_CLIENT, MICROSOFT_GRAPH` | `source         String    @db.VarChar(150) // e.g. NEXTJS_API, FASTAPI_CLIENT, MICROSOFT_GRAPH` | MATCH |
| SystemErrorLog | stackTrace | `stackTrace     String?   @map("stack_trace") @db.LongText` | `stackTrace     String?   @map("stack_trace") @db.LongText` | MATCH |
| SystemErrorLog | user | `user       User? @relation("ErrorLogUser", fields: [userId], references: [id], onDelete: SetNull)` | `user          User?   @relation("ErrorLogUser", fields: [userId], references: [id], onDelete: Restrict)` | CORRECTED |
| SystemErrorLog | userId | `userId         BigInt?   @map("user_id")` | `userId         BigInt?   @map("user_id")` | MATCH |
| PerformanceTarget | assignedBy | `assignedBy User                       @relation("PerformanceTargetAssignedBy", fields: [assignedById], references: [id], onDelete: Restrict)` | `assignedBy User                       @relation("PerformanceTargetAssignedBy", fields: [assignedById], references: [id], onDelete: Restrict)` | MATCH |
| PerformanceTarget | assignedById | `assignedById             BigInt           @map("assigned_by_id")` | `assignedById             BigInt           @map("assigned_by_id")` | MATCH |
| PerformanceTarget | client | — | `client     Client?                    @relation(fields: [clientId], references: [id], onDelete: Restrict, onUpdate: Restrict)` | ADDED |
| PerformanceTarget | clientId | — | `clientId   BigInt?                    @map("client_id")` | ADDED |
| PerformanceTarget | createdAt | `createdAt                DateTime         @default(now()) @map("created_at")` | `createdAt                DateTime         @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| PerformanceTarget | endDate | `endDate                  DateTime         @map("end_date")` | `endDate                  DateTime         @map("end_date") @db.DateTime(3)` | CORRECTED |
| PerformanceTarget | history | `history    PerformanceTargetHistory[]` | `history    PerformanceTargetHistory[]` | MATCH |
| PerformanceTarget | id | `id                       BigInt           @id @default(autoincrement())` | `id                       BigInt           @id @default(autoincrement())` | MATCH |
| PerformanceTarget | periodType | `periodType               TargetPeriodType @default(MONTHLY) @map("period_type")` | `periodType               TargetPeriodType @default(MONTHLY) @map("period_type")` | MATCH |
| PerformanceTarget | roleCode | `roleCode                 String           @map("role_code") @db.VarChar(50) // e.g. RECRUITER, LEAD` | `roleCode                 String?          @map("role_code") @db.VarChar(50) // e.g. RECRUITER, LEAD` | CORRECTED |
| PerformanceTarget | scope | — | `scope      TargetScope` | ADDED |
| PerformanceTarget | startDate | `startDate                DateTime         @map("start_date")` | `startDate                DateTime         @map("start_date") @db.DateTime(3)` | CORRECTED |
| PerformanceTarget | targetCandidatesSourced | `targetCandidatesSourced  Int              @default(0) @map("target_candidates_sourced")` | `targetCandidatesSourced  Int              @default(0) @map("target_candidates_sourced")` | MATCH |
| PerformanceTarget | targetInterviews | `targetInterviews         Int              @default(0) @map("target_interviews")` | `targetInterviews         Int              @default(0) @map("target_interviews")` | MATCH |
| PerformanceTarget | targetJoinings | `targetJoinings           Int              @default(0) @map("target_joinings")` | `targetJoinings           Int              @default(0) @map("target_joinings")` | MATCH |
| PerformanceTarget | targetRequirementsWorked | `targetRequirementsWorked Int              @default(0) @map("target_requirements_worked")` | `targetRequirementsWorked Int              @default(0) @map("target_requirements_worked")` | MATCH |
| PerformanceTarget | targetRevenue | `targetRevenue            Decimal?         @map("target_revenue") @db.Decimal(12, 2)` | `targetRevenue            Decimal?         @map("target_revenue") @db.Decimal(12, 2)` | MATCH |
| PerformanceTarget | targetSubmissions | `targetSubmissions        Int              @default(0) @map("target_submissions")` | `targetSubmissions        Int              @default(0) @map("target_submissions")` | MATCH |
| PerformanceTarget | team | — | `team       Team?                      @relation(fields: [teamId], references: [id], onDelete: Restrict, onUpdate: Restrict)` | ADDED |
| PerformanceTarget | teamId | — | `teamId     BigInt?                    @map("team_id")` | ADDED |
| PerformanceTarget | updatedAt | `updatedAt                DateTime         @updatedAt @map("updated_at")` | `updatedAt                DateTime         @updatedAt @map("updated_at") @db.DateTime(3)` | CORRECTED |
| PerformanceTarget | user | `user       User                       @relation("UserPerformanceTargets", fields: [userId], references: [id], onDelete: Cascade)` | `user       User?                      @relation("UserPerformanceTargets", fields: [userId], references: [id], onDelete: Restrict, onUpdate: Restrict)` | CORRECTED |
| PerformanceTarget | userId | `userId                   BigInt           @map("user_id") // Recruiter or Lead` | `userId                   BigInt?          @map("user_id") // Recruiter or Lead` | CORRECTED |
| PerformanceTargetHistory | changeReason | `changeReason   String?  @map("change_reason") @db.Text` | `changeReason   String?  @map("change_reason") @db.Text` | MATCH |
| PerformanceTargetHistory | changedAt | `changedAt      DateTime @default(now()) @map("changed_at")` | `changedAt      DateTime @default(now()) @map("changed_at") @db.DateTime(3)` | CORRECTED |
| PerformanceTargetHistory | id | `id             BigInt   @id @default(autoincrement())` | `id             BigInt   @id @default(autoincrement())` | MATCH |
| PerformanceTargetHistory | modifiedBy | `modifiedBy User              @relation("TargetModifiedBy", fields: [modifiedById], references: [id], onDelete: Restrict)` | `modifiedBy User              @relation("TargetModifiedBy", fields: [modifiedById], references: [id], onDelete: Restrict)` | MATCH |
| PerformanceTargetHistory | modifiedById | `modifiedById   BigInt   @map("modified_by_id")` | `modifiedById   BigInt   @map("modified_by_id")` | MATCH |
| PerformanceTargetHistory | newValues | `newValues      Json     @map("new_values")` | `newValues      Json     @map("new_values")` | MATCH |
| PerformanceTargetHistory | previousValues | `previousValues Json     @map("previous_values")` | `previousValues Json     @map("previous_values")` | MATCH |
| PerformanceTargetHistory | target | `target     PerformanceTarget @relation(fields: [targetId], references: [id], onDelete: Cascade)` | `target     PerformanceTarget @relation(fields: [targetId], references: [id], onDelete: Restrict)` | CORRECTED |
| PerformanceTargetHistory | targetId | `targetId       BigInt   @map("target_id")` | `targetId       BigInt   @map("target_id")` | MATCH |
| ReportGenerationJob | completedAt | `completedAt    DateTime?        @map("completed_at")` | `completedAt    DateTime?        @map("completed_at") @db.DateTime(3)` | CORRECTED |
| ReportGenerationJob | createdAt | `createdAt      DateTime         @default(now()) @map("created_at")` | `createdAt      DateTime         @default(now()) @map("created_at") @db.DateTime(3)` | CORRECTED |
| ReportGenerationJob | errorMessage | `errorMessage   String?          @map("error_message") @db.Text` | `errorMessage   String?          @map("error_message") @db.Text` | MATCH |
| ReportGenerationJob | expiresAt | `expiresAt      DateTime?        @map("expires_at")` | `expiresAt      DateTime?        @map("expires_at") @db.DateTime(3)` | CORRECTED |
| ReportGenerationJob | fileFormat | `fileFormat     ReportFileFormat @default(PDF) @map("file_format")` | `fileFormat     ReportFileFormat @default(PDF) @map("file_format")` | MATCH |
| ReportGenerationJob | fileSizeBytes | `fileSizeBytes  BigInt?          @map("file_size_bytes")` | `fileSizeBytes  BigInt?          @map("file_size_bytes")` | MATCH |
| ReportGenerationJob | fileStorageKey | `fileStorageKey String?          @map("file_storage_key") @db.VarChar(500)` | `fileStorageKey String?          @map("file_storage_key") @db.VarChar(500)` | MATCH |
| ReportGenerationJob | id | `id             BigInt           @id @default(autoincrement())` | `id             BigInt           @id @default(autoincrement())` | MATCH |
| ReportGenerationJob | parameters | `parameters     Json` | `parameters     Json` | MATCH |
| ReportGenerationJob | reportType | `reportType     ReportType       @map("report_type")` | `reportType     ReportType       @map("report_type")` | MATCH |
| ReportGenerationJob | requestedBy | `requestedBy User @relation("ReportJobRequestedBy", fields: [requestedById], references: [id], onDelete: Restrict)` | `requestedBy User @relation("ReportJobRequestedBy", fields: [requestedById], references: [id], onDelete: Restrict)` | MATCH |
| ReportGenerationJob | requestedById | `requestedById  BigInt           @map("requested_by_id")` | `requestedById  BigInt           @map("requested_by_id")` | MATCH |
| ReportGenerationJob | startedAt | `startedAt      DateTime?        @map("started_at")` | `startedAt      DateTime?        @map("started_at") @db.DateTime(3)` | CORRECTED |
| ReportGenerationJob | status | `status         ReportJobStatus  @default(PENDING)` | `status         ReportJobStatus  @default(PENDING)` | MATCH |
| DocumentAsset | deletedAt | `deletedAt        DateTime? @map("deleted_at")` | `deletedAt        DateTime? @map("deleted_at") @db.DateTime(3)` | CORRECTED |
| DocumentAsset | entityId | `entityId         BigInt    @map("entity_id")` | `entityId         BigInt    @map("entity_id")` | MATCH |
| DocumentAsset | entityType | `entityType       String    @map("entity_type") @db.VarChar(100) // e.g. REQUIREMENT, OFFER, SUBMISSION, CLIENT` | `entityType       String    @map("entity_type") @db.VarChar(100) // e.g. REQUIREMENT, OFFER, SUBMISSION, CLIENT` | MATCH |
| DocumentAsset | fileHash | `fileHash         String?   @map("file_hash") @db.VarChar(128)` | `fileHash         String?   @map("file_hash") @db.VarChar(128)` | MATCH |
| DocumentAsset | fileSizeBytes | `fileSizeBytes    BigInt    @map("file_size_bytes")` | `fileSizeBytes    BigInt    @map("file_size_bytes")` | MATCH |
| DocumentAsset | id | `id               BigInt    @id @default(autoincrement())` | `id               BigInt    @id @default(autoincrement())` | MATCH |
| DocumentAsset | mimeType | `mimeType         String    @map("mime_type") @db.VarChar(100)` | `mimeType         String    @map("mime_type") @db.VarChar(100)` | MATCH |
| DocumentAsset | originalFileName | `originalFileName String    @map("original_file_name") @db.VarChar(255)` | `originalFileName String    @map("original_file_name") @db.VarChar(255)` | MATCH |
| DocumentAsset | storageKey | `storageKey       String    @unique @map("storage_key") @db.VarChar(500)` | `storageKey       String    @unique @map("storage_key") @db.VarChar(500)` | MATCH |
| DocumentAsset | uploadedAt | `uploadedAt       DateTime  @default(now()) @map("uploaded_at")` | `uploadedAt       DateTime  @default(now()) @map("uploaded_at") @db.DateTime(3)` | CORRECTED |
| DocumentAsset | uploadedBy | `uploadedBy User @relation("DocumentAssetUploadedBy", fields: [uploadedById], references: [id], onDelete: Restrict)` | `uploadedBy User @relation("DocumentAssetUploadedBy", fields: [uploadedById], references: [id], onDelete: Restrict)` | MATCH |
| DocumentAsset | uploadedById | `uploadedById     BigInt    @map("uploaded_by_id")` | `uploadedById     BigInt    @map("uploaded_by_id")` | MATCH |
| Skill | candidates | — | `candidates   CandidateSkill[]` | ADDED |
| Skill | id | — | `id           BigInt             @id @default(autoincrement())` | ADDED |
| Skill | name | — | `name         String             @unique @db.VarChar(150)` | ADDED |
| Skill | requirements | — | `requirements RequirementSkill[]` | ADDED |
| CandidateSkill | candidate | — | `candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | ADDED |
| CandidateSkill | candidateId | — | `candidateId BigInt    @map("candidate_id")` | ADDED |
| CandidateSkill | skill | — | `skill       Skill     @relation(fields: [skillId], references: [id], onDelete: Restrict)` | ADDED |
| CandidateSkill | skillId | — | `skillId     BigInt    @map("skill_id")` | ADDED |
| CandidateEducation | candidate | — | `candidate     Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | ADDED |
| CandidateEducation | candidateId | — | `candidateId   BigInt    @map("candidate_id")` | ADDED |
| CandidateEducation | endDate | — | `endDate       DateTime? @map("end_date") @db.Date` | ADDED |
| CandidateEducation | id | — | `id            BigInt    @id @default(autoincrement())` | ADDED |
| CandidateEducation | institution | — | `institution   String?   @db.VarChar(255)` | ADDED |
| CandidateEducation | qualification | — | `qualification String    @db.VarChar(255)` | ADDED |
| CandidateEducation | startDate | — | `startDate     DateTime? @map("start_date") @db.Date` | ADDED |
| CandidateWorkExperience | candidate | — | `candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | ADDED |
| CandidateWorkExperience | candidateId | — | `candidateId BigInt    @map("candidate_id")` | ADDED |
| CandidateWorkExperience | description | — | `description String?   @db.Text` | ADDED |
| CandidateWorkExperience | designation | — | `designation String?   @db.VarChar(200)` | ADDED |
| CandidateWorkExperience | employer | — | `employer    String    @db.VarChar(255)` | ADDED |
| CandidateWorkExperience | endDate | — | `endDate     DateTime? @map("end_date") @db.Date` | ADDED |
| CandidateWorkExperience | id | — | `id          BigInt    @id @default(autoincrement())` | ADDED |
| CandidateWorkExperience | startDate | — | `startDate   DateTime? @map("start_date") @db.Date` | ADDED |
| CandidateSearchIndex | candidate | — | `candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | ADDED |
| CandidateSearchIndex | candidateId | — | `candidateId BigInt    @id @map("candidate_id")` | ADDED |
| CandidateSearchIndex | searchText | — | `searchText  String    @map("search_text") @db.LongText` | ADDED |
| CandidateSearchIndex | updatedAt | — | `updatedAt   DateTime  @updatedAt @map("updated_at") @db.DateTime(3)` | ADDED |
| RequirementSkill | classification | — | `classification SkillClassification` | ADDED |
| RequirementSkill | requirement | — | `requirement    Requirement         @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | ADDED |
| RequirementSkill | requirementId | — | `requirementId  BigInt              @map("requirement_id")` | ADDED |
| RequirementSkill | skill | — | `skill          Skill               @relation(fields: [skillId], references: [id], onDelete: Restrict)` | ADDED |
| RequirementSkill | skillId | — | `skillId        BigInt              @map("skill_id")` | ADDED |
| RequirementSource | createdAt | — | `createdAt       DateTime                  @default(now()) @map("created_at") @db.DateTime(3)` | ADDED |
| RequirementSource | extractions | — | `extractions     RequirementAiExtraction[]` | ADDED |
| RequirementSource | id | — | `id              BigInt                    @id @default(autoincrement())` | ADDED |
| RequirementSource | requirement | — | `requirement     Requirement               @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | ADDED |
| RequirementSource | requirementId | — | `requirementId   BigInt                    @map("requirement_id")` | ADDED |
| RequirementSource | sourceReference | — | `sourceReference String?                   @map("source_reference") @db.VarChar(500)` | ADDED |
| RequirementSource | sourceType | — | `sourceType      String                    @map("source_type") @db.VarChar(100)` | ADDED |
| NotificationDelivery | attempts | — | `attempts       NotificationDeliveryAttempt[]` | ADDED |
| NotificationDelivery | attemptsCount | — | `attemptsCount  Int                           @default(0) @map("attempts_count")` | ADDED |
| NotificationDelivery | channel | — | `channel        NotificationChannel` | ADDED |
| NotificationDelivery | createdAt | — | `createdAt      DateTime                      @default(now()) @map("created_at") @db.DateTime(3)` | ADDED |
| NotificationDelivery | failedReason | — | `failedReason   String?                       @map("failed_reason") @db.Text` | ADDED |
| NotificationDelivery | id | — | `id             BigInt                        @id @default(autoincrement())` | ADDED |
| NotificationDelivery | lastAttemptAt | — | `lastAttemptAt  DateTime?                     @map("last_attempt_at") @db.DateTime(3)` | ADDED |
| NotificationDelivery | nextRetryAt | — | `nextRetryAt    DateTime?                     @map("next_retry_at") @db.DateTime(3)` | ADDED |
| NotificationDelivery | notification | — | `notification   Notification                  @relation(fields: [notificationId], references: [id], onDelete: Restrict)` | ADDED |
| NotificationDelivery | notificationId | — | `notificationId BigInt                        @map("notification_id")` | ADDED |
| NotificationDelivery | status | — | `status         NotificationEmailStatus       @default(PENDING)` | ADDED |
| NotificationDelivery | updatedAt | — | `updatedAt      DateTime                      @updatedAt @map("updated_at") @db.DateTime(3)` | ADDED |
| CommunicationRecipient | communication | — | `communication   Communication @relation(fields: [communicationId], references: [id], onDelete: Restrict)` | ADDED |
| CommunicationRecipient | communicationId | — | `communicationId BigInt        @map("communication_id")` | ADDED |
| CommunicationRecipient | displayName | — | `displayName     String?       @map("display_name") @db.VarChar(255)` | ADDED |
| CommunicationRecipient | email | — | `email           String        @db.VarChar(255)` | ADDED |
| CommunicationRecipient | id | — | `id              BigInt        @id @default(autoincrement())` | ADDED |
| CommunicationRecipient | type | — | `type            RecipientType` | ADDED |
| InterviewScheduleHistory | changedAt | — | `changedAt       DateTime        @default(now()) @map("changed_at") @db.DateTime(3)` | ADDED |
| InterviewScheduleHistory | changedBy | — | `changedBy       User            @relation(fields: [changedById], references: [id], onDelete: Restrict)` | ADDED |
| InterviewScheduleHistory | changedById | — | `changedById     BigInt          @map("changed_by_id")` | ADDED |
| InterviewScheduleHistory | durationMinutes | — | `durationMinutes Int?            @map("duration_minutes")` | ADDED |
| InterviewScheduleHistory | id | — | `id              BigInt          @id @default(autoincrement())` | ADDED |
| InterviewScheduleHistory | meetingLink | — | `meetingLink     String?         @map("meeting_link") @db.VarChar(500)` | ADDED |
| InterviewScheduleHistory | reason | — | `reason          String?         @db.Text` | ADDED |
| InterviewScheduleHistory | round | — | `round           InterviewRound  @relation(fields: [roundId], references: [id], onDelete: Restrict)` | ADDED |
| InterviewScheduleHistory | roundId | — | `roundId         BigInt          @map("round_id")` | ADDED |
| InterviewScheduleHistory | scheduledAt | — | `scheduledAt     DateTime        @map("scheduled_at") @db.DateTime(3)` | ADDED |
| InterviewScheduleHistory | status | — | `status          InterviewStatus` | ADDED |
| InterviewFeedback | id | — | `id           BigInt           @id @default(autoincrement())` | ADDED |
| InterviewFeedback | isCurrent | — | `isCurrent    Boolean          @default(true) @map("is_current")` | ADDED |
| InterviewFeedback | notes | — | `notes        String?          @db.Text` | ADDED |
| InterviewFeedback | outcome | — | `outcome      InterviewOutcome` | ADDED |
| InterviewFeedback | recordedAt | — | `recordedAt   DateTime         @default(now()) @map("recorded_at") @db.DateTime(3)` | ADDED |
| InterviewFeedback | recordedBy | — | `recordedBy   User             @relation(fields: [recordedById], references: [id], onDelete: Restrict)` | ADDED |
| InterviewFeedback | recordedById | — | `recordedById BigInt           @map("recorded_by_id")` | ADDED |
| InterviewFeedback | round | — | `round        InterviewRound   @relation(fields: [roundId], references: [id], onDelete: Restrict)` | ADDED |
| InterviewFeedback | roundId | — | `roundId      BigInt           @map("round_id")` | ADDED |
| InterviewFeedback | score | — | `score        Decimal?         @db.Decimal(4, 2)` | ADDED |
| RequirementDocument | extractions | — | `extractions   RequirementAiExtraction[]` | ADDED |
| RequirementDocument | fileHash | — | `fileHash      String?                   @map("file_hash") @db.VarChar(128)` | ADDED |
| RequirementDocument | fileName | — | `fileName      String                    @map("file_name") @db.VarChar(255)` | ADDED |
| RequirementDocument | fileSizeBytes | — | `fileSizeBytes BigInt                    @map("file_size_bytes")` | ADDED |
| RequirementDocument | id | — | `id            BigInt                    @id @default(autoincrement())` | ADDED |
| RequirementDocument | mimeType | — | `mimeType      String                    @map("mime_type") @db.VarChar(100)` | ADDED |
| RequirementDocument | parent | — | `parent        Requirement               @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | ADDED |
| RequirementDocument | requirementId | — | `requirementId BigInt                    @map("requirement_id")` | ADDED |
| RequirementDocument | storageKey | — | `storageKey    String                    @unique @map("storage_key") @db.VarChar(500)` | ADDED |
| RequirementDocument | uploadedAt | — | `uploadedAt    DateTime                  @default(now()) @map("uploaded_at") @db.DateTime(3)` | ADDED |
| RequirementDocument | uploadedBy | — | `uploadedBy    User                      @relation(fields: [uploadedById], references: [id], onDelete: Restrict)` | ADDED |
| RequirementDocument | uploadedById | — | `uploadedById  BigInt                    @map("uploaded_by_id")` | ADDED |
| OfferDocument | fileHash | — | `fileHash      String?  @map("file_hash") @db.VarChar(128)` | ADDED |
| OfferDocument | fileName | — | `fileName      String   @map("file_name") @db.VarChar(255)` | ADDED |
| OfferDocument | fileSizeBytes | — | `fileSizeBytes BigInt   @map("file_size_bytes")` | ADDED |
| OfferDocument | id | — | `id            BigInt   @id @default(autoincrement())` | ADDED |
| OfferDocument | mimeType | — | `mimeType      String   @map("mime_type") @db.VarChar(100)` | ADDED |
| OfferDocument | offerId | — | `offerId       BigInt   @map("offer_id")` | ADDED |
| OfferDocument | parent | — | `parent        Offer    @relation(fields: [offerId], references: [id], onDelete: Restrict)` | ADDED |
| OfferDocument | storageKey | — | `storageKey    String   @unique @map("storage_key") @db.VarChar(500)` | ADDED |
| OfferDocument | uploadedAt | — | `uploadedAt    DateTime @default(now()) @map("uploaded_at") @db.DateTime(3)` | ADDED |
| OfferDocument | uploadedBy | — | `uploadedBy    User     @relation(fields: [uploadedById], references: [id], onDelete: Restrict)` | ADDED |
| OfferDocument | uploadedById | — | `uploadedById  BigInt   @map("uploaded_by_id")` | ADDED |
| CommunicationAttachment | communicationId | — | `communicationId BigInt        @map("communication_id")` | ADDED |
| CommunicationAttachment | fileHash | — | `fileHash        String?       @map("file_hash") @db.VarChar(128)` | ADDED |
| CommunicationAttachment | fileName | — | `fileName        String        @map("file_name") @db.VarChar(255)` | ADDED |
| CommunicationAttachment | fileSizeBytes | — | `fileSizeBytes   BigInt        @map("file_size_bytes")` | ADDED |
| CommunicationAttachment | id | — | `id              BigInt        @id @default(autoincrement())` | ADDED |
| CommunicationAttachment | mimeType | — | `mimeType        String        @map("mime_type") @db.VarChar(100)` | ADDED |
| CommunicationAttachment | parent | — | `parent          Communication @relation(fields: [communicationId], references: [id], onDelete: Restrict)` | ADDED |
| CommunicationAttachment | storageKey | — | `storageKey      String        @unique @map("storage_key") @db.VarChar(500)` | ADDED |
| CommunicationAttachment | uploadedAt | — | `uploadedAt      DateTime      @default(now()) @map("uploaded_at") @db.DateTime(3)` | ADDED |
| CommunicationAttachment | uploadedBy | — | `uploadedBy      User          @relation(fields: [uploadedById], references: [id], onDelete: Restrict)` | ADDED |
| CommunicationAttachment | uploadedById | — | `uploadedById    BigInt        @map("uploaded_by_id")` | ADDED |

## Enum comparison

| Enum | Baseline | Final |
|---|---|---|
| CandidateStatus | ACTIVE INACTIVE BLACKLISTED PLACED DO_NOT_CONTACT | ACTIVE INACTIVE BLACKLISTED PLACED DO_NOT_CONTACT |
| AiExtractionReviewStatus | PENDING_REVIEW APPROVED REJECTED EDITED_AND_APPROVED | PENDING_REVIEW APPROVED REJECTED EDITED_AND_APPROVED |
| ClientStatus | ACTIVE INACTIVE ON_HOLD | ACTIVE INACTIVE ON_HOLD |
| WorkMode | ONSITE REMOTE HYBRID | ONSITE REMOTE HYBRID |
| RequirementPriority | LOW MEDIUM HIGH URGENT | LOW MEDIUM HIGH URGENT |
| RequirementStatus | DRAFT OPEN ACTIVE IN_PROGRESS ON_HOLD CLOSED_FULFILLED CLOSED_CANCELLED | NEW ASSIGNED IN_PROGRESS ON_HOLD CLOSED CANCELLED |
| AssignmentType | SELF_ASSIGNED LEAD_ASSIGNED ADMIN_ASSIGNED | SELF MANUAL |
| AssignmentStatus | ACTIVE UNASSIGNED COMPLETED | ACTIVE UNASSIGNED COMPLETED |
| SubmissionStatus | DRAFT INTERNAL_PENDING_REVIEW INTERNAL_LEAD_APPROVED INTERNAL_LEAD_REJECTED CLIENT_SUBMITTED CLIENT_SHORTLISTED CLIENT_REJECTED INTERVIEWING OFFERED JOINED CLOSED_NOT_PLACED | DRAFT SUBMITTED_TO_LEAD LEAD_REJECTED APPROVED SUBMITTED_TO_CLIENT CLIENT_REJECTED INTERVIEW_L1 INTERVIEW_L2 INTERVIEW_FINAL SELECTED CLOSED_NOT_PLACED JOINED |
| InterviewRoundType | SCREENING TECHNICAL_L1 TECHNICAL_L2 MANAGERIAL HR FINAL CLIENT_CULTURE_FIT OTHER | L1 L2 FINAL |
| InterviewStatus | SCHEDULED RESCHEDULED COMPLETED CANCELLED | SCHEDULED RESCHEDULED COMPLETED_FEEDBACK_PENDING PASS FAIL HOLD CANCELLED |
| InterviewOutcome | PASS FAIL ON_HOLD NO_SHOW PENDING_FEEDBACK | PASS FAIL HOLD |
| OfferStatus | DRAFT ISSUED ACCEPTED DECLINED JOINED NOT_JOINED RESCINDED SUPERSEDED | DRAFT RELEASED ACCEPTED DECLINED JOINED REPLACED |
| CommunicationDirection | INBOUND OUTBOUND | INBOUND OUTBOUND |
| CommunicationChannel | EMAIL SMS WHATSAPP SYSTEM | EMAIL SMS WHATSAPP SYSTEM |
| CommunicationProvider | MICROSOFT_GRAPH INTERNAL OTHER | MICROSOFT_GRAPH INTERNAL OTHER |
| CommunicationStatus | DRAFT QUEUED SENT DELIVERED FAILED RECEIVED | DRAFT QUEUED SENT DELIVERED FAILED RECEIVED |
| DeliveryStatus | SUCCESS FAILED | SUCCESS FAILED |
| NotificationType | SYSTEM ASSIGNMENT SUBMISSION INTERVIEW OFFER ALERT | SYSTEM ASSIGNMENT SUBMISSION INTERVIEW OFFER ALERT |
| NotificationSeverity | INFO SUCCESS WARNING CRITICAL | INFO SUCCESS WARNING CRITICAL |
| NotificationChannel | IN_APP_ONLY EMAIL_ONLY IN_APP_AND_EMAIL | IN_APP EMAIL |
| NotificationEmailStatus | NOT_APPLICABLE PENDING PROCESSING DELIVERED RETRYING DEAD_LETTER | PENDING PROCESSING DELIVERED RETRYING DEAD_LETTER |
| WorkflowStatus | PENDING RUNNING COMPLETED FAILED TIMED_OUT | PENDING RUNNING COMPLETED FAILED TIMED_OUT |
| TargetPeriodType | MONTHLY QUARTERLY YEARLY | MONTHLY QUARTERLY YEARLY |
| ReportType | RECRUITER_PERFORMANCE TEAM_PERFORMANCE REQUIREMENT_PIPELINE CLIENT_SUMMARY EXECUTIVE_SUMMARY CUSTOM | RECRUITER_PERFORMANCE TEAM_PERFORMANCE REQUIREMENT_PIPELINE CLIENT_SUMMARY EXECUTIVE_SUMMARY CUSTOM |
| ReportJobStatus | PENDING GENERATING COMPLETED FAILED | PENDING GENERATING COMPLETED FAILED |
| ReportFileFormat | PDF XLSX CSV | PDF XLSX CSV |
| TargetScope | Absent | RECRUITER TEAM CLIENT |
| SkillClassification | Absent | MANDATORY PREFERRED |
| RecipientType | Absent | TO CC BCC |

## Remaining enforcement gaps

The Prisma representation is complete for the approved entities. It is not a complete running recruitment backend. Existing modules contain no implemented business services. RBAC/data scopes, transition authorization, mandatory reasons, transaction boundaries, immutable versions/snapshots, append-only audit permissions, AI approval/apply logic, repository-wide search aggregation, notification retries/admin alerts, report caching/export processing and authenticated file access still require service implementation. See constraint-enforcement-plan.md for database-specific constraints. Do not interpret validation/build success as completion of these runtime behaviors.

There is no approved complete requirement transition graph beyond first assignment NEW → ASSIGNED. No additional graph has been invented. Role codes remain string-backed; the seven approved role rows must be provisioned in an approved seed/migration, not invented custom roles. Candidate status, currency, compensation, client contact, generic document and report-type fields are retained existing functionality, not newly approved policies.

No separate candidate_submissions table is created: submissions is the shared approved entity, unique by candidate/requirement. Offers reach candidate and requirement through their submission; redundant FKs were not added. Requirement sequence can use the globally auto-incrementing Requirement.id; backend formatting and concurrency-safe creation remain service work. Search text must include approved profile fields, relational skills/education/experience and recruitment history, with version text queried latest-first across all versions. Full-text tokenization is not sufficient for email/code/phone substring searches; use exact/prefix indexed lookups alongside text search.

## Constraint and index declaration comparison

| Model | Baseline keys, indexes and mapping | Final keys, indexes and mapping |
|---|---|---|
| User | `@@index([email])`<br>`@@index([isActive])`<br>`@@index([deletedAt])`<br>`@@map("users")` | `@@index([email])`<br>`@@index([isActive])`<br>`@@index([deletedAt])`<br>`@@map("users")` |
| Role | `@@map("roles")` | `@@map("roles")` |
| Permission | `@@index([module])`<br>`@@index([code])`<br>`@@map("permissions")` | `@@index([module])`<br>`@@index([code])`<br>`@@map("permissions")` |
| RolePermission | `@@id([roleId, permissionId])`<br>`@@map("role_permissions")` | `@@id([roleId, permissionId])`<br>`@@map("role_permissions")` |
| UserRole | `@@id([userId, roleId])`<br>`@@index([roleId])`<br>`@@map("user_roles")` | `@@index([roleId])`<br>`@@index([userId, roleId, endedAt])`<br>`@@map("user_roles")` |
| Team | `@@index([leadId])`<br>`@@index([isActive])`<br>`@@map("teams")` | `@@index([leadId])`<br>`@@index([isActive])`<br>`@@map("teams")` |
| UserTeam | `@@id([userId, teamId])`<br>`@@index([teamId])`<br>`@@map("user_teams")` | `@@index([teamId])`<br>`@@index([userId, teamId, endedAt])`<br>`@@map("team_members")` |
| Session | `@@index([userId])`<br>`@@index([tokenHash])`<br>`@@index([expiresAt])`<br>`@@index([isValid])`<br>`@@map("sessions")` | `@@index([userId])`<br>`@@index([tokenHash])`<br>`@@index([expiresAt])`<br>`@@index([isValid])`<br>`@@map("user_sessions")` |
| Candidate | `@@index([email])`<br>`@@index([phone])`<br>`@@index([status])`<br>`@@index([primarySkill])`<br>`@@index([createdById])`<br>`@@index([deletedAt])`<br>`@@map("candidates")` | `@@index([email])`<br>`@@index([phone])`<br>`@@index([status])`<br>`@@index([primarySkill])`<br>`@@index([createdById])`<br>`@@index([deletedAt])`<br>`@@index([firstName, lastName])`<br>`@@index([currentLocation])`<br>`@@index([currentCompany])`<br>`@@index([currentDesignation])`<br>`@@index([totalExperienceYears])`<br>`@@map("candidate_profiles")` |
| CandidateResume | `@@unique([candidateId, version], name: "uq_candidate_resume_version")`<br>`@@index([candidateId])`<br>`@@index([storageKey])`<br>`@@index([isCurrent])`<br>`@@index([uploadedById])`<br>`@@map("candidate_resumes")` | `@@unique([candidateId, version], name: "uq_candidate_resume_version")`<br>`@@unique([id, candidateId])`<br>`@@index([candidateId])`<br>`@@index([storageKey])`<br>`@@index([isCurrent])`<br>`@@index([uploadedById])`<br>`@@index([candidateId, createdAt(sort: Desc)])`<br>`@@fulltext([extractedText])`<br>`@@map("candidate_resume_versions")` |
| CandidateAiExtraction | `@@index([candidateId])`<br>`@@index([resumeId])`<br>`@@index([reviewStatus])`<br>`@@index([reviewedById])`<br>`@@index([aiExecutionId])`<br>`@@map("candidate_ai_extractions")` | `@@index([candidateId])`<br>`@@index([resumeId])`<br>`@@index([reviewStatus])`<br>`@@index([reviewedById])`<br>`@@index([aiExecutionId])`<br>`@@map("candidate_ai_extractions")` |
| Client | `@@index([name])`<br>`@@index([code])`<br>`@@index([status])`<br>`@@index([createdById])`<br>`@@index([deletedAt])`<br>`@@map("clients")` | `@@index([name])`<br>`@@index([code])`<br>`@@index([status])`<br>`@@index([createdById])`<br>`@@index([deletedAt])`<br>`@@map("clients")` |
| ClientContact | `@@index([clientId])`<br>`@@index([email])`<br>`@@index([isPrimary])`<br>`@@map("client_contacts")` | `@@index([clientId])`<br>`@@index([email])`<br>`@@index([isPrimary])`<br>`@@map("client_contacts")` |
| Requirement | `@@index([requirementCode])`<br>`@@index([clientId])`<br>`@@index([status])`<br>`@@index([priority])`<br>`@@index([createdById])`<br>`@@index([leadId])`<br>`@@index([deletedAt])`<br>`@@map("requirements")` | `@@index([requirementCode])`<br>`@@index([clientId])`<br>`@@index([status])`<br>`@@index([priority])`<br>`@@index([createdById])`<br>`@@index([leadId])`<br>`@@index([deletedAt])`<br>`@@map("requirements")` |
| RequirementAssignment | `@@index([requirementId])`<br>`@@index([userId])`<br>`@@index([status])`<br>`@@index([assignedAt])`<br>`@@map("requirement_assignments")` | `@@index([requirementId])`<br>`@@index([userId])`<br>`@@index([status])`<br>`@@index([assignedAt])`<br>`@@index([requirementId, userId, status])`<br>`@@map("requirement_assignments")` |
| RequirementStatusHistory | `@@index([requirementId])`<br>`@@index([changedById])`<br>`@@index([changedAt])`<br>`@@map("requirement_status_history")` | `@@index([requirementId])`<br>`@@index([changedById])`<br>`@@index([changedAt])`<br>`@@map("requirement_status_history")` |
| RequirementAiExtraction | `@@index([requirementId])`<br>`@@index([isAutoApplied])`<br>`@@index([aiExecutionId])`<br>`@@map("requirement_ai_extractions")` | `@@index([requirementId])`<br>`@@index([isAutoApplied])`<br>`@@index([aiExecutionId])`<br>`@@map("requirement_ai_extractions")` |
| Submission | `@@unique([requirementId, candidateId], name: "uq_submission_requirement_candidate")`<br>`@@index([requirementId])`<br>`@@index([candidateId])`<br>`@@index([recruiterId])`<br>`@@index([resumeId])`<br>`@@index([status])`<br>`@@index([deletedAt])`<br>`@@map("submissions")` | `@@unique([requirementId, candidateId], name: "uq_submission_requirement_candidate")`<br>`@@index([requirementId])`<br>`@@index([candidateId])`<br>`@@index([recruiterId])`<br>`@@index([resumeId])`<br>`@@index([status])`<br>`@@index([deletedAt])`<br>`@@map("submissions")` |
| SubmissionProfileSnapshot | `@@index([submissionId])`<br>`@@index([sentToClientId])`<br>`@@index([sentAt])`<br>`@@map("submission_profile_snapshots")` | `@@unique([submissionId, snapshotVersion])`<br>`@@index([submissionId])`<br>`@@index([sentToClientId])`<br>`@@index([sentAt])`<br>`@@map("submission_profile_snapshots")` |
| SubmissionAiMatch | `@@index([submissionId])`<br>`@@index([requirementId])`<br>`@@index([candidateId])`<br>`@@index([resumeId])`<br>`@@index([overallScore])`<br>`@@map("submission_ai_matches")` | `@@index([submissionId])`<br>`@@index([requirementId])`<br>`@@index([candidateId])`<br>`@@index([resumeId])`<br>`@@index([overallScore])`<br>`@@map("submission_ai_matches")` |
| SubmissionStatusHistory | `@@index([submissionId])`<br>`@@index([changedById])`<br>`@@index([changedAt])`<br>`@@map("submission_status_history")` | `@@index([submissionId])`<br>`@@index([changedById])`<br>`@@index([changedAt])`<br>`@@map("submission_status_history")` |
| InterviewRound | `@@index([submissionId])`<br>`@@index([status])`<br>`@@index([outcome])`<br>`@@index([isActive])`<br>`@@index([scheduledAt])`<br>`@@index([deletedAt])`<br>`@@map("interview_rounds")` | `@@index([submissionId])`<br>`@@index([status])`<br>`@@index([isActive])`<br>`@@index([scheduledAt])`<br>`@@index([deletedAt])`<br>`@@index([submissionId, isActive])`<br>`@@map("interview_rounds")` |
| Offer | `@@index([submissionId])`<br>`@@index([isCurrent])`<br>`@@index([status])`<br>`@@index([validityDate])`<br>`@@index([joiningDate])`<br>`@@index([deletedAt])`<br>`@@map("offers")` | `@@unique([submissionId, version])`<br>`@@index([submissionId])`<br>`@@index([isCurrent])`<br>`@@index([status])`<br>`@@index([validityDate])`<br>`@@index([joiningDate])`<br>`@@index([deletedAt])`<br>`@@map("offers")` |
| OfferOutcomeHistory | `@@index([offerId])`<br>`@@index([eventDate])`<br>`@@index([recordedById])`<br>`@@map("offer_outcome_history")` | `@@index([offerId])`<br>`@@index([eventDate])`<br>`@@index([recordedById])`<br>`@@map("offer_status_history")` |
| Communication | `@@index([direction])`<br>`@@index([channel])`<br>`@@index([status])`<br>`@@index([sender])`<br>`@@index([candidateId])`<br>`@@index([requirementId])`<br>`@@index([submissionId])`<br>`@@index([clientId])`<br>`@@index([deletedAt])`<br>`@@index([createdAt])`<br>`@@map("communications")` | `@@index([direction])`<br>`@@index([channel])`<br>`@@index([status])`<br>`@@index([sender])`<br>`@@index([candidateId])`<br>`@@index([requirementId])`<br>`@@index([submissionId])`<br>`@@index([clientId])`<br>`@@index([deletedAt])`<br>`@@index([createdAt])`<br>`@@index([messageId])`<br>`@@index([conversationId])`<br>`@@map("communication_logs")` |
| CommunicationAttempt | `@@index([communicationId])`<br>`@@index([status])`<br>`@@index([attemptedAt])`<br>`@@map("communication_attempts")` | `@@unique([communicationId, attemptNumber])`<br>`@@index([communicationId])`<br>`@@index([status])`<br>`@@index([attemptedAt])`<br>`@@map("communication_attempts")` |
| Notification | `@@index([recipientUserId])`<br>`@@index([isRead])`<br>`@@index([emailDeliveryStatus])`<br>`@@index([isDeadLetter])`<br>`@@index([nextRetryAt])`<br>`@@index([createdAt])`<br>`@@map("notifications")` | `@@index([recipientUserId])`<br>`@@index([isRead])`<br>`@@index([createdAt])`<br>`@@index([recipientUserId, isRead, createdAt(sort: Desc)])`<br>`@@map("notifications")` |
| NotificationDeliveryAttempt | `@@index([notificationId])`<br>`@@index([attemptNumber])`<br>`@@index([status])`<br>`@@index([attemptedAt])`<br>`@@map("notification_delivery_attempts")` | `@@unique([deliveryId, attemptNumber])`<br>`@@index([deliveryId])`<br>`@@index([attemptNumber])`<br>`@@index([status])`<br>`@@index([attemptedAt])`<br>`@@map("notification_delivery_attempts")` |
| AuditLog | `@@index([actorUserId])`<br>`@@index([action])`<br>`@@index([entityName])`<br>`@@index([entityId])`<br>`@@index([createdAt])`<br>`@@map("audit_logs")` | `@@index([actorUserId])`<br>`@@index([action])`<br>`@@index([entityName])`<br>`@@index([entityId])`<br>`@@index([createdAt])`<br>`@@index([correlationId])`<br>`@@map("audit_logs")` |
| ActivityLog | `@@index([userId])`<br>`@@index([activityType])`<br>`@@index([createdAt])`<br>`@@map("activity_logs")` | `@@index([userId])`<br>`@@index([activityType])`<br>`@@index([createdAt])`<br>`@@index([correlationId])`<br>`@@map("activity_logs")` |
| WorkflowExecution | `@@index([workflowName])`<br>`@@index([workflowType])`<br>`@@index([status])`<br>`@@index([triggeredById])`<br>`@@index([createdAt])`<br>`@@map("workflow_executions")` | `@@index([workflowName])`<br>`@@index([workflowType])`<br>`@@index([status])`<br>`@@index([triggeredById])`<br>`@@index([createdAt])`<br>`@@index([correlationId])`<br>`@@map("workflow_executions")` |
| TransactionLog | `@@index([transactionType])`<br>`@@index([referenceType])`<br>`@@index([referenceId])`<br>`@@index([actorUserId])`<br>`@@index([createdAt])`<br>`@@map("transaction_logs")` | `@@index([transactionType])`<br>`@@index([referenceType])`<br>`@@index([referenceId])`<br>`@@index([actorUserId])`<br>`@@index([createdAt])`<br>`@@index([correlationId])`<br>`@@map("transaction_logs")` |
| SystemErrorLog | `@@index([errorCode])`<br>`@@index([source])`<br>`@@index([isResolved])`<br>`@@index([userId])`<br>`@@index([createdAt])`<br>`@@map("system_error_logs")` | `@@index([errorCode])`<br>`@@index([source])`<br>`@@index([isResolved])`<br>`@@index([userId])`<br>`@@index([createdAt])`<br>`@@index([correlationId])`<br>`@@map("system_error_logs")` |
| PerformanceTarget | `@@index([userId])`<br>`@@index([roleCode])`<br>`@@index([startDate])`<br>`@@index([endDate])`<br>`@@index([assignedById])`<br>`@@map("performance_targets")` | `@@index([userId])`<br>`@@index([roleCode])`<br>`@@index([startDate])`<br>`@@index([endDate])`<br>`@@index([assignedById])`<br>`@@index([scope, userId, startDate, endDate])`<br>`@@index([scope, teamId, startDate, endDate])`<br>`@@index([scope, clientId, startDate, endDate])`<br>`@@map("performance_targets")` |
| PerformanceTargetHistory | `@@index([targetId])`<br>`@@index([modifiedById])`<br>`@@index([changedAt])`<br>`@@map("performance_target_history")` | `@@index([targetId])`<br>`@@index([modifiedById])`<br>`@@index([changedAt])`<br>`@@map("performance_target_history")` |
| ReportGenerationJob | `@@index([reportType])`<br>`@@index([status])`<br>`@@index([requestedById])`<br>`@@index([createdAt])`<br>`@@map("report_generation_jobs")` | `@@index([reportType])`<br>`@@index([status])`<br>`@@index([requestedById])`<br>`@@index([createdAt])`<br>`@@map("report_generation_jobs")` |
| DocumentAsset | `@@index([storageKey])`<br>`@@index([entityType, entityId])`<br>`@@index([uploadedById])`<br>`@@index([deletedAt])`<br>`@@map("document_assets")` | `@@index([storageKey])`<br>`@@index([entityType, entityId])`<br>`@@index([uploadedById])`<br>`@@index([deletedAt])`<br>`@@map("document_assets")` |
| Skill | Absent | `@@map("skills")` |
| CandidateSkill | Absent | `@@id([candidateId, skillId])`<br>`@@index([skillId])`<br>`@@map("candidate_skills")` |
| CandidateEducation | Absent | `@@index([candidateId])`<br>`@@map("candidate_education")` |
| CandidateWorkExperience | Absent | `@@index([candidateId])`<br>`@@map("candidate_work_experience")` |
| CandidateSearchIndex | Absent | `@@fulltext([searchText])`<br>`@@map("candidate_search_index")` |
| RequirementSkill | Absent | `@@id([requirementId, skillId])`<br>`@@index([skillId, classification])`<br>`@@map("requirement_skills")` |
| RequirementSource | Absent | `@@index([requirementId])`<br>`@@map("requirement_sources")` |
| NotificationDelivery | Absent | `@@unique([notificationId, channel])`<br>`@@index([status, nextRetryAt])`<br>`@@map("notification_deliveries")` |
| CommunicationRecipient | Absent | `@@index([communicationId, type])`<br>`@@index([email])`<br>`@@map("communication_recipients")` |
| InterviewScheduleHistory | Absent | `@@index([roundId, changedAt])`<br>`@@map("interview_schedule_history")` |
| InterviewFeedback | Absent | `@@index([roundId, isCurrent])`<br>`@@map("interview_feedback")` |
| RequirementDocument | Absent | `@@index([requirementId])`<br>`@@map("requirement_documents")` |
| OfferDocument | Absent | `@@index([offerId])`<br>`@@map("offer_documents")` |
| CommunicationAttachment | Absent | `@@index([communicationId])`<br>`@@map("communication_attachments")` |
