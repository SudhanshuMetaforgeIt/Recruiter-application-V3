-- CreateTable
CREATE TABLE `users` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(255) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `first_name` VARCHAR(100) NOT NULL,
    `last_name` VARCHAR(100) NOT NULL,
    `phone` VARCHAR(50) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `is_super_admin` BOOLEAN NOT NULL DEFAULT false,
    `last_login_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_email_idx`(`email`),
    INDEX `users_is_active_idx`(`is_active`),
    INDEX `users_deleted_at_idx`(`deleted_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(50) NOT NULL,
    `code` VARCHAR(50) NOT NULL,
    `description` VARCHAR(255) NULL,
    `is_system` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `roles_name_key`(`name`),
    UNIQUE INDEX `roles_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `permissions` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `code` VARCHAR(100) NOT NULL,
    `module` VARCHAR(50) NOT NULL,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `permissions_name_key`(`name`),
    UNIQUE INDEX `permissions_code_key`(`code`),
    INDEX `permissions_module_idx`(`module`),
    INDEX `permissions_code_idx`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `role_permissions` (
    `role_id` BIGINT NOT NULL,
    `permission_id` BIGINT NOT NULL,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`role_id`, `permission_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `user_roles` (
    `user_id` BIGINT NOT NULL,
    `role_id` BIGINT NOT NULL,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `assigned_by_id` BIGINT NULL,
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `ended_at` DATETIME(3) NULL,

    INDEX `user_roles_role_id_idx`(`role_id`),
    INDEX `user_roles_user_id_role_id_ended_at_idx`(`user_id`, `role_id`, `ended_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `teams` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `code` VARCHAR(50) NULL,
    `description` TEXT NULL,
    `lead_id` BIGINT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `teams_name_key`(`name`),
    UNIQUE INDEX `teams_code_key`(`code`),
    INDEX `teams_lead_id_idx`(`lead_id`),
    INDEX `teams_is_active_idx`(`is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `team_members` (
    `user_id` BIGINT NOT NULL,
    `team_id` BIGINT NOT NULL,
    `is_primary` BOOLEAN NOT NULL DEFAULT false,
    `joined_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `ended_at` DATETIME(3) NULL,

    INDEX `team_members_team_id_idx`(`team_id`),
    INDEX `team_members_user_id_team_id_ended_at_idx`(`user_id`, `team_id`, `ended_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `user_sessions` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT NOT NULL,
    `token_hash` VARCHAR(255) NOT NULL,
    `ip_address` VARCHAR(45) NULL,
    `user_agent` TEXT NULL,
    `is_valid` BOOLEAN NOT NULL DEFAULT true,
    `expires_at` DATETIME(3) NOT NULL,
    `last_activity_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `user_sessions_token_hash_key`(`token_hash`),
    INDEX `user_sessions_user_id_idx`(`user_id`),
    INDEX `user_sessions_token_hash_idx`(`token_hash`),
    INDEX `user_sessions_expires_at_idx`(`expires_at`),
    INDEX `user_sessions_is_valid_idx`(`is_valid`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `candidate_profiles` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `candidate_code` VARCHAR(50) NOT NULL,
    `first_name` VARCHAR(100) NOT NULL,
    `last_name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(50) NOT NULL,
    `alternate_phone` VARCHAR(50) NULL,
    `current_location` VARCHAR(150) NULL,
    `preferred_location` VARCHAR(150) NULL,
    `total_experience_years` DECIMAL(4, 2) NULL,
    `relevant_experience_years` DECIMAL(4, 2) NULL,
    `current_company` VARCHAR(200) NULL,
    `current_designation` VARCHAR(200) NULL,
    `current_ctc` DECIMAL(12, 2) NULL,
    `expected_ctc` DECIMAL(12, 2) NULL,
    `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
    `notice_period_days` INTEGER NULL,
    `primary_skill` VARCHAR(150) NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'BLACKLISTED', 'PLACED', 'DO_NOT_CONTACT') NOT NULL DEFAULT 'ACTIVE',
    `source` VARCHAR(100) NULL,
    `summary` TEXT NULL,
    `created_by_id` BIGINT NOT NULL,
    `updated_by_id` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `candidate_profiles_candidate_code_key`(`candidate_code`),
    UNIQUE INDEX `candidate_profiles_email_key`(`email`),
    INDEX `candidate_profiles_email_idx`(`email`),
    INDEX `candidate_profiles_phone_idx`(`phone`),
    INDEX `candidate_profiles_status_idx`(`status`),
    INDEX `candidate_profiles_primary_skill_idx`(`primary_skill`),
    INDEX `candidate_profiles_created_by_id_idx`(`created_by_id`),
    INDEX `candidate_profiles_deleted_at_idx`(`deleted_at`),
    INDEX `candidate_profiles_first_name_last_name_idx`(`first_name`, `last_name`),
    INDEX `candidate_profiles_current_location_idx`(`current_location`),
    INDEX `candidate_profiles_current_company_idx`(`current_company`),
    INDEX `candidate_profiles_current_designation_idx`(`current_designation`),
    INDEX `candidate_profiles_total_experience_years_idx`(`total_experience_years`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `candidate_resume_versions` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `candidate_id` BIGINT NOT NULL,
    `version` INTEGER NOT NULL DEFAULT 0,
    `file_name` VARCHAR(255) NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `file_size_bytes` BIGINT NOT NULL,
    `file_hash` VARCHAR(128) NULL,
    `is_current` BOOLEAN NOT NULL DEFAULT true,
    `uploaded_by_id` BIGINT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `extracted_text` LONGTEXT NULL,

    UNIQUE INDEX `candidate_resume_versions_storage_key_key`(`storage_key`),
    INDEX `candidate_resume_versions_candidate_id_idx`(`candidate_id`),
    INDEX `candidate_resume_versions_storage_key_idx`(`storage_key`),
    INDEX `candidate_resume_versions_is_current_idx`(`is_current`),
    INDEX `candidate_resume_versions_uploaded_by_id_idx`(`uploaded_by_id`),
    INDEX `candidate_resume_versions_candidate_id_created_at_idx`(`candidate_id`, `created_at` DESC),
    UNIQUE INDEX `candidate_resume_versions_candidate_id_version_key`(`candidate_id`, `version`),
    UNIQUE INDEX `candidate_resume_versions_id_candidate_id_key`(`id`, `candidate_id`),
    FULLTEXT INDEX `candidate_resume_versions_extracted_text_idx`(`extracted_text`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `candidate_ai_extractions` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `candidate_id` BIGINT NULL,
    `resume_id` BIGINT NOT NULL,
    `raw_extraction` JSON NULL,
    `parsed_data` JSON NULL,
    `confidence_score` DECIMAL(5, 2) NULL,
    `review_status` ENUM('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'EDITED_AND_APPROVED') NOT NULL DEFAULT 'PENDING_REVIEW',
    `reviewed_by_id` BIGINT NULL,
    `reviewed_at` DATETIME(3) NULL,
    `review_notes` TEXT NULL,
    `ai_execution_id` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `error_message` TEXT NULL,

    INDEX `candidate_ai_extractions_candidate_id_idx`(`candidate_id`),
    INDEX `candidate_ai_extractions_resume_id_idx`(`resume_id`),
    INDEX `candidate_ai_extractions_review_status_idx`(`review_status`),
    INDEX `candidate_ai_extractions_reviewed_by_id_idx`(`reviewed_by_id`),
    INDEX `candidate_ai_extractions_ai_execution_id_idx`(`ai_execution_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `clients` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `code` VARCHAR(50) NULL,
    `industry` VARCHAR(100) NULL,
    `website` VARCHAR(255) NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'ON_HOLD') NOT NULL DEFAULT 'ACTIVE',
    `tier` VARCHAR(50) NULL,
    `created_by_id` BIGINT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `clients_name_key`(`name`),
    UNIQUE INDEX `clients_code_key`(`code`),
    INDEX `clients_name_idx`(`name`),
    INDEX `clients_code_idx`(`code`),
    INDEX `clients_status_idx`(`status`),
    INDEX `clients_created_by_id_idx`(`created_by_id`),
    INDEX `clients_deleted_at_idx`(`deleted_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `client_contacts` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `client_id` BIGINT NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(50) NULL,
    `designation` VARCHAR(100) NULL,
    `is_primary` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    INDEX `client_contacts_client_id_idx`(`client_id`),
    INDEX `client_contacts_email_idx`(`email`),
    INDEX `client_contacts_is_primary_idx`(`is_primary`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `requirements` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `requirement_code` VARCHAR(30) NOT NULL,
    `client_id` BIGINT NOT NULL,
    `client_contact_id` BIGINT NULL,
    `title` VARCHAR(255) NOT NULL,
    `department` VARCHAR(150) NULL,
    `job_description_raw` LONGTEXT NULL,
    `job_description_storage_key` VARCHAR(500) NULL,
    `number_of_positions` INTEGER NOT NULL DEFAULT 1,
    `min_experience_years` DECIMAL(4, 2) NULL,
    `max_experience_years` DECIMAL(4, 2) NULL,
    `min_salary` DECIMAL(12, 2) NULL,
    `max_salary` DECIMAL(12, 2) NULL,
    `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
    `qualification` VARCHAR(255) NULL,
    `work_mode` ENUM('ONSITE', 'REMOTE', 'HYBRID') NOT NULL DEFAULT 'HYBRID',
    `location` VARCHAR(200) NULL,
    `priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM',
    `status` ENUM('NEW', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'CLOSED', 'CANCELLED') NOT NULL DEFAULT 'NEW',
    `target_closure_date` DATETIME(3) NULL,
    `closed_at` DATETIME(3) NULL,
    `created_by_id` BIGINT NOT NULL,
    `lead_id` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    `filled_position_count` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `requirements_requirement_code_key`(`requirement_code`),
    INDEX `requirements_requirement_code_idx`(`requirement_code`),
    INDEX `requirements_client_id_idx`(`client_id`),
    INDEX `requirements_status_idx`(`status`),
    INDEX `requirements_priority_idx`(`priority`),
    INDEX `requirements_created_by_id_idx`(`created_by_id`),
    INDEX `requirements_lead_id_idx`(`lead_id`),
    INDEX `requirements_deleted_at_idx`(`deleted_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `requirement_assignments` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `requirement_id` BIGINT NOT NULL,
    `user_id` BIGINT NOT NULL,
    `assigned_by_id` BIGINT NOT NULL,
    `assignment_type` ENUM('SELF', 'MANUAL') NOT NULL DEFAULT 'MANUAL',
    `status` ENUM('ACTIVE', 'UNASSIGNED', 'COMPLETED') NOT NULL DEFAULT 'ACTIVE',
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `unassigned_at` DATETIME(3) NULL,
    `unassigned_by_id` BIGINT NULL,
    `notes` TEXT NULL,

    INDEX `requirement_assignments_requirement_id_idx`(`requirement_id`),
    INDEX `requirement_assignments_user_id_idx`(`user_id`),
    INDEX `requirement_assignments_status_idx`(`status`),
    INDEX `requirement_assignments_assigned_at_idx`(`assigned_at`),
    INDEX `requirement_assignments_requirement_id_user_id_status_idx`(`requirement_id`, `user_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `requirement_status_history` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `requirement_id` BIGINT NOT NULL,
    `from_status` ENUM('NEW', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'CLOSED', 'CANCELLED') NULL,
    `to_status` ENUM('NEW', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'CLOSED', 'CANCELLED') NOT NULL,
    `changed_by_id` BIGINT NOT NULL,
    `reason` TEXT NULL,
    `changed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `requirement_status_history_requirement_id_idx`(`requirement_id`),
    INDEX `requirement_status_history_changed_by_id_idx`(`changed_by_id`),
    INDEX `requirement_status_history_changed_at_idx`(`changed_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `requirement_ai_extractions` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `requirement_id` BIGINT NOT NULL,
    `raw_extraction` JSON NULL,
    `extracted_skills` JSON NULL,
    `extracted_experience` JSON NULL,
    `extracted_salary` JSON NULL,
    `extracted_details` JSON NULL,
    `is_auto_applied` BOOLEAN NOT NULL DEFAULT false,
    `applied_at` DATETIME(3) NULL,
    `applied_by_id` BIGINT NULL,
    `ai_execution_id` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `source_id` BIGINT NULL,
    `document_id` BIGINT NULL,
    `error_message` TEXT NULL,
    `applied_values` JSON NULL,

    INDEX `requirement_ai_extractions_requirement_id_idx`(`requirement_id`),
    INDEX `requirement_ai_extractions_is_auto_applied_idx`(`is_auto_applied`),
    INDEX `requirement_ai_extractions_ai_execution_id_idx`(`ai_execution_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `submissions` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `requirement_id` BIGINT NOT NULL,
    `candidate_id` BIGINT NOT NULL,
    `recruiter_id` BIGINT NOT NULL,
    `resume_id` BIGINT NOT NULL,
    `status` ENUM('DRAFT', 'SUBMITTED_TO_LEAD', 'LEAD_REJECTED', 'APPROVED', 'SUBMITTED_TO_CLIENT', 'CLIENT_REJECTED', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL', 'SELECTED', 'CLOSED_NOT_PLACED', 'JOINED') NOT NULL DEFAULT 'DRAFT',
    `proposed_bill_rate` DECIMAL(12, 2) NULL,
    `proposed_pay_rate` DECIMAL(12, 2) NULL,
    `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
    `current_round` INTEGER NOT NULL DEFAULT 0,
    `lead_review_notes` TEXT NULL,
    `lead_reviewed_by_id` BIGINT NULL,
    `lead_reviewed_at` DATETIME(3) NULL,
    `client_rejection_reason` TEXT NULL,
    `client_rejected_at` DATETIME(3) NULL,
    `client_feedback` TEXT NULL,
    `submitted_to_client_at` DATETIME(3) NULL,
    `submitted_to_client_by_id` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    `assignment_id` BIGINT NULL,
    `resubmission_count` INTEGER NOT NULL DEFAULT 0,
    `last_resubmitted_at` DATETIME(3) NULL,

    INDEX `submissions_requirement_id_idx`(`requirement_id`),
    INDEX `submissions_candidate_id_idx`(`candidate_id`),
    INDEX `submissions_recruiter_id_idx`(`recruiter_id`),
    INDEX `submissions_resume_id_idx`(`resume_id`),
    INDEX `submissions_status_idx`(`status`),
    INDEX `submissions_deleted_at_idx`(`deleted_at`),
    UNIQUE INDEX `submissions_requirement_id_candidate_id_key`(`requirement_id`, `candidate_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `submission_profile_snapshots` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `submission_id` BIGINT NOT NULL,
    `snapshot_version` INTEGER NOT NULL DEFAULT 1,
    `resume_version` INTEGER NOT NULL,
    `candidate_snapshot_data` JSON NOT NULL,
    `sent_to_client_id` BIGINT NOT NULL,
    `sent_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `sent_by_id` BIGINT NOT NULL,
    `resume_id` BIGINT NOT NULL,

    INDEX `submission_profile_snapshots_submission_id_idx`(`submission_id`),
    INDEX `submission_profile_snapshots_sent_to_client_id_idx`(`sent_to_client_id`),
    INDEX `submission_profile_snapshots_sent_at_idx`(`sent_at`),
    UNIQUE INDEX `submission_profile_snapshots_submission_id_snapshot_version_key`(`submission_id`, `snapshot_version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `submission_ai_matches` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `submission_id` BIGINT NULL,
    `requirement_id` BIGINT NOT NULL,
    `candidate_id` BIGINT NOT NULL,
    `resume_id` BIGINT NOT NULL,
    `overall_score` DECIMAL(5, 2) NOT NULL,
    `skills_score` DECIMAL(5, 2) NULL,
    `experience_score` DECIMAL(5, 2) NULL,
    `domain_score` DECIMAL(5, 2) NULL,
    `matching_details` JSON NOT NULL,
    `ai_execution_id` BIGINT NULL,
    `evaluated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `submission_ai_matches_submission_id_idx`(`submission_id`),
    INDEX `submission_ai_matches_requirement_id_idx`(`requirement_id`),
    INDEX `submission_ai_matches_candidate_id_idx`(`candidate_id`),
    INDEX `submission_ai_matches_resume_id_idx`(`resume_id`),
    INDEX `submission_ai_matches_overall_score_idx`(`overall_score`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `submission_status_history` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `submission_id` BIGINT NOT NULL,
    `from_status` ENUM('DRAFT', 'SUBMITTED_TO_LEAD', 'LEAD_REJECTED', 'APPROVED', 'SUBMITTED_TO_CLIENT', 'CLIENT_REJECTED', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL', 'SELECTED', 'CLOSED_NOT_PLACED', 'JOINED') NULL,
    `to_status` ENUM('DRAFT', 'SUBMITTED_TO_LEAD', 'LEAD_REJECTED', 'APPROVED', 'SUBMITTED_TO_CLIENT', 'CLIENT_REJECTED', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL', 'SELECTED', 'CLOSED_NOT_PLACED', 'JOINED') NOT NULL,
    `changed_by_id` BIGINT NOT NULL,
    `notes` TEXT NULL,
    `changed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `submission_status_history_submission_id_idx`(`submission_id`),
    INDEX `submission_status_history_changed_by_id_idx`(`changed_by_id`),
    INDEX `submission_status_history_changed_at_idx`(`changed_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `interview_rounds` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `submission_id` BIGINT NOT NULL,
    `round_number` INTEGER NOT NULL,
    `round_type` ENUM('L1', 'L2', 'FINAL') NOT NULL DEFAULT 'L1',
    `status` ENUM('SCHEDULED', 'RESCHEDULED', 'COMPLETED_FEEDBACK_PENDING', 'PASS', 'FAIL', 'HOLD', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `scheduled_at` DATETIME(3) NOT NULL,
    `duration_minutes` INTEGER NULL DEFAULT 60,
    `meeting_link` VARCHAR(500) NULL,
    `interviewer_names` VARCHAR(255) NULL,
    `interviewer_emails` VARCHAR(500) NULL,
    `cancelled_reason` TEXT NULL,
    `cancelled_at` DATETIME(3) NULL,
    `cancelled_by_id` BIGINT NULL,
    `is_replacement` BOOLEAN NOT NULL DEFAULT false,
    `replaced_round_id` BIGINT NULL,
    `scheduled_by_id` BIGINT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    INDEX `interview_rounds_submission_id_idx`(`submission_id`),
    INDEX `interview_rounds_status_idx`(`status`),
    INDEX `interview_rounds_is_active_idx`(`is_active`),
    INDEX `interview_rounds_scheduled_at_idx`(`scheduled_at`),
    INDEX `interview_rounds_deleted_at_idx`(`deleted_at`),
    INDEX `interview_rounds_submission_id_is_active_idx`(`submission_id`, `is_active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `offers` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `submission_id` BIGINT NOT NULL,
    `offer_code` VARCHAR(50) NULL,
    `is_current` BOOLEAN NOT NULL DEFAULT true,
    `version` INTEGER NOT NULL DEFAULT 1,
    `replaced_offer_id` BIGINT NULL,
    `base_salary` DECIMAL(12, 2) NOT NULL,
    `variable_bonus` DECIMAL(12, 2) NULL,
    `total_ctc` DECIMAL(12, 2) NOT NULL,
    `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
    `offered_designation` VARCHAR(200) NOT NULL,
    `offered_location` VARCHAR(200) NULL,
    `offer_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `validity_date` DATETIME(3) NOT NULL,
    `joining_date` DATETIME(3) NOT NULL,
    `actual_joining_date` DATETIME(3) NULL,
    `offer_letter_storage_key` VARCHAR(500) NULL,
    `status` ENUM('DRAFT', 'RELEASED', 'ACCEPTED', 'DECLINED', 'JOINED', 'REPLACED') NOT NULL DEFAULT 'DRAFT',
    `decline_reason` TEXT NULL,
    `declined_at` DATETIME(3) NULL,
    `accepted_at` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `created_by_id` BIGINT NOT NULL,
    `updated_by_id` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `offers_offer_code_key`(`offer_code`),
    INDEX `offers_submission_id_idx`(`submission_id`),
    INDEX `offers_is_current_idx`(`is_current`),
    INDEX `offers_status_idx`(`status`),
    INDEX `offers_validity_date_idx`(`validity_date`),
    INDEX `offers_joining_date_idx`(`joining_date`),
    INDEX `offers_deleted_at_idx`(`deleted_at`),
    UNIQUE INDEX `offers_submission_id_version_key`(`submission_id`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `offer_status_history` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `offer_id` BIGINT NOT NULL,
    `from_status` ENUM('DRAFT', 'RELEASED', 'ACCEPTED', 'DECLINED', 'JOINED', 'REPLACED') NULL,
    `to_status` ENUM('DRAFT', 'RELEASED', 'ACCEPTED', 'DECLINED', 'JOINED', 'REPLACED') NOT NULL,
    `event_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `reason` TEXT NULL,
    `recorded_by_id` BIGINT NOT NULL,
    `metadata` JSON NULL,

    INDEX `offer_status_history_offer_id_idx`(`offer_id`),
    INDEX `offer_status_history_event_date_idx`(`event_date`),
    INDEX `offer_status_history_recorded_by_id_idx`(`recorded_by_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `communication_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `direction` ENUM('INBOUND', 'OUTBOUND') NOT NULL,
    `channel` ENUM('EMAIL', 'SMS', 'WHATSAPP', 'SYSTEM') NOT NULL DEFAULT 'EMAIL',
    `provider` ENUM('MICROSOFT_GRAPH', 'INTERNAL', 'OTHER') NOT NULL DEFAULT 'MICROSOFT_GRAPH',
    `message_id` VARCHAR(255) NULL,
    `conversation_id` VARCHAR(255) NULL,
    `subject` VARCHAR(500) NOT NULL,
    `sender` VARCHAR(255) NOT NULL,
    `body_text` LONGTEXT NULL,
    `body_html` LONGTEXT NULL,
    `has_attachments` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('DRAFT', 'QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'RECEIVED') NOT NULL DEFAULT 'SENT',
    `sent_at` DATETIME(3) NULL,
    `received_at` DATETIME(3) NULL,
    `user_id` BIGINT NULL,
    `candidate_id` BIGINT NULL,
    `requirement_id` BIGINT NULL,
    `submission_id` BIGINT NULL,
    `client_id` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,
    `offer_id` BIGINT NULL,

    INDEX `communication_logs_direction_idx`(`direction`),
    INDEX `communication_logs_channel_idx`(`channel`),
    INDEX `communication_logs_status_idx`(`status`),
    INDEX `communication_logs_sender_idx`(`sender`),
    INDEX `communication_logs_candidate_id_idx`(`candidate_id`),
    INDEX `communication_logs_requirement_id_idx`(`requirement_id`),
    INDEX `communication_logs_submission_id_idx`(`submission_id`),
    INDEX `communication_logs_client_id_idx`(`client_id`),
    INDEX `communication_logs_deleted_at_idx`(`deleted_at`),
    INDEX `communication_logs_created_at_idx`(`created_at`),
    INDEX `communication_logs_message_id_idx`(`message_id`),
    INDEX `communication_logs_conversation_id_idx`(`conversation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `communication_attempts` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `communication_id` BIGINT NOT NULL,
    `attempt_number` INTEGER NOT NULL,
    `status` ENUM('SUCCESS', 'FAILED') NOT NULL,
    `provider_response_code` VARCHAR(100) NULL,
    `provider_response_body` TEXT NULL,
    `error_message` TEXT NULL,
    `attempted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `communication_attempts_communication_id_idx`(`communication_id`),
    INDEX `communication_attempts_status_idx`(`status`),
    INDEX `communication_attempts_attempted_at_idx`(`attempted_at`),
    UNIQUE INDEX `communication_attempts_communication_id_attempt_number_key`(`communication_id`, `attempt_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `recipient_user_id` BIGINT NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `message` TEXT NOT NULL,
    `type` ENUM('SYSTEM', 'ASSIGNMENT', 'SUBMISSION', 'INTERVIEW', 'OFFER', 'ALERT') NOT NULL DEFAULT 'SYSTEM',
    `severity` ENUM('INFO', 'SUCCESS', 'WARNING', 'CRITICAL') NOT NULL DEFAULT 'INFO',
    `entity_type` VARCHAR(100) NULL,
    `entity_id` BIGINT NULL,
    `action_url` VARCHAR(500) NULL,
    `is_read` BOOLEAN NOT NULL DEFAULT false,
    `read_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `notifications_recipient_user_id_idx`(`recipient_user_id`),
    INDEX `notifications_is_read_idx`(`is_read`),
    INDEX `notifications_created_at_idx`(`created_at`),
    INDEX `notifications_recipient_user_id_is_read_created_at_idx`(`recipient_user_id`, `is_read`, `created_at` DESC),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `notification_delivery_attempts` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `attempt_number` INTEGER NOT NULL,
    `status` ENUM('SUCCESS', 'FAILED') NOT NULL,
    `provider` VARCHAR(50) NOT NULL DEFAULT 'MICROSOFT_GRAPH',
    `provider_response` TEXT NULL,
    `error_message` TEXT NULL,
    `attempted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `delivery_id` BIGINT NOT NULL,

    INDEX `notification_delivery_attempts_delivery_id_idx`(`delivery_id`),
    INDEX `notification_delivery_attempts_attempt_number_idx`(`attempt_number`),
    INDEX `notification_delivery_attempts_status_idx`(`status`),
    INDEX `notification_delivery_attempts_attempted_at_idx`(`attempted_at`),
    UNIQUE INDEX `notification_delivery_attempts_delivery_id_attempt_number_key`(`delivery_id`, `attempt_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `actor_user_id` BIGINT NULL,
    `action` VARCHAR(100) NOT NULL,
    `entity_name` VARCHAR(100) NOT NULL,
    `entity_id` BIGINT NULL,
    `old_values` JSON NULL,
    `new_values` JSON NULL,
    `ip_address` VARCHAR(45) NULL,
    `user_agent` TEXT NULL,
    `details` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `correlation_id` VARCHAR(100) NULL,

    INDEX `audit_logs_actor_user_id_idx`(`actor_user_id`),
    INDEX `audit_logs_action_idx`(`action`),
    INDEX `audit_logs_entity_name_idx`(`entity_name`),
    INDEX `audit_logs_entity_id_idx`(`entity_id`),
    INDEX `audit_logs_created_at_idx`(`created_at`),
    INDEX `audit_logs_correlation_id_idx`(`correlation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `activity_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT NOT NULL,
    `activity_type` VARCHAR(100) NOT NULL,
    `description` TEXT NOT NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `correlation_id` VARCHAR(100) NULL,

    INDEX `activity_logs_user_id_idx`(`user_id`),
    INDEX `activity_logs_activity_type_idx`(`activity_type`),
    INDEX `activity_logs_created_at_idx`(`created_at`),
    INDEX `activity_logs_correlation_id_idx`(`correlation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `workflow_executions` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `workflow_name` VARCHAR(150) NOT NULL,
    `workflow_type` VARCHAR(100) NOT NULL,
    `status` ENUM('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'TIMED_OUT') NOT NULL DEFAULT 'PENDING',
    `triggered_by_id` BIGINT NULL,
    `input_payload` JSON NULL,
    `output_payload` JSON NULL,
    `error_message` TEXT NULL,
    `started_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `duration_ms` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `correlation_id` VARCHAR(100) NULL,

    INDEX `workflow_executions_workflow_name_idx`(`workflow_name`),
    INDEX `workflow_executions_workflow_type_idx`(`workflow_type`),
    INDEX `workflow_executions_status_idx`(`status`),
    INDEX `workflow_executions_triggered_by_id_idx`(`triggered_by_id`),
    INDEX `workflow_executions_created_at_idx`(`created_at`),
    INDEX `workflow_executions_correlation_id_idx`(`correlation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `transaction_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `transaction_type` VARCHAR(100) NOT NULL,
    `reference_type` VARCHAR(100) NOT NULL,
    `reference_id` BIGINT NOT NULL,
    `actor_user_id` BIGINT NULL,
    `payload` JSON NOT NULL,
    `status` VARCHAR(50) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `correlation_id` VARCHAR(100) NULL,

    INDEX `transaction_logs_transaction_type_idx`(`transaction_type`),
    INDEX `transaction_logs_reference_type_idx`(`reference_type`),
    INDEX `transaction_logs_reference_id_idx`(`reference_id`),
    INDEX `transaction_logs_actor_user_id_idx`(`actor_user_id`),
    INDEX `transaction_logs_created_at_idx`(`created_at`),
    INDEX `transaction_logs_correlation_id_idx`(`correlation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `system_error_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `error_code` VARCHAR(100) NULL,
    `error_message` TEXT NOT NULL,
    `stack_trace` LONGTEXT NULL,
    `source` VARCHAR(150) NOT NULL,
    `request_url` VARCHAR(500) NULL,
    `request_method` VARCHAR(10) NULL,
    `request_payload` JSON NULL,
    `user_id` BIGINT NULL,
    `ip_address` VARCHAR(45) NULL,
    `is_resolved` BOOLEAN NOT NULL DEFAULT false,
    `resolved_at` DATETIME(3) NULL,
    `resolved_by_id` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `correlation_id` VARCHAR(100) NULL,

    INDEX `system_error_logs_error_code_idx`(`error_code`),
    INDEX `system_error_logs_source_idx`(`source`),
    INDEX `system_error_logs_is_resolved_idx`(`is_resolved`),
    INDEX `system_error_logs_user_id_idx`(`user_id`),
    INDEX `system_error_logs_created_at_idx`(`created_at`),
    INDEX `system_error_logs_correlation_id_idx`(`correlation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `performance_targets` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT NULL,
    `role_code` VARCHAR(50) NULL,
    `period_type` ENUM('MONTHLY', 'QUARTERLY', 'YEARLY') NOT NULL DEFAULT 'MONTHLY',
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NOT NULL,
    `target_requirements_worked` INTEGER NOT NULL DEFAULT 0,
    `target_candidates_sourced` INTEGER NOT NULL DEFAULT 0,
    `target_submissions` INTEGER NOT NULL DEFAULT 0,
    `target_interviews` INTEGER NOT NULL DEFAULT 0,
    `target_joinings` INTEGER NOT NULL DEFAULT 0,
    `target_revenue` DECIMAL(12, 2) NULL,
    `assigned_by_id` BIGINT NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `scope` ENUM('RECRUITER', 'TEAM', 'CLIENT') NOT NULL,
    `team_id` BIGINT NULL,
    `client_id` BIGINT NULL,

    INDEX `performance_targets_user_id_idx`(`user_id`),
    INDEX `performance_targets_role_code_idx`(`role_code`),
    INDEX `performance_targets_start_date_idx`(`start_date`),
    INDEX `performance_targets_end_date_idx`(`end_date`),
    INDEX `performance_targets_assigned_by_id_idx`(`assigned_by_id`),
    INDEX `performance_targets_scope_user_id_start_date_end_date_idx`(`scope`, `user_id`, `start_date`, `end_date`),
    INDEX `performance_targets_scope_team_id_start_date_end_date_idx`(`scope`, `team_id`, `start_date`, `end_date`),
    INDEX `performance_targets_scope_client_id_start_date_end_date_idx`(`scope`, `client_id`, `start_date`, `end_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `performance_target_history` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `target_id` BIGINT NOT NULL,
    `modified_by_id` BIGINT NOT NULL,
    `change_reason` TEXT NULL,
    `previous_values` JSON NOT NULL,
    `new_values` JSON NOT NULL,
    `changed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `performance_target_history_target_id_idx`(`target_id`),
    INDEX `performance_target_history_modified_by_id_idx`(`modified_by_id`),
    INDEX `performance_target_history_changed_at_idx`(`changed_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `report_generation_jobs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `report_type` ENUM('RECRUITER_PERFORMANCE', 'TEAM_PERFORMANCE', 'REQUIREMENT_PIPELINE', 'CLIENT_SUMMARY', 'EXECUTIVE_SUMMARY', 'CUSTOM') NOT NULL,
    `parameters` JSON NOT NULL,
    `status` ENUM('PENDING', 'GENERATING', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `file_storage_key` VARCHAR(500) NULL,
    `file_format` ENUM('PDF', 'XLSX', 'CSV') NOT NULL DEFAULT 'PDF',
    `file_size_bytes` BIGINT NULL,
    `error_message` TEXT NULL,
    `requested_by_id` BIGINT NOT NULL,
    `started_at` DATETIME(3) NULL,
    `completed_at` DATETIME(3) NULL,
    `expires_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `report_generation_jobs_report_type_idx`(`report_type`),
    INDEX `report_generation_jobs_status_idx`(`status`),
    INDEX `report_generation_jobs_requested_by_id_idx`(`requested_by_id`),
    INDEX `report_generation_jobs_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `document_assets` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `original_file_name` VARCHAR(255) NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `file_size_bytes` BIGINT NOT NULL,
    `file_hash` VARCHAR(128) NULL,
    `entity_type` VARCHAR(100) NOT NULL,
    `entity_id` BIGINT NOT NULL,
    `uploaded_by_id` BIGINT NOT NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `document_assets_storage_key_key`(`storage_key`),
    INDEX `document_assets_storage_key_idx`(`storage_key`),
    INDEX `document_assets_entity_type_entity_id_idx`(`entity_type`, `entity_id`),
    INDEX `document_assets_uploaded_by_id_idx`(`uploaded_by_id`),
    INDEX `document_assets_deleted_at_idx`(`deleted_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `skills` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,

    UNIQUE INDEX `skills_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `candidate_skills` (
    `candidate_id` BIGINT NOT NULL,
    `skill_id` BIGINT NOT NULL,

    INDEX `candidate_skills_skill_id_idx`(`skill_id`),
    PRIMARY KEY (`candidate_id`, `skill_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `candidate_education` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `candidate_id` BIGINT NOT NULL,
    `qualification` VARCHAR(255) NOT NULL,
    `institution` VARCHAR(255) NULL,
    `start_date` DATE NULL,
    `end_date` DATE NULL,

    INDEX `candidate_education_candidate_id_idx`(`candidate_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `candidate_work_experience` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `candidate_id` BIGINT NOT NULL,
    `employer` VARCHAR(255) NOT NULL,
    `designation` VARCHAR(200) NULL,
    `start_date` DATE NULL,
    `end_date` DATE NULL,
    `description` TEXT NULL,

    INDEX `candidate_work_experience_candidate_id_idx`(`candidate_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `candidate_search_index` (
    `candidate_id` BIGINT NOT NULL,
    `search_text` LONGTEXT NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    FULLTEXT INDEX `candidate_search_index_search_text_idx`(`search_text`),
    PRIMARY KEY (`candidate_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `requirement_skills` (
    `requirement_id` BIGINT NOT NULL,
    `skill_id` BIGINT NOT NULL,
    `classification` ENUM('MANDATORY', 'PREFERRED') NOT NULL,

    INDEX `requirement_skills_skill_id_classification_idx`(`skill_id`, `classification`),
    PRIMARY KEY (`requirement_id`, `skill_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `requirement_sources` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `requirement_id` BIGINT NOT NULL,
    `source_type` VARCHAR(100) NOT NULL,
    `source_reference` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `requirement_sources_requirement_id_idx`(`requirement_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `notification_deliveries` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `notification_id` BIGINT NOT NULL,
    `channel` ENUM('IN_APP', 'EMAIL') NOT NULL,
    `status` ENUM('PENDING', 'PROCESSING', 'DELIVERED', 'RETRYING', 'DEAD_LETTER') NOT NULL DEFAULT 'PENDING',
    `attempts_count` INTEGER NOT NULL DEFAULT 0,
    `next_retry_at` DATETIME(3) NULL,
    `last_attempt_at` DATETIME(3) NULL,
    `failed_reason` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `notification_deliveries_status_next_retry_at_idx`(`status`, `next_retry_at`),
    UNIQUE INDEX `notification_deliveries_notification_id_channel_key`(`notification_id`, `channel`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `communication_recipients` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `communication_id` BIGINT NOT NULL,
    `type` ENUM('TO', 'CC', 'BCC') NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `display_name` VARCHAR(255) NULL,

    INDEX `communication_recipients_communication_id_type_idx`(`communication_id`, `type`),
    INDEX `communication_recipients_email_idx`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `interview_schedule_history` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `round_id` BIGINT NOT NULL,
    `scheduled_at` DATETIME(3) NOT NULL,
    `duration_minutes` INTEGER NULL,
    `meeting_link` VARCHAR(500) NULL,
    `status` ENUM('SCHEDULED', 'RESCHEDULED', 'COMPLETED_FEEDBACK_PENDING', 'PASS', 'FAIL', 'HOLD', 'CANCELLED') NOT NULL,
    `reason` TEXT NULL,
    `changed_by_id` BIGINT NOT NULL,
    `changed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `interview_schedule_history_round_id_changed_at_idx`(`round_id`, `changed_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `interview_feedback` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `round_id` BIGINT NOT NULL,
    `outcome` ENUM('PASS', 'FAIL', 'HOLD') NOT NULL,
    `notes` TEXT NULL,
    `score` DECIMAL(4, 2) NULL,
    `is_current` BOOLEAN NOT NULL DEFAULT true,
    `recorded_by_id` BIGINT NOT NULL,
    `recorded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `interview_feedback_round_id_is_current_idx`(`round_id`, `is_current`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `requirement_documents` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `requirement_id` BIGINT NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `file_size_bytes` BIGINT NOT NULL,
    `file_hash` VARCHAR(128) NULL,
    `uploaded_by_id` BIGINT NOT NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `requirement_documents_storage_key_key`(`storage_key`),
    INDEX `requirement_documents_requirement_id_idx`(`requirement_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `offer_documents` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `offer_id` BIGINT NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `file_size_bytes` BIGINT NOT NULL,
    `file_hash` VARCHAR(128) NULL,
    `uploaded_by_id` BIGINT NOT NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `offer_documents_storage_key_key`(`storage_key`),
    INDEX `offer_documents_offer_id_idx`(`offer_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `communication_attachments` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `communication_id` BIGINT NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `file_size_bytes` BIGINT NOT NULL,
    `file_hash` VARCHAR(128) NULL,
    `uploaded_by_id` BIGINT NOT NULL,
    `uploaded_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `communication_attachments_storage_key_key`(`storage_key`),
    INDEX `communication_attachments_communication_id_idx`(`communication_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_permission_id_fkey` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_assigned_by_id_fkey` FOREIGN KEY (`assigned_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `teams` ADD CONSTRAINT `teams_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `team_members` ADD CONSTRAINT `team_members_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `team_members` ADD CONSTRAINT `team_members_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_sessions` ADD CONSTRAINT `user_sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_profiles` ADD CONSTRAINT `candidate_profiles_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_profiles` ADD CONSTRAINT `candidate_profiles_updated_by_id_fkey` FOREIGN KEY (`updated_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_resume_versions` ADD CONSTRAINT `candidate_resume_versions_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_resume_versions` ADD CONSTRAINT `candidate_resume_versions_uploaded_by_id_fkey` FOREIGN KEY (`uploaded_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_ai_extractions` ADD CONSTRAINT `candidate_ai_extractions_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_ai_extractions` ADD CONSTRAINT `candidate_ai_extractions_resume_id_fkey` FOREIGN KEY (`resume_id`) REFERENCES `candidate_resume_versions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_ai_extractions` ADD CONSTRAINT `candidate_ai_extractions_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_ai_extractions` ADD CONSTRAINT `candidate_ai_extractions_ai_execution_id_fkey` FOREIGN KEY (`ai_execution_id`) REFERENCES `workflow_executions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `clients` ADD CONSTRAINT `clients_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `client_contacts` ADD CONSTRAINT `client_contacts_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirements` ADD CONSTRAINT `requirements_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirements` ADD CONSTRAINT `requirements_client_contact_id_fkey` FOREIGN KEY (`client_contact_id`) REFERENCES `client_contacts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirements` ADD CONSTRAINT `requirements_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirements` ADD CONSTRAINT `requirements_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_assignments` ADD CONSTRAINT `requirement_assignments_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_assignments` ADD CONSTRAINT `requirement_assignments_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_assignments` ADD CONSTRAINT `requirement_assignments_assigned_by_id_fkey` FOREIGN KEY (`assigned_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_assignments` ADD CONSTRAINT `requirement_assignments_unassigned_by_id_fkey` FOREIGN KEY (`unassigned_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_status_history` ADD CONSTRAINT `requirement_status_history_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_status_history` ADD CONSTRAINT `requirement_status_history_changed_by_id_fkey` FOREIGN KEY (`changed_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_ai_extractions` ADD CONSTRAINT `requirement_ai_extractions_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_ai_extractions` ADD CONSTRAINT `requirement_ai_extractions_applied_by_id_fkey` FOREIGN KEY (`applied_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_ai_extractions` ADD CONSTRAINT `requirement_ai_extractions_ai_execution_id_fkey` FOREIGN KEY (`ai_execution_id`) REFERENCES `workflow_executions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_ai_extractions` ADD CONSTRAINT `requirement_ai_extractions_source_id_fkey` FOREIGN KEY (`source_id`) REFERENCES `requirement_sources`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_ai_extractions` ADD CONSTRAINT `requirement_ai_extractions_document_id_fkey` FOREIGN KEY (`document_id`) REFERENCES `requirement_documents`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_recruiter_id_fkey` FOREIGN KEY (`recruiter_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_resume_id_candidate_id_fkey` FOREIGN KEY (`resume_id`, `candidate_id`) REFERENCES `candidate_resume_versions`(`id`, `candidate_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_lead_reviewed_by_id_fkey` FOREIGN KEY (`lead_reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_submitted_to_client_by_id_fkey` FOREIGN KEY (`submitted_to_client_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_assignment_id_fkey` FOREIGN KEY (`assignment_id`) REFERENCES `requirement_assignments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_profile_snapshots` ADD CONSTRAINT `submission_profile_snapshots_submission_id_fkey` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_profile_snapshots` ADD CONSTRAINT `submission_profile_snapshots_sent_to_client_id_fkey` FOREIGN KEY (`sent_to_client_id`) REFERENCES `clients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_profile_snapshots` ADD CONSTRAINT `submission_profile_snapshots_sent_by_id_fkey` FOREIGN KEY (`sent_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_profile_snapshots` ADD CONSTRAINT `submission_profile_snapshots_resume_id_fkey` FOREIGN KEY (`resume_id`) REFERENCES `candidate_resume_versions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_ai_matches` ADD CONSTRAINT `submission_ai_matches_submission_id_fkey` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_ai_matches` ADD CONSTRAINT `submission_ai_matches_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_ai_matches` ADD CONSTRAINT `submission_ai_matches_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_ai_matches` ADD CONSTRAINT `submission_ai_matches_resume_id_candidate_id_fkey` FOREIGN KEY (`resume_id`, `candidate_id`) REFERENCES `candidate_resume_versions`(`id`, `candidate_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_ai_matches` ADD CONSTRAINT `submission_ai_matches_ai_execution_id_fkey` FOREIGN KEY (`ai_execution_id`) REFERENCES `workflow_executions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_status_history` ADD CONSTRAINT `submission_status_history_submission_id_fkey` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `submission_status_history` ADD CONSTRAINT `submission_status_history_changed_by_id_fkey` FOREIGN KEY (`changed_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_rounds` ADD CONSTRAINT `interview_rounds_submission_id_fkey` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_rounds` ADD CONSTRAINT `interview_rounds_scheduled_by_id_fkey` FOREIGN KEY (`scheduled_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_rounds` ADD CONSTRAINT `interview_rounds_cancelled_by_id_fkey` FOREIGN KEY (`cancelled_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_rounds` ADD CONSTRAINT `interview_rounds_replaced_round_id_fkey` FOREIGN KEY (`replaced_round_id`) REFERENCES `interview_rounds`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offers` ADD CONSTRAINT `offers_submission_id_fkey` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offers` ADD CONSTRAINT `offers_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offers` ADD CONSTRAINT `offers_updated_by_id_fkey` FOREIGN KEY (`updated_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offers` ADD CONSTRAINT `offers_replaced_offer_id_fkey` FOREIGN KEY (`replaced_offer_id`) REFERENCES `offers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offer_status_history` ADD CONSTRAINT `offer_status_history_offer_id_fkey` FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offer_status_history` ADD CONSTRAINT `offer_status_history_recorded_by_id_fkey` FOREIGN KEY (`recorded_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_logs` ADD CONSTRAINT `communication_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_logs` ADD CONSTRAINT `communication_logs_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_logs` ADD CONSTRAINT `communication_logs_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_logs` ADD CONSTRAINT `communication_logs_submission_id_fkey` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_logs` ADD CONSTRAINT `communication_logs_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_logs` ADD CONSTRAINT `communication_logs_offer_id_fkey` FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_attempts` ADD CONSTRAINT `communication_attempts_communication_id_fkey` FOREIGN KEY (`communication_id`) REFERENCES `communication_logs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_recipient_user_id_fkey` FOREIGN KEY (`recipient_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notification_delivery_attempts` ADD CONSTRAINT `notification_delivery_attempts_delivery_id_fkey` FOREIGN KEY (`delivery_id`) REFERENCES `notification_deliveries`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_actor_user_id_fkey` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `activity_logs` ADD CONSTRAINT `activity_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `workflow_executions` ADD CONSTRAINT `workflow_executions_triggered_by_id_fkey` FOREIGN KEY (`triggered_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `transaction_logs` ADD CONSTRAINT `transaction_logs_actor_user_id_fkey` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_error_logs` ADD CONSTRAINT `system_error_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_error_logs` ADD CONSTRAINT `system_error_logs_resolved_by_id_fkey` FOREIGN KEY (`resolved_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `performance_targets` ADD CONSTRAINT `performance_targets_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `performance_targets` ADD CONSTRAINT `performance_targets_assigned_by_id_fkey` FOREIGN KEY (`assigned_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `performance_targets` ADD CONSTRAINT `performance_targets_team_id_fkey` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `performance_targets` ADD CONSTRAINT `performance_targets_client_id_fkey` FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `performance_target_history` ADD CONSTRAINT `performance_target_history_target_id_fkey` FOREIGN KEY (`target_id`) REFERENCES `performance_targets`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `performance_target_history` ADD CONSTRAINT `performance_target_history_modified_by_id_fkey` FOREIGN KEY (`modified_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `report_generation_jobs` ADD CONSTRAINT `report_generation_jobs_requested_by_id_fkey` FOREIGN KEY (`requested_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `document_assets` ADD CONSTRAINT `document_assets_uploaded_by_id_fkey` FOREIGN KEY (`uploaded_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_skills` ADD CONSTRAINT `candidate_skills_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_skills` ADD CONSTRAINT `candidate_skills_skill_id_fkey` FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_education` ADD CONSTRAINT `candidate_education_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_work_experience` ADD CONSTRAINT `candidate_work_experience_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `candidate_search_index` ADD CONSTRAINT `candidate_search_index_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_skills` ADD CONSTRAINT `requirement_skills_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_skills` ADD CONSTRAINT `requirement_skills_skill_id_fkey` FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_sources` ADD CONSTRAINT `requirement_sources_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notification_deliveries` ADD CONSTRAINT `notification_deliveries_notification_id_fkey` FOREIGN KEY (`notification_id`) REFERENCES `notifications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_recipients` ADD CONSTRAINT `communication_recipients_communication_id_fkey` FOREIGN KEY (`communication_id`) REFERENCES `communication_logs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_schedule_history` ADD CONSTRAINT `interview_schedule_history_round_id_fkey` FOREIGN KEY (`round_id`) REFERENCES `interview_rounds`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_schedule_history` ADD CONSTRAINT `interview_schedule_history_changed_by_id_fkey` FOREIGN KEY (`changed_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_feedback` ADD CONSTRAINT `interview_feedback_round_id_fkey` FOREIGN KEY (`round_id`) REFERENCES `interview_rounds`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `interview_feedback` ADD CONSTRAINT `interview_feedback_recorded_by_id_fkey` FOREIGN KEY (`recorded_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_documents` ADD CONSTRAINT `requirement_documents_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `requirement_documents` ADD CONSTRAINT `requirement_documents_uploaded_by_id_fkey` FOREIGN KEY (`uploaded_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offer_documents` ADD CONSTRAINT `offer_documents_offer_id_fkey` FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `offer_documents` ADD CONSTRAINT `offer_documents_uploaded_by_id_fkey` FOREIGN KEY (`uploaded_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_attachments` ADD CONSTRAINT `communication_attachments_communication_id_fkey` FOREIGN KEY (`communication_id`) REFERENCES `communication_logs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `communication_attachments` ADD CONSTRAINT `communication_attachments_uploaded_by_id_fkey` FOREIGN KEY (`uploaded_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- MySQL-only business constraints. Functional indexes use hidden generated
-- columns so no writable helper columns are exposed through Prisma Client.
CREATE UNIQUE INDEX uq_requirement_active_assignment ON requirement_assignments
  (requirement_id, user_id, (CASE WHEN status = 'ACTIVE' THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_submission_active_interview ON interview_rounds
  (submission_id, (CASE WHEN is_active THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_round_current_feedback ON interview_feedback
  (round_id, (CASE WHEN is_current THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_submission_current_offer ON offers
  (submission_id, (CASE WHEN is_current THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_user_active_role ON user_roles
  (user_id, role_id, (CASE WHEN ended_at IS NULL THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_user_active_team ON team_members
  (user_id, team_id, (CASE WHEN ended_at IS NULL THEN 1 ELSE NULL END));

ALTER TABLE performance_targets ADD CONSTRAINT ck_target_scope CHECK (
  (scope = 'RECRUITER' AND user_id IS NOT NULL AND team_id IS NULL AND client_id IS NULL) OR
  (scope = 'TEAM' AND user_id IS NULL AND team_id IS NOT NULL AND client_id IS NULL) OR
  (scope = 'CLIENT' AND user_id IS NULL AND team_id IS NULL AND client_id IS NOT NULL)
);
ALTER TABLE candidate_resume_versions ADD CONSTRAINT ck_resume_version CHECK (version >= 0);
ALTER TABLE submissions ADD CONSTRAINT ck_resubmission_count CHECK (resubmission_count >= 0),
  ADD CONSTRAINT ck_lead_rejection CHECK
    (status <> 'LEAD_REJECTED' OR (lead_review_notes IS NOT NULL AND CHAR_LENGTH(TRIM(lead_review_notes)) > 0));
ALTER TABLE interview_feedback ADD CONSTRAINT ck_fail_notes CHECK
  (outcome <> 'FAIL' OR (notes IS NOT NULL AND CHAR_LENGTH(TRIM(notes)) > 0));
ALTER TABLE offers ADD CONSTRAINT ck_offer_dates CHECK (validity_date <= joining_date),
  ADD CONSTRAINT ck_offer_decline CHECK
    (status <> 'DECLINED' OR (decline_reason IS NOT NULL AND CHAR_LENGTH(TRIM(decline_reason)) > 0)),
  ADD CONSTRAINT ck_joined_date CHECK (status <> 'JOINED' OR actual_joining_date IS NOT NULL);
ALTER TABLE notification_deliveries ADD CONSTRAINT ck_delivery_attempts CHECK (attempts_count BETWEEN 0 AND 5);
ALTER TABLE notification_delivery_attempts ADD CONSTRAINT ck_attempt_number CHECK (attempt_number BETWEEN 1 AND 5);
