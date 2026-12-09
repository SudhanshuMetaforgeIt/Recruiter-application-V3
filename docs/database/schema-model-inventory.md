# Current schema model inventory

61 Prisma models; 62 live tables including Prisma migration history. The System Administration V1.0 module adds exactly three approved models and reuses users/audit_logs. See system-configuration-implementation-report.md for the latest deployment, seed and verification.

| Module | Model / table | Primary key | Foreign keys | Unique constraints | Indexes |
|---|---|---|---|---|---|
| IAM | User / users | `id           BigInt    @id @default(autoincrement())` | — | `email        String    @unique @db.VarChar(255)` | `@@index([email])`<br>`@@index([isActive])`<br>`@@index([deletedAt])` |
| IAM | Role / roles | `id          BigInt   @id @default(autoincrement())` | — | `name        String   @unique @db.VarChar(50)`<br>`code        String   @unique @db.VarChar(50)` | — |
| IAM | Permission / permissions | `id          BigInt   @id @default(autoincrement())` | — | `name        String   @unique @db.VarChar(100)`<br>`code        String   @unique @db.VarChar(100)` | `@@index([module])`<br>`@@index([code])` |
| IAM | RolePermission / role_permissions | `@@id([roleId, permissionId])` | `role       Role       @relation(fields: [roleId], references: [id], onDelete: Restrict)`<br>`permission Permission @relation(fields: [permissionId], references: [id], onDelete: Restrict)` | — | — |
| IAM | UserRole / user_roles | `id         BigInt    @id @default(autoincrement())` | `user       User      @relation("UserAssignedRoles", fields: [userId], references: [id], onDelete: Restrict)`<br>`role       Role      @relation(fields: [roleId], references: [id], onDelete: Restrict)`<br>`assignedBy User?     @relation("UserRoleAssigner", fields: [assignedById], references: [id], onDelete: Restrict)` | — | `@@index([roleId])`<br>`@@index([userId, roleId, endedAt])` |
| IAM | Team / teams | `id          BigInt    @id @default(autoincrement())` | `lead               User?               @relation("TeamLead", fields: [leadId], references: [id], onDelete: Restrict)` | `name        String    @unique @db.VarChar(100)`<br>`code        String?   @unique @db.VarChar(50)` | `@@index([leadId])`<br>`@@index([isActive])` |
| IAM | UserTeam / team_members | `id      BigInt    @id @default(autoincrement())` | `user    User      @relation(fields: [userId], references: [id], onDelete: Restrict)`<br>`team    Team      @relation(fields: [teamId], references: [id], onDelete: Restrict)` | — | `@@index([teamId])`<br>`@@index([userId, teamId, endedAt])` |
| IAM | Session / user_sessions | `id             BigInt    @id @default(autoincrement())` | `user User @relation(fields: [userId], references: [id], onDelete: Restrict)` | `tokenHash      String    @unique @map("token_hash") @db.VarChar(255)` | `@@index([userId])`<br>`@@index([tokenHash])`<br>`@@index([expiresAt])`<br>`@@index([isValid])` |
| Candidate | Candidate / candidate_profiles | `id                      BigInt          @id @default(autoincrement())` | `createdBy      User                      @relation("CandidateCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)`<br>`updatedBy      User?                     @relation("CandidateUpdatedBy", fields: [updatedById], references: [id], onDelete: Restrict)` | `candidateCode           String          @unique @map("candidate_code") @db.VarChar(50)`<br>`email                   String          @unique @db.VarChar(255)` | `@@index([email])`<br>`@@index([phone])`<br>`@@index([status])`<br>`@@index([primarySkill])`<br>`@@index([createdById])`<br>`@@index([deletedAt])`<br>`@@index([firstName, lastName])`<br>`@@index([currentLocation])`<br>`@@index([currentCompany])`<br>`@@index([currentDesignation])`<br>`@@index([totalExperienceYears])` |
| Candidate | CandidateResume / candidate_resume_versions | `id            BigInt   @id @default(autoincrement())` | `candidate     Candidate               @relation(fields: [candidateId], references: [id], onDelete: Restrict)`<br>`uploadedBy    User                    @relation("ResumeUploadedBy", fields: [uploadedById], references: [id], onDelete: Restrict)` | `storageKey    String   @unique @map("storage_key") @db.VarChar(500)`<br>`@@unique([candidateId, version], name: "uq_candidate_resume_version")`<br>`@@unique([id, candidateId])` | `@@index([candidateId])`<br>`@@index([storageKey])`<br>`@@index([isCurrent])`<br>`@@index([uploadedById])`<br>`@@index([candidateId, createdAt(sort: Desc)])`<br>`@@fulltext([extractedText])` |
| Candidate | CandidateAiExtraction / candidate_ai_extractions | `id              BigInt                   @id @default(autoincrement())` | `candidate         Candidate?         @relation(fields: [candidateId], references: [id], onDelete: Restrict)`<br>`resume            CandidateResume    @relation(fields: [resumeId], references: [id], onDelete: Restrict)`<br>`reviewedBy        User?              @relation("CandidateAiExtractionReviewedBy", fields: [reviewedById], references: [id], onDelete: Restrict)`<br>`workflowExecution WorkflowExecution? @relation(fields: [aiExecutionId], references: [id], onDelete: Restrict)` | — | `@@index([candidateId])`<br>`@@index([resumeId])`<br>`@@index([reviewStatus])`<br>`@@index([reviewedById])`<br>`@@index([aiExecutionId])` |
| Requirement | Client / clients | `id          BigInt       @id @default(autoincrement())` | `createdBy                  User                        @relation("ClientCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)` | `name        String       @unique @db.VarChar(150)`<br>`code        String?      @unique @db.VarChar(50)` | `@@index([name])`<br>`@@index([code])`<br>`@@index([status])`<br>`@@index([createdById])`<br>`@@index([deletedAt])` |
| Requirement | ClientContact / client_contacts | `id          BigInt    @id @default(autoincrement())` | `client       Client        @relation(fields: [clientId], references: [id], onDelete: Restrict)` | — | `@@index([clientId])`<br>`@@index([email])`<br>`@@index([isPrimary])` |
| Requirement | Requirement / requirements | `id                       BigInt              @id @default(autoincrement())` | `client              Client                     @relation(fields: [clientId], references: [id], onDelete: Restrict)`<br>`clientContact       ClientContact?             @relation(fields: [clientContactId], references: [id], onDelete: Restrict)`<br>`createdBy           User                       @relation("RequirementCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)`<br>`lead                User?                      @relation("RequirementLead", fields: [leadId], references: [id], onDelete: Restrict)` | `requirementCode          String              @unique @map("requirement_code") @db.VarChar(30) // REQ-YYYY-DD-MM-NNNNNN` | `@@index([requirementCode])`<br>`@@index([clientId])`<br>`@@index([status])`<br>`@@index([priority])`<br>`@@index([createdById])`<br>`@@index([leadId])`<br>`@@index([deletedAt])` |
| Requirement | RequirementAssignment / requirement_assignments | `id             BigInt           @id @default(autoincrement())` | `requirement  Requirement  @relation(fields: [requirementId], references: [id], onDelete: Restrict)`<br>`recruiter    User         @relation("RequirementRecruiter", fields: [userId], references: [id], onDelete: Restrict)`<br>`assignedBy   User         @relation("RequirementAssignmentAssigner", fields: [assignedById], references: [id], onDelete: Restrict)`<br>`unassignedBy User?        @relation("RequirementAssignmentUnassigner", fields: [unassignedById], references: [id], onDelete: Restrict)` | — | `@@index([requirementId])`<br>`@@index([userId])`<br>`@@index([status])`<br>`@@index([assignedAt])`<br>`@@index([requirementId, userId, status])` |
| Requirement | RequirementStatusHistory / requirement_status_history | `id            BigInt             @id @default(autoincrement())` | `requirement Requirement @relation(fields: [requirementId], references: [id], onDelete: Restrict)`<br>`changedBy   User        @relation("RequirementStatusChanger", fields: [changedById], references: [id], onDelete: Restrict)` | — | `@@index([requirementId])`<br>`@@index([changedById])`<br>`@@index([changedAt])` |
| Requirement | RequirementAiExtraction / requirement_ai_extractions | `id                  BigInt    @id @default(autoincrement())` | `requirement       Requirement          @relation(fields: [requirementId], references: [id], onDelete: Restrict)`<br>`appliedBy         User?                @relation("RequirementAiAppliedBy", fields: [appliedById], references: [id], onDelete: Restrict)`<br>`workflowExecution WorkflowExecution?   @relation(fields: [aiExecutionId], references: [id], onDelete: Restrict)`<br>`source            RequirementSource?   @relation(fields: [sourceId], references: [id], onDelete: Restrict)`<br>`document          RequirementDocument? @relation(fields: [documentId], references: [id], onDelete: Restrict)` | — | `@@index([requirementId])`<br>`@@index([isAutoApplied])`<br>`@@index([aiExecutionId])` |
| Submission | Submission / submissions | `id                    BigInt           @id @default(autoincrement())` | `requirement             Requirement                 @relation(fields: [requirementId], references: [id], onDelete: Restrict)`<br>`candidate               Candidate                   @relation(fields: [candidateId], references: [id], onDelete: Restrict)`<br>`recruiter               User                        @relation("SubmissionRecruiter", fields: [recruiterId], references: [id], onDelete: Restrict)`<br>`resume                  CandidateResume             @relation(fields: [resumeId, candidateId], references: [id, candidateId], onDelete: Restrict)`<br>`leadReviewedBy          User?                       @relation("SubmissionLeadReviewedBy", fields: [leadReviewedById], references: [id], onDelete: Restrict)`<br>`submittedToClientBy     User?                       @relation("SubmissionClientSubmittedBy", fields: [submittedToClientById], references: [id], onDelete: Restrict)`<br>`assignment              RequirementAssignment?      @relation(fields: [assignmentId], references: [id], onDelete: Restrict)`<br>`vendorCandidateSource   VendorCandidateSource?      @relation(fields: [vendorCandidateSourceId, candidateId], references: [id, candidateId], onDelete: Restrict, onUpdate: Restrict)` | `@@unique([requirementId, candidateId], name: "uq_submission_requirement_candidate")` | `@@index([requirementId])`<br>`@@index([candidateId])`<br>`@@index([recruiterId])`<br>`@@index([resumeId])`<br>`@@index([status])`<br>`@@index([deletedAt])`<br>`@@index([vendorCandidateSourceId, candidateId])` |
| Submission | SubmissionProfileSnapshot / submission_profile_snapshots | `id                    BigInt   @id @default(autoincrement())` | `submission   Submission      @relation(fields: [submissionId], references: [id], onDelete: Restrict)`<br>`sentToClient Client          @relation(fields: [sentToClientId], references: [id], onDelete: Restrict)`<br>`sentBy       User            @relation("SnapshotSentBy", fields: [sentById], references: [id], onDelete: Restrict)`<br>`resume       CandidateResume @relation(fields: [resumeId], references: [id], onDelete: Restrict)` | `@@unique([submissionId, snapshotVersion])` | `@@index([submissionId])`<br>`@@index([sentToClientId])`<br>`@@index([sentAt])` |
| Submission | SubmissionAiMatch / submission_ai_matches | `id              BigInt   @id @default(autoincrement())` | `submission        Submission?        @relation(fields: [submissionId], references: [id], onDelete: Restrict)`<br>`requirement       Requirement        @relation(fields: [requirementId], references: [id], onDelete: Restrict)`<br>`candidate         Candidate          @relation(fields: [candidateId], references: [id], onDelete: Restrict)`<br>`resume            CandidateResume    @relation(fields: [resumeId, candidateId], references: [id, candidateId], onDelete: Restrict)`<br>`workflowExecution WorkflowExecution? @relation(fields: [aiExecutionId], references: [id], onDelete: Restrict)` | — | `@@index([submissionId])`<br>`@@index([requirementId])`<br>`@@index([candidateId])`<br>`@@index([resumeId])`<br>`@@index([overallScore])` |
| Submission | SubmissionStatusHistory / submission_status_history | `id           BigInt            @id @default(autoincrement())` | `submission Submission @relation(fields: [submissionId], references: [id], onDelete: Restrict)`<br>`changedBy  User       @relation("SubmissionStatusChanger", fields: [changedById], references: [id], onDelete: Restrict)` | — | `@@index([submissionId])`<br>`@@index([changedById])`<br>`@@index([changedAt])` |
| Interview | InterviewRound / interview_rounds | `id                BigInt             @id @default(autoincrement())` | `submission      Submission                 @relation(fields: [submissionId], references: [id], onDelete: Restrict)`<br>`scheduledBy     User                       @relation("InterviewScheduledBy", fields: [scheduledById], references: [id], onDelete: Restrict)`<br>`cancelledBy     User?                      @relation("InterviewCancelledBy", fields: [cancelledById], references: [id], onDelete: Restrict)`<br>`replacedRound   InterviewRound?            @relation("ReplacementInterviewRound", fields: [replacedRoundId], references: [id], onDelete: Restrict)` | — | `@@index([submissionId])`<br>`@@index([status])`<br>`@@index([isActive])`<br>`@@index([scheduledAt])`<br>`@@index([deletedAt])`<br>`@@index([submissionId, isActive])` |
| Offer | Offer / offers | `id                    BigInt      @id @default(autoincrement())` | `submission        Submission            @relation(fields: [submissionId], references: [id], onDelete: Restrict)`<br>`createdBy         User                  @relation("OfferCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)`<br>`updatedBy         User?                 @relation("OfferUpdatedBy", fields: [updatedById], references: [id], onDelete: Restrict)`<br>`replacedOffer     Offer?                @relation("ReplacementOffer", fields: [replacedOfferId], references: [id], onDelete: Restrict)` | `offerCode             String?     @unique @map("offer_code") @db.VarChar(50)`<br>`@@unique([submissionId, version])` | `@@index([submissionId])`<br>`@@index([isCurrent])`<br>`@@index([status])`<br>`@@index([validityDate])`<br>`@@index([joiningDate])`<br>`@@index([deletedAt])` |
| Offer | OfferOutcomeHistory / offer_status_history | `id           BigInt       @id @default(autoincrement())` | `offer      Offer @relation(fields: [offerId], references: [id], onDelete: Restrict)`<br>`recordedBy User  @relation("OfferOutcomeRecordedBy", fields: [recordedById], references: [id], onDelete: Restrict)` | — | `@@index([offerId])`<br>`@@index([eventDate])`<br>`@@index([recordedById])` |
| Communication | Communication / communication_logs | `id             BigInt                 @id @default(autoincrement())` | `user                 User?                     @relation("UserCommunications", fields: [userId], references: [id], onDelete: Restrict)`<br>`candidate            Candidate?                @relation(fields: [candidateId], references: [id], onDelete: Restrict)`<br>`requirement          Requirement?              @relation(fields: [requirementId], references: [id], onDelete: Restrict)`<br>`submission           Submission?               @relation(fields: [submissionId], references: [id], onDelete: Restrict)`<br>`client               Client?                   @relation(fields: [clientId], references: [id], onDelete: Restrict)`<br>`offer                Offer?                    @relation(fields: [offerId], references: [id], onDelete: Restrict)` | `graphMessageDedupKey String?                   @unique @map("graph_message_dedup_key") @db.Char(64)` | `@@index([direction])`<br>`@@index([channel])`<br>`@@index([status])`<br>`@@index([sender])`<br>`@@index([candidateId])`<br>`@@index([requirementId])`<br>`@@index([submissionId])`<br>`@@index([clientId])`<br>`@@index([deletedAt])`<br>`@@index([createdAt])`<br>`@@index([messageId])`<br>`@@index([conversationId])` |
| Communication | CommunicationAttempt / communication_attempts | `id                   BigInt         @id @default(autoincrement())` | `communication Communication @relation(fields: [communicationId], references: [id], onDelete: Restrict)` | `@@unique([communicationId, attemptNumber])` | `@@index([communicationId])`<br>`@@index([status])`<br>`@@index([attemptedAt])` |
| Notifications | Notification / notifications | `id              BigInt               @id @default(autoincrement())` | `recipientUser User                   @relation("UserNotifications", fields: [recipientUserId], references: [id], onDelete: Restrict)` | — | `@@index([recipientUserId])`<br>`@@index([isRead])`<br>`@@index([createdAt])`<br>`@@index([recipientUserId, isRead, createdAt(sort: Desc)])` |
| Notifications | NotificationDeliveryAttempt / notification_delivery_attempts | `id               BigInt               @id @default(autoincrement())` | `delivery         NotificationDelivery @relation(fields: [deliveryId], references: [id], onDelete: Restrict)` | `@@unique([deliveryId, attemptNumber])` | `@@index([deliveryId])`<br>`@@index([attemptNumber])`<br>`@@index([status])`<br>`@@index([attemptedAt])` |
| Logging | AuditLog / audit_logs | `id          BigInt   @id @default(autoincrement())` | `actor         User?   @relation("AuditLogActor", fields: [actorUserId], references: [id], onDelete: Restrict)` | — | `@@index([actorUserId])`<br>`@@index([action])`<br>`@@index([entityName])`<br>`@@index([entityId])`<br>`@@index([createdAt])`<br>`@@index([correlationId])` |
| Logging | ActivityLog / activity_logs | `id           BigInt   @id @default(autoincrement())` | `user          User    @relation("UserActivityLogs", fields: [userId], references: [id], onDelete: Restrict)` | — | `@@index([userId])`<br>`@@index([activityType])`<br>`@@index([createdAt])`<br>`@@index([correlationId])` |
| Logging | WorkflowExecution / workflow_executions | `id            BigInt         @id @default(autoincrement())` | `triggeredBy              User?                     @relation("WorkflowTriggeredBy", fields: [triggeredById], references: [id], onDelete: Restrict)` | — | `@@index([workflowName])`<br>`@@index([workflowType])`<br>`@@index([status])`<br>`@@index([triggeredById])`<br>`@@index([createdAt])`<br>`@@index([correlationId])` |
| Logging | TransactionLog / transaction_logs | `id              BigInt   @id @default(autoincrement())` | `actor         User?   @relation("TransactionLogActor", fields: [actorUserId], references: [id], onDelete: Restrict)` | — | `@@index([transactionType])`<br>`@@index([referenceType])`<br>`@@index([referenceId])`<br>`@@index([actorUserId])`<br>`@@index([createdAt])`<br>`@@index([correlationId])` |
| System Administration | SystemErrorLog / system_error_logs | `id             BigInt    @id @default(autoincrement())` | `user          User?   @relation("ErrorLogUser", fields: [userId], references: [id], onDelete: Restrict)`<br>`resolvedBy    User?   @relation("ErrorLogResolvedBy", fields: [resolvedById], references: [id], onDelete: Restrict)` | — | `@@index([errorCode])`<br>`@@index([source])`<br>`@@index([isResolved])`<br>`@@index([userId])`<br>`@@index([createdAt])`<br>`@@index([correlationId])` |
| Reports | PerformanceTarget / performance_targets | `id                       BigInt           @id @default(autoincrement())` | `user       User?                      @relation("UserPerformanceTargets", fields: [userId], references: [id], onDelete: Restrict, onUpdate: Restrict)`<br>`assignedBy User                       @relation("PerformanceTargetAssignedBy", fields: [assignedById], references: [id], onDelete: Restrict)`<br>`team       Team?                      @relation(fields: [teamId], references: [id], onDelete: Restrict, onUpdate: Restrict)`<br>`client     Client?                    @relation(fields: [clientId], references: [id], onDelete: Restrict, onUpdate: Restrict)` | — | `@@index([userId])`<br>`@@index([roleCode])`<br>`@@index([startDate])`<br>`@@index([endDate])`<br>`@@index([assignedById])`<br>`@@index([scope, userId, startDate, endDate])`<br>`@@index([scope, teamId, startDate, endDate])`<br>`@@index([scope, clientId, startDate, endDate])` |
| Reports | PerformanceTargetHistory / performance_target_history | `id             BigInt   @id @default(autoincrement())` | `target     PerformanceTarget @relation(fields: [targetId], references: [id], onDelete: Restrict)`<br>`modifiedBy User              @relation("TargetModifiedBy", fields: [modifiedById], references: [id], onDelete: Restrict)` | — | `@@index([targetId])`<br>`@@index([modifiedById])`<br>`@@index([changedAt])` |
| Reports | ReportGenerationJob / report_generation_jobs | `id             BigInt           @id @default(autoincrement())` | `requestedBy User @relation("ReportJobRequestedBy", fields: [requestedById], references: [id], onDelete: Restrict)` | — | `@@index([reportType])`<br>`@@index([status])`<br>`@@index([requestedById])`<br>`@@index([createdAt])` |
| Shared | DocumentAsset / document_assets | `id               BigInt    @id @default(autoincrement())` | `uploadedBy User @relation("DocumentAssetUploadedBy", fields: [uploadedById], references: [id], onDelete: Restrict)` | `storageKey       String    @unique @map("storage_key") @db.VarChar(500)` | `@@index([storageKey])`<br>`@@index([entityType, entityId])`<br>`@@index([uploadedById])`<br>`@@index([deletedAt])` |
| Candidate | Skill / skills | `id           BigInt             @id @default(autoincrement())` | — | `name         String             @unique @db.VarChar(150)` | — |
| Candidate | CandidateSkill / candidate_skills | `@@id([candidateId, skillId])` | `candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)`<br>`skill       Skill     @relation(fields: [skillId], references: [id], onDelete: Restrict)` | — | `@@index([skillId])` |
| Candidate | CandidateEducation / candidate_education | `id            BigInt    @id @default(autoincrement())` | `candidate     Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | — | `@@index([candidateId])` |
| Candidate | CandidateWorkExperience / candidate_work_experience | `id          BigInt    @id @default(autoincrement())` | `candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | — | `@@index([candidateId])` |
| Candidate | CandidateSearchIndex / candidate_search_index | `candidateId BigInt    @id @map("candidate_id")` | `candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)` | — | `@@fulltext([searchText])` |
| Requirement | RequirementSkill / requirement_skills | `@@id([requirementId, skillId])` | `requirement    Requirement         @relation(fields: [requirementId], references: [id], onDelete: Restrict)`<br>`skill          Skill               @relation(fields: [skillId], references: [id], onDelete: Restrict)` | — | `@@index([skillId, classification])` |
| Requirement | RequirementSource / requirement_sources | `id              BigInt                    @id @default(autoincrement())` | `requirement     Requirement               @relation(fields: [requirementId], references: [id], onDelete: Restrict)` | — | `@@index([requirementId])` |
| Notifications | NotificationDelivery / notification_deliveries | `id             BigInt                        @id @default(autoincrement())` | `notification   Notification                  @relation(fields: [notificationId], references: [id], onDelete: Restrict)` | `@@unique([notificationId, channel])` | `@@index([status, nextRetryAt])` |
| Communication | CommunicationRecipient / communication_recipients | `id              BigInt        @id @default(autoincrement())` | `communication   Communication @relation(fields: [communicationId], references: [id], onDelete: Restrict)` | — | `@@index([communicationId, type])`<br>`@@index([email])` |
| Interview | InterviewScheduleHistory / interview_schedule_history | `id              BigInt          @id @default(autoincrement())` | `round           InterviewRound  @relation(fields: [roundId], references: [id], onDelete: Restrict)`<br>`changedBy       User            @relation(fields: [changedById], references: [id], onDelete: Restrict)` | — | `@@index([roundId, changedAt])` |
| Interview | InterviewFeedback / interview_feedback | `id           BigInt           @id @default(autoincrement())` | `round        InterviewRound   @relation(fields: [roundId], references: [id], onDelete: Restrict)`<br>`recordedBy   User             @relation(fields: [recordedById], references: [id], onDelete: Restrict)` | — | `@@index([roundId, isCurrent])` |
| Requirement | RequirementDocument / requirement_documents | `id            BigInt                    @id @default(autoincrement())` | `parent        Requirement               @relation(fields: [requirementId], references: [id], onDelete: Restrict)`<br>`uploadedBy    User                      @relation(fields: [uploadedById], references: [id], onDelete: Restrict)` | `storageKey    String                    @unique @map("storage_key") @db.VarChar(500)` | `@@index([requirementId])` |
| Offer | OfferDocument / offer_documents | `id            BigInt   @id @default(autoincrement())` | `parent        Offer    @relation(fields: [offerId], references: [id], onDelete: Restrict)`<br>`uploadedBy    User     @relation(fields: [uploadedById], references: [id], onDelete: Restrict)` | `storageKey    String   @unique @map("storage_key") @db.VarChar(500)` | `@@index([offerId])` |
| Communication | CommunicationAttachment / communication_attachments | `id              BigInt        @id @default(autoincrement())` | `parent          Communication @relation(fields: [communicationId], references: [id], onDelete: Restrict)`<br>`uploadedBy      User          @relation(fields: [uploadedById], references: [id], onDelete: Restrict)` | `storageKey      String        @unique @map("storage_key") @db.VarChar(500)` | `@@index([communicationId])` |
| Vendor | Vendor / vendors | `id                BigInt                   @id @default(autoincrement())` | — | `vendorCode        String                   @unique @map("vendor_code") @db.VarChar(50)` | `@@index([accountStatus, deletedAt])` |
| Vendor | VendorUser / vendor_users | `id               BigInt   @id @default(autoincrement())` | `vendor           Vendor   @relation(fields: [vendorId], references: [id], onDelete: Restrict)`<br>`user             User     @relation(fields: [userId], references: [id], onDelete: Restrict)` | `userId           BigInt   @unique @map("user_id")`<br>`@@unique([vendorId, userId])` | `@@index([vendorId, isActive])` |
| Vendor | VendorContact / vendor_contacts | `id                  BigInt   @id @default(autoincrement())` | `vendor              Vendor   @relation(fields: [vendorId], references: [id], onDelete: Restrict)` | — | `@@index([normalizedEmail])`<br>`@@index([emailDomain])`<br>`@@index([emailDomain, isActive, allowDomainMatching])` |
| Vendor | VendorRequirementShare / vendor_requirement_shares | `id            BigInt                 @id @default(autoincrement())` | `vendor        Vendor                 @relation(fields: [vendorId], references: [id], onDelete: Restrict)`<br>`requirement   Requirement            @relation(fields: [requirementId], references: [id], onDelete: Restrict)`<br>`sharedBy      User                   @relation("VendorShareCreator", fields: [sharedById], references: [id], onDelete: Restrict)`<br>`withdrawnBy   User?                  @relation("VendorShareWithdrawer", fields: [withdrawnById], references: [id], onDelete: Restrict)` | — | `@@index([vendorId, shareStatus])`<br>`@@index([requirementId, shareStatus])` |
| Vendor | VendorResponseRecord / vendor_response_records | `id                       BigInt                         @id @default(autoincrement())` | `vendor                   Vendor?                        @relation(fields: [vendorId], references: [id], onDelete: Restrict)`<br>`share                    VendorRequirementShare?        @relation(fields: [vendorRequirementShareId], references: [id], onDelete: Restrict)`<br>`communication            Communication                  @relation(fields: [communicationLogId], references: [id], onDelete: Restrict)`<br>`requirement              Requirement?                   @relation(fields: [matchedRequirementId], references: [id], onDelete: Restrict)` | `communicationLogId       BigInt                         @unique @map("communication_log_id")` | `@@index([vendorId, receivedAt])`<br>`@@index([processingStatus, receivedAt])` |
| Vendor | VendorCandidateSource / vendor_candidate_sources | `id                      BigInt                      @id @default(autoincrement())` | `response                VendorResponseRecord        @relation(fields: [vendorResponseRecordId], references: [id], onDelete: Restrict)`<br>`candidate               Candidate?                  @relation(fields: [candidateId], references: [id], onDelete: Restrict, onUpdate: Restrict)`<br>`resume                  CandidateResume?            @relation(fields: [resumeVersionId, candidateId], references: [id, candidateId], onDelete: Restrict, onUpdate: Restrict)`<br>`reviewedBy              User?                       @relation("VendorCandidateReviewer", fields: [reviewedById], references: [id], onDelete: Restrict)` | `@@unique([id, candidateId])` | `@@index([candidateId])`<br>`@@index([reviewStatus])`<br>`@@index([vendorResponseRecordId])` |
| Vendor | VendorAiExtraction / vendor_ai_extractions | `id                     BigInt                 @id @default(autoincrement())` | `response               VendorResponseRecord   @relation(fields: [vendorResponseRecordId], references: [id], onDelete: Restrict)` | `@@unique([vendorResponseRecordId, extractionVersion])` | `@@index([processingStatus, createdAt])` |
| System Administration | SystemConfigCategory / system_config_categories | `id             BigInt                @id @default(autoincrement())` | — | `categoryKey    String                @unique @map("category_key") @db.VarChar(100)` | — |
| System Administration | SystemConfiguration / system_configurations | `id              BigInt               @id @default(autoincrement())` | `category        SystemConfigCategory @relation(fields: [categoryId], references: [id], onDelete: Restrict)`<br>`updatedBy       User?                @relation("SystemConfigurationUpdater", fields: [updatedById], references: [id], onDelete: Restrict)` | `configKey       String               @unique @map("config_key") @db.VarChar(150)` | `@@index([categoryId, isActive])`<br>`@@index([updatedById])` |
| System Administration | SystemFeatureToggle / system_feature_toggles | `id          BigInt               @id @default(autoincrement())` | `category    SystemConfigCategory @relation(fields: [categoryId], references: [id], onDelete: Restrict)`<br>`updatedBy   User?                @relation("SystemFeatureUpdater", fields: [updatedById], references: [id], onDelete: Restrict)` | `featureKey  String               @unique @map("feature_key") @db.VarChar(150)` | `@@index([categoryId])`<br>`@@index([updatedById])` |

## Every implemented field and relation

Native types, precision, nullability, defaults and referential actions follow. MySQL-only CHECKs and functional indexes remain in immutable migration SQL and are verified independently by db:audit.

### User

```prisma
model User {
  id           BigInt    @id @default(autoincrement())
  email        String    @unique @db.VarChar(255)
  passwordHash String    @map("password_hash") @db.VarChar(255)
  firstName    String    @map("first_name") @db.VarChar(100)
  lastName     String    @map("last_name") @db.VarChar(100)
  phone        String?   @db.VarChar(50)
  isActive     Boolean   @default(true) @map("is_active")
  isSuperAdmin Boolean   @default(false) @map("is_super_admin")
  lastLoginAt  DateTime? @map("last_login_at") @db.DateTime(3)
  createdAt    DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt    DateTime  @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt    DateTime? @map("deleted_at") @db.DateTime(3)

  // IAM Relations
  userRoles     UserRole[] @relation("UserAssignedRoles")
  assignedRoles UserRole[] @relation("UserRoleAssigner")
  userTeams     UserTeam[]
  ledTeams      Team[]     @relation("TeamLead")
  sessions      Session[]

  // Operational Relations across modules
  createdCandidates                Candidate[]                 @relation("CandidateCreatedBy")
  updatedCandidates                Candidate[]                 @relation("CandidateUpdatedBy")
  uploadedResumes                  CandidateResume[]           @relation("ResumeUploadedBy")
  reviewedCandidateAiExtractions   CandidateAiExtraction[]     @relation("CandidateAiExtractionReviewedBy")
  createdClients                   Client[]                    @relation("ClientCreatedBy")
  createdRequirements              Requirement[]               @relation("RequirementCreatedBy")
  ledRequirements                  Requirement[]               @relation("RequirementLead")
  recruiterAssignments             RequirementAssignment[]     @relation("RequirementRecruiter")
  createdRequirementAssignments    RequirementAssignment[]     @relation("RequirementAssignmentAssigner")
  unassignedRequirementAssignments RequirementAssignment[]     @relation("RequirementAssignmentUnassigner")
  requirementStatusChanges         RequirementStatusHistory[]  @relation("RequirementStatusChanger")
  appliedRequirementAiExtractions  RequirementAiExtraction[]   @relation("RequirementAiAppliedBy")
  recruiterSubmissions             Submission[]                @relation("SubmissionRecruiter")
  leadReviewedSubmissions          Submission[]                @relation("SubmissionLeadReviewedBy")
  clientSubmittedSubmissions       Submission[]                @relation("SubmissionClientSubmittedBy")
  sentSubmissionSnapshots          SubmissionProfileSnapshot[] @relation("SnapshotSentBy")
  submissionStatusChanges          SubmissionStatusHistory[]   @relation("SubmissionStatusChanger")
  scheduledInterviews              InterviewRound[]            @relation("InterviewScheduledBy")
  cancelledInterviews              InterviewRound[]            @relation("InterviewCancelledBy")
  createdOffers                    Offer[]                     @relation("OfferCreatedBy")
  updatedOffers                    Offer[]                     @relation("OfferUpdatedBy")
  recordedOfferOutcomes            OfferOutcomeHistory[]       @relation("OfferOutcomeRecordedBy")
  communications                   Communication[]             @relation("UserCommunications")
  notifications                    Notification[]              @relation("UserNotifications")
  auditLogs                        AuditLog[]                  @relation("AuditLogActor")
  activityLogs                     ActivityLog[]               @relation("UserActivityLogs")
  triggeredWorkflows               WorkflowExecution[]         @relation("WorkflowTriggeredBy")
  transactionLogs                  TransactionLog[]            @relation("TransactionLogActor")
  systemErrorLogs                  SystemErrorLog[]            @relation("ErrorLogUser")
  resolvedSystemErrorLogs          SystemErrorLog[]            @relation("ErrorLogResolvedBy")
  performanceTargets               PerformanceTarget[]         @relation("UserPerformanceTargets")
  assignedPerformanceTargets       PerformanceTarget[]         @relation("PerformanceTargetAssignedBy")
  modifiedPerformanceTargetHistory PerformanceTargetHistory[]  @relation("TargetModifiedBy")
  requestedReportJobs              ReportGenerationJob[]       @relation("ReportJobRequestedBy")
  uploadedDocuments                DocumentAsset[]             @relation("DocumentAssetUploadedBy")
  interviewScheduleChanges         InterviewScheduleHistory[]
  interviewFeedback                InterviewFeedback[]
  requirementDocuments             RequirementDocument[]
  offerDocuments                   OfferDocument[]
  communicationAttachments         CommunicationAttachment[]
  vendorMembership                 VendorUser?
  vendorSharesCreated              VendorRequirementShare[]    @relation("VendorShareCreator")
  vendorSharesWithdrawn            VendorRequirementShare[]    @relation("VendorShareWithdrawer")
  vendorCandidateReviews           VendorCandidateSource[]     @relation("VendorCandidateReviewer")
  updatedSystemConfigurations      SystemConfiguration[]       @relation("SystemConfigurationUpdater")
  updatedSystemFeatureToggles      SystemFeatureToggle[]       @relation("SystemFeatureUpdater")

  @@index([email])
  @@index([isActive])
  @@index([deletedAt])
  @@map("users")
}
```

### Role

```prisma
model Role {
  id          BigInt   @id @default(autoincrement())
  name        String   @unique @db.VarChar(50)
  code        String   @unique @db.VarChar(50)
  description String?  @db.VarChar(255)
  isSystem    Boolean  @default(false) @map("is_system")
  createdAt   DateTime @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt   DateTime @updatedAt @map("updated_at") @db.DateTime(3)

  userRoles       UserRole[]
  rolePermissions RolePermission[]

  @@map("roles")
}
```

### Permission

```prisma
model Permission {
  id          BigInt   @id @default(autoincrement())
  name        String   @unique @db.VarChar(100)
  code        String   @unique @db.VarChar(100)
  module      String   @db.VarChar(50)
  description String?  @db.VarChar(255)
  createdAt   DateTime @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt   DateTime @updatedAt @map("updated_at") @db.DateTime(3)

  rolePermissions RolePermission[]

  @@index([module])
  @@index([code])
  @@map("permissions")
}
```

### RolePermission

```prisma
model RolePermission {
  roleId       BigInt   @map("role_id")
  permissionId BigInt   @map("permission_id")
  assignedAt   DateTime @default(now()) @map("assigned_at") @db.DateTime(3)

  role       Role       @relation(fields: [roleId], references: [id], onDelete: Restrict)
  permission Permission @relation(fields: [permissionId], references: [id], onDelete: Restrict)

  @@id([roleId, permissionId])
  @@map("role_permissions")
}
```

### UserRole

```prisma
model UserRole {
  userId       BigInt   @map("user_id")
  roleId       BigInt   @map("role_id")
  assignedAt   DateTime @default(now()) @map("assigned_at") @db.DateTime(3)
  assignedById BigInt?  @map("assigned_by_id")

  user       User      @relation("UserAssignedRoles", fields: [userId], references: [id], onDelete: Restrict)
  role       Role      @relation(fields: [roleId], references: [id], onDelete: Restrict)
  assignedBy User?     @relation("UserRoleAssigner", fields: [assignedById], references: [id], onDelete: Restrict)
  id         BigInt    @id @default(autoincrement())
  endedAt    DateTime? @map("ended_at") @db.DateTime(3)

  @@index([roleId])
  @@index([userId, roleId, endedAt])
  @@map("user_roles")
}
```

### Team

```prisma
model Team {
  id          BigInt    @id @default(autoincrement())
  name        String    @unique @db.VarChar(100)
  code        String?   @unique @db.VarChar(50)
  description String?   @db.Text
  leadId      BigInt?   @map("lead_id")
  isActive    Boolean   @default(true) @map("is_active")
  createdAt   DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt   DateTime  @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt   DateTime? @map("deleted_at") @db.DateTime(3)

  lead               User?               @relation("TeamLead", fields: [leadId], references: [id], onDelete: Restrict)
  userTeams          UserTeam[]
  performanceTargets PerformanceTarget[]

  @@index([leadId])
  @@index([isActive])
  @@map("teams")
}
```

### UserTeam

```prisma
model UserTeam {
  userId    BigInt   @map("user_id")
  teamId    BigInt   @map("team_id")
  isPrimary Boolean  @default(false) @map("is_primary")
  joinedAt  DateTime @default(now()) @map("joined_at") @db.DateTime(3)

  user    User      @relation(fields: [userId], references: [id], onDelete: Restrict)
  team    Team      @relation(fields: [teamId], references: [id], onDelete: Restrict)
  id      BigInt    @id @default(autoincrement())
  endedAt DateTime? @map("ended_at") @db.DateTime(3)

  @@index([teamId])
  @@index([userId, teamId, endedAt])
  @@map("team_members")
}
```

### Session

```prisma
model Session {
  id             BigInt    @id @default(autoincrement())
  userId         BigInt    @map("user_id")
  tokenHash      String    @unique @map("token_hash") @db.VarChar(255)
  ipAddress      String?   @map("ip_address") @db.VarChar(45)
  userAgent      String?   @map("user_agent") @db.Text
  isValid        Boolean   @default(true) @map("is_valid")
  expiresAt      DateTime  @map("expires_at") @db.DateTime(3)
  lastActivityAt DateTime? @map("last_activity_at") @db.DateTime(3)
  createdAt      DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt      DateTime  @updatedAt @map("updated_at") @db.DateTime(3)

  user User @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@index([userId])
  @@index([tokenHash])
  @@index([expiresAt])
  @@index([isValid])
  @@map("user_sessions")
}
```

### Candidate

```prisma
model Candidate {
  id                      BigInt          @id @default(autoincrement())
  candidateCode           String          @unique @map("candidate_code") @db.VarChar(50)
  firstName               String          @map("first_name") @db.VarChar(100)
  lastName                String          @map("last_name") @db.VarChar(100)
  email                   String          @unique @db.VarChar(255)
  phone                   String          @db.VarChar(50)
  alternatePhone          String?         @map("alternate_phone") @db.VarChar(50)
  currentLocation         String?         @map("current_location") @db.VarChar(150)
  preferredLocation       String?         @map("preferred_location") @db.VarChar(150)
  totalExperienceYears    Decimal?        @map("total_experience_years") @db.Decimal(4, 2)
  relevantExperienceYears Decimal?        @map("relevant_experience_years") @db.Decimal(4, 2)
  currentCompany          String?         @map("current_company") @db.VarChar(200)
  currentDesignation      String?         @map("current_designation") @db.VarChar(200)
  currentCtc              Decimal?        @map("current_ctc") @db.Decimal(12, 2)
  expectedCtc             Decimal?        @map("expected_ctc") @db.Decimal(12, 2)
  currency                String          @default("INR") @db.VarChar(10)
  noticePeriodDays        Int?            @map("notice_period_days")
  primarySkill            String?         @map("primary_skill") @db.VarChar(150)
  status                  CandidateStatus @default(ACTIVE)
  source                  String?         @db.VarChar(100)
  summary                 String?         @db.Text
  createdById             BigInt          @map("created_by_id")
  updatedById             BigInt?         @map("updated_by_id")
  createdAt               DateTime        @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt               DateTime        @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt               DateTime?       @map("deleted_at") @db.DateTime(3)

  createdBy      User                      @relation("CandidateCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)
  updatedBy      User?                     @relation("CandidateUpdatedBy", fields: [updatedById], references: [id], onDelete: Restrict)
  resumes        CandidateResume[]
  aiExtractions  CandidateAiExtraction[]
  submissions    Submission[]
  aiMatches      SubmissionAiMatch[]
  communications Communication[]
  skills         CandidateSkill[]
  education      CandidateEducation[]
  workExperience CandidateWorkExperience[]
  searchIndex    CandidateSearchIndex?
  vendorSources  VendorCandidateSource[]

  @@index([email])
  @@index([phone])
  @@index([status])
  @@index([primarySkill])
  @@index([createdById])
  @@index([deletedAt])
  @@index([firstName, lastName])
  @@index([currentLocation])
  @@index([currentCompany])
  @@index([currentDesignation])
  @@index([totalExperienceYears])
  @@map("candidate_profiles")
}
```

### CandidateResume

```prisma
model CandidateResume {
  id            BigInt   @id @default(autoincrement())
  candidateId   BigInt   @map("candidate_id")
  version       Int      @default(0) // Starts at 0, immutable incremental version
  fileName      String   @map("file_name") @db.VarChar(255)
  storageKey    String   @unique @map("storage_key") @db.VarChar(500)
  mimeType      String   @map("mime_type") @db.VarChar(100)
  fileSizeBytes BigInt   @map("file_size_bytes")
  fileHash      String?  @map("file_hash") @db.VarChar(128)
  isCurrent     Boolean  @default(true) @map("is_current")
  uploadedById  BigInt   @map("uploaded_by_id")
  createdAt     DateTime @default(now()) @map("created_at") @db.DateTime(3)

  candidate     Candidate               @relation(fields: [candidateId], references: [id], onDelete: Restrict)
  uploadedBy    User                    @relation("ResumeUploadedBy", fields: [uploadedById], references: [id], onDelete: Restrict)
  aiExtractions CandidateAiExtraction[]
  submissions   Submission[]
  aiMatches     SubmissionAiMatch[]
  extractedText String?                 @map("extracted_text") @db.LongText

  snapshots     SubmissionProfileSnapshot[]
  vendorSources VendorCandidateSource[]

  @@unique([candidateId, version], name: "uq_candidate_resume_version")
  @@unique([id, candidateId])
  @@index([candidateId])
  @@index([storageKey])
  @@index([isCurrent])
  @@index([uploadedById])
  @@index([candidateId, createdAt(sort: Desc)])
  @@fulltext([extractedText])
  @@map("candidate_resume_versions")
}
```

### CandidateAiExtraction

```prisma
model CandidateAiExtraction {
  id              BigInt                   @id @default(autoincrement())
  candidateId     BigInt?                  @map("candidate_id")
  resumeId        BigInt                   @map("resume_id") // Exact resume version reference
  rawExtraction   Json?                    @map("raw_extraction")
  parsedData      Json?                    @map("parsed_data")
  confidenceScore Decimal?                 @map("confidence_score") @db.Decimal(5, 2)
  reviewStatus    AiExtractionReviewStatus @default(PENDING_REVIEW) @map("review_status")
  reviewedById    BigInt?                  @map("reviewed_by_id")
  reviewedAt      DateTime?                @map("reviewed_at") @db.DateTime(3)
  reviewNotes     String?                  @map("review_notes") @db.Text
  aiExecutionId   BigInt?                  @map("ai_execution_id")
  createdAt       DateTime                 @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt       DateTime                 @updatedAt @map("updated_at") @db.DateTime(3)

  candidate         Candidate?         @relation(fields: [candidateId], references: [id], onDelete: Restrict)
  resume            CandidateResume    @relation(fields: [resumeId], references: [id], onDelete: Restrict)
  reviewedBy        User?              @relation("CandidateAiExtractionReviewedBy", fields: [reviewedById], references: [id], onDelete: Restrict)
  workflowExecution WorkflowExecution? @relation(fields: [aiExecutionId], references: [id], onDelete: Restrict)
  errorMessage      String?            @map("error_message") @db.Text

  @@index([candidateId])
  @@index([resumeId])
  @@index([reviewStatus])
  @@index([reviewedById])
  @@index([aiExecutionId])
  @@map("candidate_ai_extractions")
}
```

### Client

```prisma
model Client {
  id          BigInt       @id @default(autoincrement())
  name        String       @unique @db.VarChar(150)
  code        String?      @unique @db.VarChar(50)
  industry    String?      @db.VarChar(100)
  website     String?      @db.VarChar(255)
  status      ClientStatus @default(ACTIVE)
  tier        String?      @db.VarChar(50)
  createdById BigInt       @map("created_by_id")
  createdAt   DateTime     @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt   DateTime     @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt   DateTime?    @map("deleted_at") @db.DateTime(3)

  createdBy                  User                        @relation("ClientCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)
  contacts                   ClientContact[]
  requirements               Requirement[]
  submissionProfileSnapshots SubmissionProfileSnapshot[]
  communications             Communication[]
  performanceTargets         PerformanceTarget[]

  @@index([name])
  @@index([code])
  @@index([status])
  @@index([createdById])
  @@index([deletedAt])
  @@map("clients")
}
```

### ClientContact

```prisma
model ClientContact {
  id          BigInt    @id @default(autoincrement())
  clientId    BigInt    @map("client_id")
  name        String    @db.VarChar(100)
  email       String    @db.VarChar(255)
  phone       String?   @db.VarChar(50)
  designation String?   @db.VarChar(100)
  isPrimary   Boolean   @default(false) @map("is_primary")
  createdAt   DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt   DateTime  @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt   DateTime? @map("deleted_at") @db.DateTime(3)

  client       Client        @relation(fields: [clientId], references: [id], onDelete: Restrict)
  requirements Requirement[]

  @@index([clientId])
  @@index([email])
  @@index([isPrimary])
  @@map("client_contacts")
}
```

### Requirement

```prisma
model Requirement {
  id                       BigInt              @id @default(autoincrement())
  requirementCode          String              @unique @map("requirement_code") @db.VarChar(30) // REQ-YYYY-DD-MM-NNNNNN
  clientId                 BigInt              @map("client_id")
  clientContactId          BigInt?             @map("client_contact_id")
  title                    String              @db.VarChar(255)
  department               String?             @db.VarChar(150)
  jobDescriptionRaw        String?             @map("job_description_raw") @db.LongText
  jobDescriptionStorageKey String?             @map("job_description_storage_key") @db.VarChar(500)
  numberOfPositions        Int                 @default(1) @map("number_of_positions")
  minExperienceYears       Decimal?            @map("min_experience_years") @db.Decimal(4, 2)
  maxExperienceYears       Decimal?            @map("max_experience_years") @db.Decimal(4, 2)
  minSalary                Decimal?            @map("min_salary") @db.Decimal(12, 2)
  maxSalary                Decimal?            @map("max_salary") @db.Decimal(12, 2)
  currency                 String              @default("INR") @db.VarChar(10)
  qualification            String?             @db.VarChar(255)
  workMode                 WorkMode            @default(HYBRID) @map("work_mode")
  location                 String?             @db.VarChar(200)
  priority                 RequirementPriority @default(MEDIUM)
  status                   RequirementStatus   @default(NEW)
  targetClosureDate        DateTime?           @map("target_closure_date") @db.DateTime(3)
  closedAt                 DateTime?           @map("closed_at") @db.DateTime(3)
  createdById              BigInt              @map("created_by_id")
  leadId                   BigInt?             @map("lead_id")
  createdAt                DateTime            @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt                DateTime            @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt                DateTime?           @map("deleted_at") @db.DateTime(3)

  client              Client                     @relation(fields: [clientId], references: [id], onDelete: Restrict)
  clientContact       ClientContact?             @relation(fields: [clientContactId], references: [id], onDelete: Restrict)
  createdBy           User                       @relation("RequirementCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)
  lead                User?                      @relation("RequirementLead", fields: [leadId], references: [id], onDelete: Restrict)
  assignments         RequirementAssignment[]
  statusHistory       RequirementStatusHistory[]
  aiExtractions       RequirementAiExtraction[]
  submissions         Submission[]
  aiMatches           SubmissionAiMatch[]
  communications      Communication[]
  filledPositionCount Int                        @default(0) @map("filled_position_count")
  skills              RequirementSkill[]
  documents           RequirementDocument[]
  sources             RequirementSource[]
  vendorShares        VendorRequirementShare[]
  vendorResponses     VendorResponseRecord[]

  @@index([requirementCode])
  @@index([clientId])
  @@index([status])
  @@index([priority])
  @@index([createdById])
  @@index([leadId])
  @@index([deletedAt])
  @@map("requirements")
}
```

### RequirementAssignment

```prisma
model RequirementAssignment {
  id             BigInt           @id @default(autoincrement())
  requirementId  BigInt           @map("requirement_id")
  userId         BigInt           @map("user_id") // Assigned Recruiter
  assignedById   BigInt           @map("assigned_by_id") // Assigning user or self
  assignmentType AssignmentType   @default(MANUAL) @map("assignment_type")
  status         AssignmentStatus @default(ACTIVE)
  assignedAt     DateTime         @default(now()) @map("assigned_at") @db.DateTime(3)
  unassignedAt   DateTime?        @map("unassigned_at") @db.DateTime(3)
  unassignedById BigInt?          @map("unassigned_by_id")
  notes          String?          @db.Text

  requirement  Requirement  @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  recruiter    User         @relation("RequirementRecruiter", fields: [userId], references: [id], onDelete: Restrict)
  assignedBy   User         @relation("RequirementAssignmentAssigner", fields: [assignedById], references: [id], onDelete: Restrict)
  unassignedBy User?        @relation("RequirementAssignmentUnassigner", fields: [unassignedById], references: [id], onDelete: Restrict)
  submissions  Submission[]

  @@index([requirementId])
  @@index([userId])
  @@index([status])
  @@index([assignedAt])
  @@index([requirementId, userId, status])
  @@map("requirement_assignments")
}
```

### RequirementStatusHistory

```prisma
model RequirementStatusHistory {
  id            BigInt             @id @default(autoincrement())
  requirementId BigInt             @map("requirement_id")
  fromStatus    RequirementStatus? @map("from_status")
  toStatus      RequirementStatus  @map("to_status")
  changedById   BigInt             @map("changed_by_id")
  reason        String?            @db.Text
  changedAt     DateTime           @default(now()) @map("changed_at") @db.DateTime(3)

  requirement Requirement @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  changedBy   User        @relation("RequirementStatusChanger", fields: [changedById], references: [id], onDelete: Restrict)

  @@index([requirementId])
  @@index([changedById])
  @@index([changedAt])
  @@map("requirement_status_history")
}
```

### RequirementAiExtraction

```prisma
model RequirementAiExtraction {
  id                  BigInt    @id @default(autoincrement())
  requirementId       BigInt    @map("requirement_id")
  rawExtraction       Json?     @map("raw_extraction")
  extractedSkills     Json?     @map("extracted_skills")
  extractedExperience Json?     @map("extracted_experience")
  extractedSalary     Json?     @map("extracted_salary")
  extractedDetails    Json?     @map("extracted_details")
  isAutoApplied       Boolean   @default(false) @map("is_auto_applied")
  appliedAt           DateTime? @map("applied_at") @db.DateTime(3)
  appliedById         BigInt?   @map("applied_by_id")
  aiExecutionId       BigInt?   @map("ai_execution_id")
  createdAt           DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt           DateTime  @updatedAt @map("updated_at") @db.DateTime(3)

  requirement       Requirement          @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  appliedBy         User?                @relation("RequirementAiAppliedBy", fields: [appliedById], references: [id], onDelete: Restrict)
  workflowExecution WorkflowExecution?   @relation(fields: [aiExecutionId], references: [id], onDelete: Restrict)
  sourceId          BigInt?              @map("source_id")
  documentId        BigInt?              @map("document_id")
  source            RequirementSource?   @relation(fields: [sourceId], references: [id], onDelete: Restrict)
  document          RequirementDocument? @relation(fields: [documentId], references: [id], onDelete: Restrict)
  errorMessage      String?              @map("error_message") @db.Text
  appliedValues     Json?                @map("applied_values")

  @@index([requirementId])
  @@index([isAutoApplied])
  @@index([aiExecutionId])
  @@map("requirement_ai_extractions")
}
```

### Submission

```prisma
model Submission {
  id                    BigInt           @id @default(autoincrement())
  requirementId         BigInt           @map("requirement_id")
  candidateId           BigInt           @map("candidate_id")
  recruiterId           BigInt           @map("recruiter_id")
  resumeId              BigInt           @map("resume_id") // Exact resume version used
  status                SubmissionStatus @default(DRAFT)
  proposedBillRate      Decimal?         @map("proposed_bill_rate") @db.Decimal(12, 2)
  proposedPayRate       Decimal?         @map("proposed_pay_rate") @db.Decimal(12, 2)
  currency              String           @default("INR") @db.VarChar(10)
  currentRound          Int              @default(0) @map("current_round")
  leadReviewNotes       String?          @map("lead_review_notes") @db.Text
  leadReviewedById      BigInt?          @map("lead_reviewed_by_id")
  leadReviewedAt        DateTime?        @map("lead_reviewed_at") @db.DateTime(3)
  clientRejectionReason String?          @map("client_rejection_reason") @db.Text
  clientRejectedAt      DateTime?        @map("client_rejected_at") @db.DateTime(3)
  clientFeedback        String?          @map("client_feedback") @db.Text
  submittedToClientAt   DateTime?        @map("submitted_to_client_at") @db.DateTime(3)
  submittedToClientById BigInt?          @map("submitted_to_client_by_id")
  createdAt             DateTime         @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt             DateTime         @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt             DateTime?        @map("deleted_at") @db.DateTime(3)

  requirement             Requirement                 @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  candidate               Candidate                   @relation(fields: [candidateId], references: [id], onDelete: Restrict)
  recruiter               User                        @relation("SubmissionRecruiter", fields: [recruiterId], references: [id], onDelete: Restrict)
  resume                  CandidateResume             @relation(fields: [resumeId, candidateId], references: [id, candidateId], onDelete: Restrict)
  leadReviewedBy          User?                       @relation("SubmissionLeadReviewedBy", fields: [leadReviewedById], references: [id], onDelete: Restrict)
  submittedToClientBy     User?                       @relation("SubmissionClientSubmittedBy", fields: [submittedToClientById], references: [id], onDelete: Restrict)
  snapshots               SubmissionProfileSnapshot[]
  statusHistory           SubmissionStatusHistory[]
  interviews              InterviewRound[]
  offers                  Offer[]
  aiMatches               SubmissionAiMatch[]
  communications          Communication[]
  assignmentId            BigInt?                     @map("assignment_id")
  assignment              RequirementAssignment?      @relation(fields: [assignmentId], references: [id], onDelete: Restrict)
  resubmissionCount       Int                         @default(0) @map("resubmission_count")
  lastResubmittedAt       DateTime?                   @map("last_resubmitted_at") @db.DateTime(3)
  vendorCandidateSourceId BigInt?                     @map("vendor_candidate_source_id")
  vendorCandidateSource   VendorCandidateSource?      @relation(fields: [vendorCandidateSourceId, candidateId], references: [id, candidateId], onDelete: Restrict, onUpdate: Restrict)

  // Only one submission record per candidate and requirement pair
  @@unique([requirementId, candidateId], name: "uq_submission_requirement_candidate")
  @@index([requirementId])
  @@index([candidateId])
  @@index([recruiterId])
  @@index([resumeId])
  @@index([status])
  @@index([deletedAt])
  @@index([vendorCandidateSourceId, candidateId])
  @@map("submissions")
}
```

### SubmissionProfileSnapshot

```prisma
model SubmissionProfileSnapshot {
  id                    BigInt   @id @default(autoincrement())
  submissionId          BigInt   @map("submission_id")
  snapshotVersion       Int      @default(1) @map("snapshot_version")
  resumeVersion         Int      @map("resume_version")
  candidateSnapshotData Json     @map("candidate_snapshot_data")
  sentToClientId        BigInt   @map("sent_to_client_id")
  sentAt                DateTime @default(now()) @map("sent_at") @db.DateTime(3)
  sentById              BigInt   @map("sent_by_id")

  submission   Submission      @relation(fields: [submissionId], references: [id], onDelete: Restrict)
  sentToClient Client          @relation(fields: [sentToClientId], references: [id], onDelete: Restrict)
  sentBy       User            @relation("SnapshotSentBy", fields: [sentById], references: [id], onDelete: Restrict)
  resumeId     BigInt          @map("resume_id")
  resume       CandidateResume @relation(fields: [resumeId], references: [id], onDelete: Restrict)

  @@unique([submissionId, snapshotVersion])
  @@index([submissionId])
  @@index([sentToClientId])
  @@index([sentAt])
  @@map("submission_profile_snapshots")
}
```

### SubmissionAiMatch

```prisma
model SubmissionAiMatch {
  id              BigInt   @id @default(autoincrement())
  submissionId    BigInt?  @map("submission_id")
  requirementId   BigInt   @map("requirement_id")
  candidateId     BigInt   @map("candidate_id")
  resumeId        BigInt   @map("resume_id") // Exact resume version used
  overallScore    Decimal  @map("overall_score") @db.Decimal(5, 2)
  skillsScore     Decimal? @map("skills_score") @db.Decimal(5, 2)
  experienceScore Decimal? @map("experience_score") @db.Decimal(5, 2)
  domainScore     Decimal? @map("domain_score") @db.Decimal(5, 2)
  matchingDetails Json     @map("matching_details")
  aiExecutionId   BigInt?  @map("ai_execution_id")
  evaluatedAt     DateTime @default(now()) @map("evaluated_at") @db.DateTime(3)

  submission        Submission?        @relation(fields: [submissionId], references: [id], onDelete: Restrict)
  requirement       Requirement        @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  candidate         Candidate          @relation(fields: [candidateId], references: [id], onDelete: Restrict)
  resume            CandidateResume    @relation(fields: [resumeId, candidateId], references: [id, candidateId], onDelete: Restrict)
  workflowExecution WorkflowExecution? @relation(fields: [aiExecutionId], references: [id], onDelete: Restrict)

  @@index([submissionId])
  @@index([requirementId])
  @@index([candidateId])
  @@index([resumeId])
  @@index([overallScore])
  @@map("submission_ai_matches")
}
```

### SubmissionStatusHistory

```prisma
model SubmissionStatusHistory {
  id           BigInt            @id @default(autoincrement())
  submissionId BigInt            @map("submission_id")
  fromStatus   SubmissionStatus? @map("from_status")
  toStatus     SubmissionStatus  @map("to_status")
  changedById  BigInt            @map("changed_by_id")
  notes        String?           @db.Text
  changedAt    DateTime          @default(now()) @map("changed_at") @db.DateTime(3)

  submission Submission @relation(fields: [submissionId], references: [id], onDelete: Restrict)
  changedBy  User       @relation("SubmissionStatusChanger", fields: [changedById], references: [id], onDelete: Restrict)

  @@index([submissionId])
  @@index([changedById])
  @@index([changedAt])
  @@map("submission_status_history")
}
```

### InterviewRound

```prisma
model InterviewRound {
  id                BigInt             @id @default(autoincrement())
  submissionId      BigInt             @map("submission_id")
  roundNumber       Int                @map("round_number")
  roundType         InterviewRoundType @default(L1) @map("round_type")
  status            InterviewStatus    @default(SCHEDULED)
  isActive          Boolean            @default(true) @map("is_active") // Only one active round per submission
  scheduledAt       DateTime           @map("scheduled_at") @db.DateTime(3)
  durationMinutes   Int?               @default(60) @map("duration_minutes")
  meetingLink       String?            @map("meeting_link") @db.VarChar(500)
  interviewerNames  String?            @map("interviewer_names") @db.VarChar(255)
  interviewerEmails String?            @map("interviewer_emails") @db.VarChar(500)
  cancelledReason   String?            @map("cancelled_reason") @db.Text
  cancelledAt       DateTime?          @map("cancelled_at") @db.DateTime(3)
  cancelledById     BigInt?            @map("cancelled_by_id")
  isReplacement     Boolean            @default(false) @map("is_replacement")
  replacedRoundId   BigInt?            @map("replaced_round_id")
  scheduledById     BigInt             @map("scheduled_by_id")
  createdAt         DateTime           @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt         DateTime           @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt         DateTime?          @map("deleted_at") @db.DateTime(3)

  submission      Submission                 @relation(fields: [submissionId], references: [id], onDelete: Restrict)
  scheduledBy     User                       @relation("InterviewScheduledBy", fields: [scheduledById], references: [id], onDelete: Restrict)
  cancelledBy     User?                      @relation("InterviewCancelledBy", fields: [cancelledById], references: [id], onDelete: Restrict)
  replacedRound   InterviewRound?            @relation("ReplacementInterviewRound", fields: [replacedRoundId], references: [id], onDelete: Restrict)
  replacements    InterviewRound[]           @relation("ReplacementInterviewRound")
  feedback        InterviewFeedback[]
  scheduleHistory InterviewScheduleHistory[]

  @@index([submissionId])
  @@index([status])
  @@index([isActive])
  @@index([scheduledAt])
  @@index([deletedAt])
  @@index([submissionId, isActive])
  @@map("interview_rounds")
}
```

### Offer

```prisma
model Offer {
  id                    BigInt      @id @default(autoincrement())
  submissionId          BigInt      @map("submission_id")
  offerCode             String?     @unique @map("offer_code") @db.VarChar(50)
  isCurrent             Boolean     @default(true) @map("is_current") // Only one current offer per submission
  version               Int         @default(1) // Replacement offers create new version records
  replacedOfferId       BigInt?     @map("replaced_offer_id")
  baseSalary            Decimal     @map("base_salary") @db.Decimal(12, 2)
  variableBonus         Decimal?    @map("variable_bonus") @db.Decimal(12, 2)
  totalCtc              Decimal     @map("total_ctc") @db.Decimal(12, 2)
  currency              String      @default("INR") @db.VarChar(10)
  offeredDesignation    String      @map("offered_designation") @db.VarChar(200)
  offeredLocation       String?     @map("offered_location") @db.VarChar(200)
  offerDate             DateTime    @default(now()) @map("offer_date") @db.DateTime(3)
  validityDate          DateTime    @map("validity_date") @db.DateTime(3) // Must be on or before joining date
  joiningDate           DateTime    @map("joining_date") @db.DateTime(3)
  actualJoiningDate     DateTime?   @map("actual_joining_date") @db.DateTime(3)
  offerLetterStorageKey String?     @map("offer_letter_storage_key") @db.VarChar(500)
  status                OfferStatus @default(DRAFT)
  declineReason         String?     @map("decline_reason") @db.Text
  declinedAt            DateTime?   @map("declined_at") @db.DateTime(3)
  acceptedAt            DateTime?   @map("accepted_at") @db.DateTime(3)
  notes                 String?     @db.Text
  createdById           BigInt      @map("created_by_id")
  updatedById           BigInt?     @map("updated_by_id")
  createdAt             DateTime    @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt             DateTime    @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt             DateTime?   @map("deleted_at") @db.DateTime(3)

  submission        Submission            @relation(fields: [submissionId], references: [id], onDelete: Restrict)
  createdBy         User                  @relation("OfferCreatedBy", fields: [createdById], references: [id], onDelete: Restrict)
  updatedBy         User?                 @relation("OfferUpdatedBy", fields: [updatedById], references: [id], onDelete: Restrict)
  replacedOffer     Offer?                @relation("ReplacementOffer", fields: [replacedOfferId], references: [id], onDelete: Restrict)
  replacementOffers Offer[]               @relation("ReplacementOffer")
  outcomeHistory    OfferOutcomeHistory[]
  documents         OfferDocument[]
  communications    Communication[]

  @@unique([submissionId, version])
  @@index([submissionId])
  @@index([isCurrent])
  @@index([status])
  @@index([validityDate])
  @@index([joiningDate])
  @@index([deletedAt])
  @@map("offers")
}
```

### OfferOutcomeHistory

```prisma
model OfferOutcomeHistory {
  id           BigInt       @id @default(autoincrement())
  offerId      BigInt       @map("offer_id")
  fromStatus   OfferStatus? @map("from_status")
  toStatus     OfferStatus  @map("to_status")
  eventDate    DateTime     @default(now()) @map("event_date") @db.DateTime(3)
  reason       String?      @db.Text
  recordedById BigInt       @map("recorded_by_id")
  metadata     Json?

  offer      Offer @relation(fields: [offerId], references: [id], onDelete: Restrict)
  recordedBy User  @relation("OfferOutcomeRecordedBy", fields: [recordedById], references: [id], onDelete: Restrict)

  @@index([offerId])
  @@index([eventDate])
  @@index([recordedById])
  @@map("offer_status_history")
}
```

### Communication

```prisma
model Communication {
  id             BigInt                 @id @default(autoincrement())
  direction      CommunicationDirection
  channel        CommunicationChannel   @default(EMAIL)
  provider       CommunicationProvider  @default(MICROSOFT_GRAPH)
  messageId      String?                @map("message_id") @db.VarChar(255)
  conversationId String?                @map("conversation_id") @db.VarChar(255)
  subject        String                 @db.VarChar(500)
  sender         String                 @db.VarChar(255)
  bodyText       String?                @map("body_text") @db.LongText
  bodyHtml       String?                @map("body_html") @db.LongText
  hasAttachments Boolean                @default(false) @map("has_attachments")
  status         CommunicationStatus    @default(SENT)
  sentAt         DateTime?              @map("sent_at") @db.DateTime(3)
  receivedAt     DateTime?              @map("received_at") @db.DateTime(3)
  userId         BigInt?                @map("user_id")
  candidateId    BigInt?                @map("candidate_id")
  requirementId  BigInt?                @map("requirement_id")
  submissionId   BigInt?                @map("submission_id")
  clientId       BigInt?                @map("client_id")
  createdAt      DateTime               @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt      DateTime               @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt      DateTime?              @map("deleted_at") @db.DateTime(3)

  user                 User?                     @relation("UserCommunications", fields: [userId], references: [id], onDelete: Restrict)
  candidate            Candidate?                @relation(fields: [candidateId], references: [id], onDelete: Restrict)
  requirement          Requirement?              @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  submission           Submission?               @relation(fields: [submissionId], references: [id], onDelete: Restrict)
  client               Client?                   @relation(fields: [clientId], references: [id], onDelete: Restrict)
  attempts             CommunicationAttempt[]
  recipients           CommunicationRecipient[]
  attachments          CommunicationAttachment[]
  offerId              BigInt?                   @map("offer_id")
  offer                Offer?                    @relation(fields: [offerId], references: [id], onDelete: Restrict)
  graphMailboxId       String?                   @map("graph_mailbox_id") @db.VarChar(255)
  graphMessageDedupKey String?                   @unique @map("graph_message_dedup_key") @db.Char(64)
  vendorResponse       VendorResponseRecord?

  @@index([direction])
  @@index([channel])
  @@index([status])
  @@index([sender])
  @@index([candidateId])
  @@index([requirementId])
  @@index([submissionId])
  @@index([clientId])
  @@index([deletedAt])
  @@index([createdAt])
  @@index([messageId])
  @@index([conversationId])
  @@map("communication_logs")
}
```

### CommunicationAttempt

```prisma
model CommunicationAttempt {
  id                   BigInt         @id @default(autoincrement())
  communicationId      BigInt         @map("communication_id")
  attemptNumber        Int            @map("attempt_number")
  status               DeliveryStatus
  providerResponseCode String?        @map("provider_response_code") @db.VarChar(100)
  providerResponseBody String?        @map("provider_response_body") @db.Text
  errorMessage         String?        @map("error_message") @db.Text
  attemptedAt          DateTime       @default(now()) @map("attempted_at") @db.DateTime(3)

  communication Communication @relation(fields: [communicationId], references: [id], onDelete: Restrict)

  @@unique([communicationId, attemptNumber])
  @@index([communicationId])
  @@index([status])
  @@index([attemptedAt])
  @@map("communication_attempts")
}
```

### Notification

```prisma
model Notification {
  id              BigInt               @id @default(autoincrement())
  recipientUserId BigInt               @map("recipient_user_id")
  title           String               @db.VarChar(255)
  message         String               @db.Text
  type            NotificationType     @default(SYSTEM)
  severity        NotificationSeverity @default(INFO)
  entityType      String?              @map("entity_type") @db.VarChar(100)
  entityId        BigInt?              @map("entity_id")
  actionUrl       String?              @map("action_url") @db.VarChar(500)
  isRead          Boolean              @default(false) @map("is_read")
  readAt          DateTime?            @map("read_at") @db.DateTime(3)
  createdAt       DateTime             @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt       DateTime             @updatedAt @map("updated_at") @db.DateTime(3)

  recipientUser User                   @relation("UserNotifications", fields: [recipientUserId], references: [id], onDelete: Restrict)
  deliveries    NotificationDelivery[]

  @@index([recipientUserId])
  @@index([isRead])
  @@index([createdAt])
  @@index([recipientUserId, isRead, createdAt(sort: Desc)])
  @@map("notifications")
}
```

### NotificationDeliveryAttempt

```prisma
model NotificationDeliveryAttempt {
  id               BigInt               @id @default(autoincrement())
  attemptNumber    Int                  @map("attempt_number") // 1 through 5
  status           DeliveryStatus
  provider         String               @default("MICROSOFT_GRAPH") @db.VarChar(50)
  providerResponse String?              @map("provider_response") @db.Text
  errorMessage     String?              @map("error_message") @db.Text
  attemptedAt      DateTime             @default(now()) @map("attempted_at") @db.DateTime(3)
  deliveryId       BigInt               @map("delivery_id")
  delivery         NotificationDelivery @relation(fields: [deliveryId], references: [id], onDelete: Restrict)

  @@unique([deliveryId, attemptNumber])
  @@index([deliveryId])
  @@index([attemptNumber])
  @@index([status])
  @@index([attemptedAt])
  @@map("notification_delivery_attempts")
}
```

### AuditLog

```prisma
model AuditLog {
  id          BigInt   @id @default(autoincrement())
  actorUserId BigInt?  @map("actor_user_id") // Nullable for system-initiated actions
  action      String   @db.VarChar(100) // e.g. USER_LOGIN, CANDIDATE_CREATE, REPORT_DOWNLOAD
  entityName  String   @map("entity_name") @db.VarChar(100)
  entityId    BigInt?  @map("entity_id")
  oldValues   Json?    @map("old_values")
  newValues   Json?    @map("new_values")
  ipAddress   String?  @map("ip_address") @db.VarChar(45)
  userAgent   String?  @map("user_agent") @db.Text
  details     Json? // Detailed parameters, e.g. for report download tracking
  createdAt   DateTime @default(now()) @map("created_at") @db.DateTime(3)

  actor         User?   @relation("AuditLogActor", fields: [actorUserId], references: [id], onDelete: Restrict)
  correlationId String? @map("correlation_id") @db.VarChar(100)

  @@index([actorUserId])
  @@index([action])
  @@index([entityName])
  @@index([entityId])
  @@index([createdAt])
  @@index([correlationId])
  @@map("audit_logs")
}
```

### ActivityLog

```prisma
model ActivityLog {
  id           BigInt   @id @default(autoincrement())
  userId       BigInt   @map("user_id")
  activityType String   @map("activity_type") @db.VarChar(100)
  description  String   @db.Text
  metadata     Json?
  createdAt    DateTime @default(now()) @map("created_at") @db.DateTime(3)

  user          User    @relation("UserActivityLogs", fields: [userId], references: [id], onDelete: Restrict)
  correlationId String? @map("correlation_id") @db.VarChar(100)

  @@index([userId])
  @@index([activityType])
  @@index([createdAt])
  @@index([correlationId])
  @@map("activity_logs")
}
```

### WorkflowExecution

```prisma
model WorkflowExecution {
  id            BigInt         @id @default(autoincrement())
  workflowName  String         @map("workflow_name") @db.VarChar(150)
  workflowType  String         @map("workflow_type") @db.VarChar(100) // e.g. AI_RESUME_PARSER, AI_JD_PARSER, AI_CANDIDATE_MATCH
  status        WorkflowStatus @default(PENDING)
  triggeredById BigInt?        @map("triggered_by_id")
  inputPayload  Json?          @map("input_payload")
  outputPayload Json?          @map("output_payload")
  errorMessage  String?        @map("error_message") @db.Text
  startedAt     DateTime?      @map("started_at") @db.DateTime(3)
  completedAt   DateTime?      @map("completed_at") @db.DateTime(3)
  durationMs    Int?           @map("duration_ms")
  createdAt     DateTime       @default(now()) @map("created_at") @db.DateTime(3)

  triggeredBy              User?                     @relation("WorkflowTriggeredBy", fields: [triggeredById], references: [id], onDelete: Restrict)
  candidateAiExtractions   CandidateAiExtraction[]
  requirementAiExtractions RequirementAiExtraction[]
  submissionAiMatches      SubmissionAiMatch[]
  correlationId            String?                   @map("correlation_id") @db.VarChar(100)

  @@index([workflowName])
  @@index([workflowType])
  @@index([status])
  @@index([triggeredById])
  @@index([createdAt])
  @@index([correlationId])
  @@map("workflow_executions")
}
```

### TransactionLog

```prisma
model TransactionLog {
  id              BigInt   @id @default(autoincrement())
  transactionType String   @map("transaction_type") @db.VarChar(100)
  referenceType   String   @map("reference_type") @db.VarChar(100) // e.g. SUBMISSION, OFFER, BILLING
  referenceId     BigInt   @map("reference_id")
  actorUserId     BigInt?  @map("actor_user_id")
  payload         Json
  status          String   @db.VarChar(50)
  createdAt       DateTime @default(now()) @map("created_at") @db.DateTime(3)

  actor         User?   @relation("TransactionLogActor", fields: [actorUserId], references: [id], onDelete: Restrict)
  correlationId String? @map("correlation_id") @db.VarChar(100)

  @@index([transactionType])
  @@index([referenceType])
  @@index([referenceId])
  @@index([actorUserId])
  @@index([createdAt])
  @@index([correlationId])
  @@map("transaction_logs")
}
```

### SystemErrorLog

```prisma
model SystemErrorLog {
  id             BigInt    @id @default(autoincrement())
  errorCode      String?   @map("error_code") @db.VarChar(100)
  errorMessage   String    @map("error_message") @db.Text
  stackTrace     String?   @map("stack_trace") @db.LongText
  source         String    @db.VarChar(150) // e.g. NEXTJS_API, FASTAPI_CLIENT, MICROSOFT_GRAPH
  requestUrl     String?   @map("request_url") @db.VarChar(500)
  requestMethod  String?   @map("request_method") @db.VarChar(10)
  requestPayload Json?     @map("request_payload")
  userId         BigInt?   @map("user_id")
  ipAddress      String?   @map("ip_address") @db.VarChar(45)
  isResolved     Boolean   @default(false) @map("is_resolved")
  resolvedAt     DateTime? @map("resolved_at") @db.DateTime(3)
  resolvedById   BigInt?   @map("resolved_by_id")
  createdAt      DateTime  @default(now()) @map("created_at") @db.DateTime(3)

  user          User?   @relation("ErrorLogUser", fields: [userId], references: [id], onDelete: Restrict)
  resolvedBy    User?   @relation("ErrorLogResolvedBy", fields: [resolvedById], references: [id], onDelete: Restrict)
  correlationId String? @map("correlation_id") @db.VarChar(100)

  @@index([errorCode])
  @@index([source])
  @@index([isResolved])
  @@index([userId])
  @@index([createdAt])
  @@index([correlationId])
  @@map("system_error_logs")
}
```

### PerformanceTarget

```prisma
model PerformanceTarget {
  id                       BigInt           @id @default(autoincrement())
  userId                   BigInt?          @map("user_id") // Recruiter or Lead
  roleCode                 String?          @map("role_code") @db.VarChar(50) // e.g. RECRUITER, LEAD
  periodType               TargetPeriodType @default(MONTHLY) @map("period_type")
  startDate                DateTime         @map("start_date") @db.DateTime(3)
  endDate                  DateTime         @map("end_date") @db.DateTime(3)
  targetRequirementsWorked Int              @default(0) @map("target_requirements_worked")
  targetCandidatesSourced  Int              @default(0) @map("target_candidates_sourced")
  targetSubmissions        Int              @default(0) @map("target_submissions")
  targetInterviews         Int              @default(0) @map("target_interviews")
  targetJoinings           Int              @default(0) @map("target_joinings")
  targetRevenue            Decimal?         @map("target_revenue") @db.Decimal(12, 2)
  assignedById             BigInt           @map("assigned_by_id")
  createdAt                DateTime         @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt                DateTime         @updatedAt @map("updated_at") @db.DateTime(3)

  user       User?                      @relation("UserPerformanceTargets", fields: [userId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  assignedBy User                       @relation("PerformanceTargetAssignedBy", fields: [assignedById], references: [id], onDelete: Restrict)
  history    PerformanceTargetHistory[]
  scope      TargetScope
  teamId     BigInt?                    @map("team_id")
  clientId   BigInt?                    @map("client_id")
  team       Team?                      @relation(fields: [teamId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  client     Client?                    @relation(fields: [clientId], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@index([userId])
  @@index([roleCode])
  @@index([startDate])
  @@index([endDate])
  @@index([assignedById])
  @@index([scope, userId, startDate, endDate])
  @@index([scope, teamId, startDate, endDate])
  @@index([scope, clientId, startDate, endDate])
  @@map("performance_targets")
}
```

### PerformanceTargetHistory

```prisma
model PerformanceTargetHistory {
  id             BigInt   @id @default(autoincrement())
  targetId       BigInt   @map("target_id")
  modifiedById   BigInt   @map("modified_by_id")
  changeReason   String?  @map("change_reason") @db.Text
  previousValues Json     @map("previous_values")
  newValues      Json     @map("new_values")
  changedAt      DateTime @default(now()) @map("changed_at") @db.DateTime(3)

  target     PerformanceTarget @relation(fields: [targetId], references: [id], onDelete: Restrict)
  modifiedBy User              @relation("TargetModifiedBy", fields: [modifiedById], references: [id], onDelete: Restrict)

  @@index([targetId])
  @@index([modifiedById])
  @@index([changedAt])
  @@map("performance_target_history")
}
```

### ReportGenerationJob

```prisma
model ReportGenerationJob {
  id             BigInt           @id @default(autoincrement())
  reportType     ReportType       @map("report_type")
  parameters     Json
  status         ReportJobStatus  @default(PENDING)
  fileStorageKey String?          @map("file_storage_key") @db.VarChar(500)
  fileFormat     ReportFileFormat @default(PDF) @map("file_format")
  fileSizeBytes  BigInt?          @map("file_size_bytes")
  errorMessage   String?          @map("error_message") @db.Text
  requestedById  BigInt           @map("requested_by_id")
  startedAt      DateTime?        @map("started_at") @db.DateTime(3)
  completedAt    DateTime?        @map("completed_at") @db.DateTime(3)
  expiresAt      DateTime?        @map("expires_at") @db.DateTime(3)
  createdAt      DateTime         @default(now()) @map("created_at") @db.DateTime(3)

  requestedBy User @relation("ReportJobRequestedBy", fields: [requestedById], references: [id], onDelete: Restrict)

  @@index([reportType])
  @@index([status])
  @@index([requestedById])
  @@index([createdAt])
  @@map("report_generation_jobs")
}
```

### DocumentAsset

```prisma
model DocumentAsset {
  id               BigInt    @id @default(autoincrement())
  originalFileName String    @map("original_file_name") @db.VarChar(255)
  storageKey       String    @unique @map("storage_key") @db.VarChar(500)
  mimeType         String    @map("mime_type") @db.VarChar(100)
  fileSizeBytes    BigInt    @map("file_size_bytes")
  fileHash         String?   @map("file_hash") @db.VarChar(128)
  entityType       String    @map("entity_type") @db.VarChar(100) // e.g. REQUIREMENT, OFFER, SUBMISSION, CLIENT
  entityId         BigInt    @map("entity_id")
  uploadedById     BigInt    @map("uploaded_by_id")
  uploadedAt       DateTime  @default(now()) @map("uploaded_at") @db.DateTime(3)
  deletedAt        DateTime? @map("deleted_at") @db.DateTime(3)

  uploadedBy User @relation("DocumentAssetUploadedBy", fields: [uploadedById], references: [id], onDelete: Restrict)

  @@index([storageKey])
  @@index([entityType, entityId])
  @@index([uploadedById])
  @@index([deletedAt])
  @@map("document_assets")
}
```

### Skill

```prisma
model Skill {
  id           BigInt             @id @default(autoincrement())
  name         String             @unique @db.VarChar(150)
  candidates   CandidateSkill[]
  requirements RequirementSkill[]

  @@map("skills")
}
```

### CandidateSkill

```prisma
model CandidateSkill {
  candidateId BigInt    @map("candidate_id")
  skillId     BigInt    @map("skill_id")
  candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)
  skill       Skill     @relation(fields: [skillId], references: [id], onDelete: Restrict)

  @@id([candidateId, skillId])
  @@index([skillId])
  @@map("candidate_skills")
}
```

### CandidateEducation

```prisma
model CandidateEducation {
  id            BigInt    @id @default(autoincrement())
  candidateId   BigInt    @map("candidate_id")
  qualification String    @db.VarChar(255)
  institution   String?   @db.VarChar(255)
  startDate     DateTime? @map("start_date") @db.Date
  endDate       DateTime? @map("end_date") @db.Date
  candidate     Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)

  @@index([candidateId])
  @@map("candidate_education")
}
```

### CandidateWorkExperience

```prisma
model CandidateWorkExperience {
  id          BigInt    @id @default(autoincrement())
  candidateId BigInt    @map("candidate_id")
  employer    String    @db.VarChar(255)
  designation String?   @db.VarChar(200)
  startDate   DateTime? @map("start_date") @db.Date
  endDate     DateTime? @map("end_date") @db.Date
  description String?   @db.Text
  candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)

  @@index([candidateId])
  @@map("candidate_work_experience")
}
```

### CandidateSearchIndex

```prisma
model CandidateSearchIndex {
  candidateId BigInt    @id @map("candidate_id")
  searchText  String    @map("search_text") @db.LongText
  updatedAt   DateTime  @updatedAt @map("updated_at") @db.DateTime(3)
  candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Restrict)

  @@fulltext([searchText])
  @@map("candidate_search_index")
}
```

### RequirementSkill

```prisma
model RequirementSkill {
  requirementId  BigInt              @map("requirement_id")
  skillId        BigInt              @map("skill_id")
  classification SkillClassification
  requirement    Requirement         @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  skill          Skill               @relation(fields: [skillId], references: [id], onDelete: Restrict)

  @@id([requirementId, skillId])
  @@index([skillId, classification])
  @@map("requirement_skills")
}
```

### RequirementSource

```prisma
model RequirementSource {
  id              BigInt                    @id @default(autoincrement())
  requirementId   BigInt                    @map("requirement_id")
  sourceType      String                    @map("source_type") @db.VarChar(100)
  sourceReference String?                   @map("source_reference") @db.VarChar(500)
  createdAt       DateTime                  @default(now()) @map("created_at") @db.DateTime(3)
  requirement     Requirement               @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  extractions     RequirementAiExtraction[]

  @@index([requirementId])
  @@map("requirement_sources")
}
```

### NotificationDelivery

```prisma
model NotificationDelivery {
  id             BigInt                        @id @default(autoincrement())
  notificationId BigInt                        @map("notification_id")
  channel        NotificationChannel
  status         NotificationEmailStatus       @default(PENDING)
  attemptsCount  Int                           @default(0) @map("attempts_count")
  nextRetryAt    DateTime?                     @map("next_retry_at") @db.DateTime(3)
  lastAttemptAt  DateTime?                     @map("last_attempt_at") @db.DateTime(3)
  failedReason   String?                       @map("failed_reason") @db.Text
  createdAt      DateTime                      @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt      DateTime                      @updatedAt @map("updated_at") @db.DateTime(3)
  notification   Notification                  @relation(fields: [notificationId], references: [id], onDelete: Restrict)
  attempts       NotificationDeliveryAttempt[]

  @@unique([notificationId, channel])
  @@index([status, nextRetryAt])
  @@map("notification_deliveries")
}
```

### CommunicationRecipient

```prisma
model CommunicationRecipient {
  id              BigInt        @id @default(autoincrement())
  communicationId BigInt        @map("communication_id")
  type            RecipientType
  email           String        @db.VarChar(255)
  displayName     String?       @map("display_name") @db.VarChar(255)
  communication   Communication @relation(fields: [communicationId], references: [id], onDelete: Restrict)

  @@index([communicationId, type])
  @@index([email])
  @@map("communication_recipients")
}
```

### InterviewScheduleHistory

```prisma
model InterviewScheduleHistory {
  id              BigInt          @id @default(autoincrement())
  roundId         BigInt          @map("round_id")
  scheduledAt     DateTime        @map("scheduled_at") @db.DateTime(3)
  durationMinutes Int?            @map("duration_minutes")
  meetingLink     String?         @map("meeting_link") @db.VarChar(500)
  status          InterviewStatus
  reason          String?         @db.Text
  changedById     BigInt          @map("changed_by_id")
  changedAt       DateTime        @default(now()) @map("changed_at") @db.DateTime(3)
  round           InterviewRound  @relation(fields: [roundId], references: [id], onDelete: Restrict)
  changedBy       User            @relation(fields: [changedById], references: [id], onDelete: Restrict)

  @@index([roundId, changedAt])
  @@map("interview_schedule_history")
}
```

### InterviewFeedback

```prisma
model InterviewFeedback {
  id           BigInt           @id @default(autoincrement())
  roundId      BigInt           @map("round_id")
  outcome      InterviewOutcome
  notes        String?          @db.Text
  score        Decimal?         @db.Decimal(4, 2)
  isCurrent    Boolean          @default(true) @map("is_current")
  recordedById BigInt           @map("recorded_by_id")
  recordedAt   DateTime         @default(now()) @map("recorded_at") @db.DateTime(3)
  round        InterviewRound   @relation(fields: [roundId], references: [id], onDelete: Restrict)
  recordedBy   User             @relation(fields: [recordedById], references: [id], onDelete: Restrict)

  @@index([roundId, isCurrent])
  @@map("interview_feedback")
}
```

### RequirementDocument

```prisma
model RequirementDocument {
  id            BigInt                    @id @default(autoincrement())
  requirementId BigInt                    @map("requirement_id")
  fileName      String                    @map("file_name") @db.VarChar(255)
  storageKey    String                    @unique @map("storage_key") @db.VarChar(500)
  mimeType      String                    @map("mime_type") @db.VarChar(100)
  fileSizeBytes BigInt                    @map("file_size_bytes")
  fileHash      String?                   @map("file_hash") @db.VarChar(128)
  uploadedById  BigInt                    @map("uploaded_by_id")
  uploadedAt    DateTime                  @default(now()) @map("uploaded_at") @db.DateTime(3)
  parent        Requirement               @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  uploadedBy    User                      @relation(fields: [uploadedById], references: [id], onDelete: Restrict)
  extractions   RequirementAiExtraction[]

  @@index([requirementId])
  @@map("requirement_documents")
}
```

### OfferDocument

```prisma
model OfferDocument {
  id            BigInt   @id @default(autoincrement())
  offerId       BigInt   @map("offer_id")
  fileName      String   @map("file_name") @db.VarChar(255)
  storageKey    String   @unique @map("storage_key") @db.VarChar(500)
  mimeType      String   @map("mime_type") @db.VarChar(100)
  fileSizeBytes BigInt   @map("file_size_bytes")
  fileHash      String?  @map("file_hash") @db.VarChar(128)
  uploadedById  BigInt   @map("uploaded_by_id")
  uploadedAt    DateTime @default(now()) @map("uploaded_at") @db.DateTime(3)
  parent        Offer    @relation(fields: [offerId], references: [id], onDelete: Restrict)
  uploadedBy    User     @relation(fields: [uploadedById], references: [id], onDelete: Restrict)

  @@index([offerId])
  @@map("offer_documents")
}
```

### CommunicationAttachment

```prisma
model CommunicationAttachment {
  id              BigInt        @id @default(autoincrement())
  communicationId BigInt        @map("communication_id")
  fileName        String        @map("file_name") @db.VarChar(255)
  storageKey      String        @unique @map("storage_key") @db.VarChar(500)
  mimeType        String        @map("mime_type") @db.VarChar(100)
  fileSizeBytes   BigInt        @map("file_size_bytes")
  fileHash        String?       @map("file_hash") @db.VarChar(128)
  uploadedById    BigInt        @map("uploaded_by_id")
  uploadedAt      DateTime      @default(now()) @map("uploaded_at") @db.DateTime(3)
  parent          Communication @relation(fields: [communicationId], references: [id], onDelete: Restrict)
  uploadedBy      User          @relation(fields: [uploadedById], references: [id], onDelete: Restrict)

  @@index([communicationId])
  @@map("communication_attachments")
}
```

### Vendor

```prisma
model Vendor {
  id                BigInt                   @id @default(autoincrement())
  vendorCode        String                   @unique @map("vendor_code") @db.VarChar(50)
  vendorName        String                   @map("vendor_name") @db.VarChar(200)
  accountStatus     VendorAccountStatus      @default(ACTIVE) @map("account_status")
  notes             String?                  @db.Text
  createdAt         DateTime                 @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt         DateTime                 @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt         DateTime?                @map("deleted_at") @db.DateTime(3)
  users             VendorUser[]
  contacts          VendorContact[]
  requirementShares VendorRequirementShare[]
  responses         VendorResponseRecord[]

  @@index([accountStatus, deletedAt])
  @@map("vendors")
}
```

### VendorUser

```prisma
model VendorUser {
  id               BigInt   @id @default(autoincrement())
  vendorId         BigInt   @map("vendor_id")
  userId           BigInt   @unique @map("user_id")
  isPrimaryContact Boolean  @default(false) @map("is_primary_contact")
  isActive         Boolean  @default(true) @map("is_active")
  createdAt        DateTime @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt        DateTime @updatedAt @map("updated_at") @db.DateTime(3)
  vendor           Vendor   @relation(fields: [vendorId], references: [id], onDelete: Restrict)
  user             User     @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@unique([vendorId, userId])
  @@index([vendorId, isActive])
  @@map("vendor_users")
}
```

### VendorContact

```prisma
model VendorContact {
  id                  BigInt   @id @default(autoincrement())
  vendorId            BigInt   @map("vendor_id")
  contactName         String   @map("contact_name") @db.VarChar(200)
  email               String   @db.VarChar(320)
  normalizedEmail     String   @map("normalized_email") @db.VarChar(320)
  emailDomain         String   @map("email_domain") @db.VarChar(255)
  phone               String?  @db.VarChar(30)
  isPrimary           Boolean  @default(false) @map("is_primary")
  isActive            Boolean  @default(true) @map("is_active")
  allowDomainMatching Boolean  @default(false) @map("allow_domain_matching")
  createdAt           DateTime @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt           DateTime @updatedAt @map("updated_at") @db.DateTime(3)
  vendor              Vendor   @relation(fields: [vendorId], references: [id], onDelete: Restrict)

  @@index([normalizedEmail])
  @@index([emailDomain])
  @@index([emailDomain, isActive, allowDomainMatching])
  @@map("vendor_contacts")
}
```

### VendorRequirementShare

```prisma
model VendorRequirementShare {
  id            BigInt                 @id @default(autoincrement())
  vendorId      BigInt                 @map("vendor_id")
  requirementId BigInt                 @map("requirement_id")
  sharedById    BigInt                 @map("shared_by")
  sharedAt      DateTime               @default(now()) @map("shared_at") @db.DateTime(3)
  shareStatus   VendorShareStatus      @default(SHARED) @map("share_status")
  withdrawnById BigInt?                @map("withdrawn_by")
  withdrawnAt   DateTime?              @map("withdrawn_at") @db.DateTime(3)
  notes         String?                @db.Text
  createdAt     DateTime               @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt     DateTime               @updatedAt @map("updated_at") @db.DateTime(3)
  vendor        Vendor                 @relation(fields: [vendorId], references: [id], onDelete: Restrict)
  requirement   Requirement            @relation(fields: [requirementId], references: [id], onDelete: Restrict)
  sharedBy      User                   @relation("VendorShareCreator", fields: [sharedById], references: [id], onDelete: Restrict)
  withdrawnBy   User?                  @relation("VendorShareWithdrawer", fields: [withdrawnById], references: [id], onDelete: Restrict)
  responses     VendorResponseRecord[]

  @@index([vendorId, shareStatus])
  @@index([requirementId, shareStatus])
  @@map("vendor_requirement_shares")
}
```

### VendorResponseRecord

```prisma
model VendorResponseRecord {
  id                       BigInt                         @id @default(autoincrement())
  vendorId                 BigInt?                        @map("vendor_id")
  vendorRequirementShareId BigInt?                        @map("vendor_requirement_share_id")
  communicationLogId       BigInt                         @unique @map("communication_log_id")
  matchedRequirementId     BigInt?                        @map("matched_requirement_id")
  senderEmail              String                         @map("sender_email") @db.VarChar(320)
  emailSubject             String?                        @map("email_subject") @db.VarChar(500)
  receivedAt               DateTime                       @map("received_at") @db.DateTime(3)
  vendorMatchMethod        VendorMatchMethod?             @map("vendor_match_method")
  requirementMatchMethod   VendorRequirementMatchMethod?  @map("requirement_match_method")
  processingStatus         VendorResponseProcessingStatus @default(RECEIVED) @map("processing_status")
  failureReason            String?                        @map("failure_reason") @db.Text
  createdAt                DateTime                       @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt                DateTime                       @updatedAt @map("updated_at") @db.DateTime(3)
  vendor                   Vendor?                        @relation(fields: [vendorId], references: [id], onDelete: Restrict)
  share                    VendorRequirementShare?        @relation(fields: [vendorRequirementShareId], references: [id], onDelete: Restrict)
  communication            Communication                  @relation(fields: [communicationLogId], references: [id], onDelete: Restrict)
  requirement              Requirement?                   @relation(fields: [matchedRequirementId], references: [id], onDelete: Restrict)
  candidateSources         VendorCandidateSource[]
  extractions              VendorAiExtraction[]

  @@index([vendorId, receivedAt])
  @@index([processingStatus, receivedAt])
  @@map("vendor_response_records")
}
```

### VendorCandidateSource

```prisma
model VendorCandidateSource {
  id                      BigInt                      @id @default(autoincrement())
  vendorResponseRecordId  BigInt                      @map("vendor_response_record_id")
  candidateId             BigInt?                     @map("candidate_id")
  resumeVersionId         BigInt?                     @map("resume_version_id")
  candidateNameExtracted  String?                     @map("candidate_name_extracted") @db.VarChar(200)
  candidateEmailExtracted String?                     @map("candidate_email_extracted") @db.VarChar(320)
  candidatePhoneExtracted String?                     @map("candidate_phone_extracted") @db.VarChar(30)
  reviewStatus            VendorCandidateReviewStatus @default(PENDING) @map("review_status")
  reviewedById            BigInt?                     @map("reviewed_by")
  reviewedAt              DateTime?                   @map("reviewed_at") @db.DateTime(3)
  rejectionReason         String?                     @map("rejection_reason") @db.Text
  reviewNotes             String?                     @map("review_notes") @db.Text
  createdAt               DateTime                    @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt               DateTime                    @updatedAt @map("updated_at") @db.DateTime(3)
  response                VendorResponseRecord        @relation(fields: [vendorResponseRecordId], references: [id], onDelete: Restrict)
  candidate               Candidate?                  @relation(fields: [candidateId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  resume                  CandidateResume?            @relation(fields: [resumeVersionId, candidateId], references: [id, candidateId], onDelete: Restrict, onUpdate: Restrict)
  reviewedBy              User?                       @relation("VendorCandidateReviewer", fields: [reviewedById], references: [id], onDelete: Restrict)
  submissions             Submission[]

  @@unique([id, candidateId])
  @@index([candidateId])
  @@index([reviewStatus])
  @@index([vendorResponseRecordId])
  @@map("vendor_candidate_sources")
}
```

### VendorAiExtraction

```prisma
model VendorAiExtraction {
  id                     BigInt                 @id @default(autoincrement())
  vendorResponseRecordId BigInt                 @map("vendor_response_record_id")
  extractionVersion      Int                    @map("extraction_version")
  extractedData          Json                   @map("extracted_data")
  processingStatus       VendorExtractionStatus @default(PENDING) @map("processing_status")
  aiModel                String?                @map("ai_model") @db.VarChar(150)
  promptVersion          String?                @map("prompt_version") @db.VarChar(100)
  processedAt            DateTime?              @map("processed_at") @db.DateTime(3)
  createdAt              DateTime               @default(now()) @map("created_at") @db.DateTime(3)
  response               VendorResponseRecord   @relation(fields: [vendorResponseRecordId], references: [id], onDelete: Restrict)

  @@unique([vendorResponseRecordId, extractionVersion])
  @@index([processingStatus, createdAt])
  @@map("vendor_ai_extractions")
}
```

### SystemConfigCategory

```prisma
model SystemConfigCategory {
  id             BigInt                @id @default(autoincrement())
  categoryKey    String                @unique @map("category_key") @db.VarChar(100)
  categoryName   String                @map("category_name") @db.VarChar(150)
  description    String?               @db.Text
  displayOrder   Int                   @default(0) @map("display_order")
  isActive       Boolean               @default(true) @map("is_active")
  createdAt      DateTime              @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt      DateTime              @updatedAt @map("updated_at") @db.DateTime(3)
  configurations SystemConfiguration[]
  features       SystemFeatureToggle[]

  @@map("system_config_categories")
}
```

### SystemConfiguration

```prisma
model SystemConfiguration {
  id              BigInt               @id @default(autoincrement())
  categoryId      BigInt               @map("category_id")
  configKey       String               @unique @map("config_key") @db.VarChar(150)
  configName      String               @map("config_name") @db.VarChar(200)
  description     String?              @db.Text
  configValue     Json                 @map("config_value")
  defaultValue    Json?                @map("default_value")
  dataType        String               @map("data_type") @db.VarChar(30)
  validationRules Json?                @map("validation_rules")
  applicationMode String               @map("application_mode") @db.VarChar(30)
  isEditable      Boolean              @default(true) @map("is_editable")
  isActive        Boolean              @default(true) @map("is_active")
  version         Int                  @default(1)
  updatedById     BigInt?              @map("updated_by")
  createdAt       DateTime             @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt       DateTime             @updatedAt @map("updated_at") @db.DateTime(3)
  category        SystemConfigCategory @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  updatedBy       User?                @relation("SystemConfigurationUpdater", fields: [updatedById], references: [id], onDelete: Restrict)

  @@index([categoryId, isActive])
  @@index([updatedById])
  @@map("system_configurations")
}
```

### SystemFeatureToggle

```prisma
model SystemFeatureToggle {
  id          BigInt               @id @default(autoincrement())
  categoryId  BigInt               @map("category_id")
  featureKey  String               @unique @map("feature_key") @db.VarChar(150)
  featureName String               @map("feature_name") @db.VarChar(200)
  description String?              @db.Text
  isEnabled   Boolean              @default(false) @map("is_enabled")
  isEditable  Boolean              @default(true) @map("is_editable")
  version     Int                  @default(1)
  updatedById BigInt?              @map("updated_by")
  createdAt   DateTime             @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt   DateTime             @updatedAt @map("updated_at") @db.DateTime(3)
  category    SystemConfigCategory @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  updatedBy   User?                @relation("SystemFeatureUpdater", fields: [updatedById], references: [id], onDelete: Restrict)

  @@index([categoryId])
  @@index([updatedById])
  @@map("system_feature_toggles")
}
```
