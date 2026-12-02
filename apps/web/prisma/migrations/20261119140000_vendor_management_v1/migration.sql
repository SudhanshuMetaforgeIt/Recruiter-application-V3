-- AlterTable
ALTER TABLE `submissions` ADD COLUMN `vendor_candidate_source_id` BIGINT NULL;

-- AlterTable
ALTER TABLE `communication_logs` ADD COLUMN `graph_mailbox_id` VARCHAR(255) NULL,
    ADD COLUMN `graph_message_dedup_key` CHAR(64) NULL;

-- CreateTable
CREATE TABLE `vendors` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `vendor_code` VARCHAR(50) NOT NULL,
    `vendor_name` VARCHAR(200) NOT NULL,
    `account_status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `vendors_vendor_code_key`(`vendor_code`),
    INDEX `vendors_account_status_deleted_at_idx`(`account_status`, `deleted_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `vendor_users` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `vendor_id` BIGINT NOT NULL,
    `user_id` BIGINT NOT NULL,
    `is_primary_contact` BOOLEAN NOT NULL DEFAULT false,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `vendor_users_user_id_key`(`user_id`),
    INDEX `vendor_users_vendor_id_is_active_idx`(`vendor_id`, `is_active`),
    UNIQUE INDEX `vendor_users_vendor_id_user_id_key`(`vendor_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `vendor_contacts` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `vendor_id` BIGINT NOT NULL,
    `contact_name` VARCHAR(200) NOT NULL,
    `email` VARCHAR(320) NOT NULL,
    `normalized_email` VARCHAR(320) NOT NULL,
    `email_domain` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(30) NULL,
    `is_primary` BOOLEAN NOT NULL DEFAULT false,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `allow_domain_matching` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `vendor_contacts_normalized_email_idx`(`normalized_email`),
    INDEX `vendor_contacts_email_domain_idx`(`email_domain`),
    INDEX `vendor_contacts_email_domain_is_active_allow_domain_matching_idx`(`email_domain`, `is_active`, `allow_domain_matching`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `vendor_requirement_shares` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `vendor_id` BIGINT NOT NULL,
    `requirement_id` BIGINT NOT NULL,
    `shared_by` BIGINT NOT NULL,
    `shared_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `share_status` ENUM('SHARED', 'WITHDRAWN', 'CLOSED') NOT NULL DEFAULT 'SHARED',
    `withdrawn_by` BIGINT NULL,
    `withdrawn_at` DATETIME(3) NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `vendor_requirement_shares_vendor_id_share_status_idx`(`vendor_id`, `share_status`),
    INDEX `vendor_requirement_shares_requirement_id_share_status_idx`(`requirement_id`, `share_status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `vendor_response_records` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `vendor_id` BIGINT NULL,
    `vendor_requirement_share_id` BIGINT NULL,
    `communication_log_id` BIGINT NOT NULL,
    `matched_requirement_id` BIGINT NULL,
    `sender_email` VARCHAR(320) NOT NULL,
    `email_subject` VARCHAR(500) NULL,
    `received_at` DATETIME(3) NOT NULL,
    `vendor_match_method` ENUM('EXACT_EMAIL', 'DOMAIN', 'MANUAL') NULL,
    `requirement_match_method` ENUM('THREAD', 'REQUIREMENT_CODE', 'CONTENT', 'MANUAL') NULL,
    `processing_status` ENUM('RECEIVED', 'PROCESSING', 'PROCESSED', 'REVIEW_REQUIRED', 'FAILED') NOT NULL DEFAULT 'RECEIVED',
    `failure_reason` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `vendor_response_records_communication_log_id_key`(`communication_log_id`),
    INDEX `vendor_response_records_vendor_id_received_at_idx`(`vendor_id`, `received_at`),
    INDEX `vendor_response_records_processing_status_received_at_idx`(`processing_status`, `received_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `vendor_candidate_sources` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `vendor_response_record_id` BIGINT NOT NULL,
    `candidate_id` BIGINT NULL,
    `resume_version_id` BIGINT NULL,
    `candidate_name_extracted` VARCHAR(200) NULL,
    `candidate_email_extracted` VARCHAR(320) NULL,
    `candidate_phone_extracted` VARCHAR(30) NULL,
    `review_status` ENUM('PENDING', 'APPROVED_NEW', 'LINKED_EXISTING', 'REJECTED', 'CLARIFICATION_REQUIRED') NOT NULL DEFAULT 'PENDING',
    `reviewed_by` BIGINT NULL,
    `reviewed_at` DATETIME(3) NULL,
    `rejection_reason` TEXT NULL,
    `review_notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `vendor_candidate_sources_candidate_id_idx`(`candidate_id`),
    INDEX `vendor_candidate_sources_review_status_idx`(`review_status`),
    INDEX `vendor_candidate_sources_vendor_response_record_id_idx`(`vendor_response_record_id`),
    UNIQUE INDEX `vendor_candidate_sources_id_candidate_id_key`(`id`, `candidate_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `vendor_ai_extractions` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `vendor_response_record_id` BIGINT NOT NULL,
    `extraction_version` INTEGER NOT NULL,
    `extracted_data` JSON NOT NULL,
    `processing_status` ENUM('PENDING', 'SUCCESS', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `ai_model` VARCHAR(150) NULL,
    `prompt_version` VARCHAR(100) NULL,
    `processed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `vendor_ai_extractions_processing_status_created_at_idx`(`processing_status`, `created_at`),
    UNIQUE INDEX `vendor_ai_extractions_vendor_response_record_id_extraction_v_key`(`vendor_response_record_id`, `extraction_version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateIndex
CREATE INDEX `submissions_vendor_candidate_source_id_candidate_id_idx` ON `submissions`(`vendor_candidate_source_id`, `candidate_id`);

-- CreateIndex
CREATE UNIQUE INDEX `communication_logs_graph_message_dedup_key_key` ON `communication_logs`(`graph_message_dedup_key`);

-- AddForeignKey
ALTER TABLE `submissions` ADD CONSTRAINT `submissions_vendor_candidate_source_id_candidate_id_fkey` FOREIGN KEY (`vendor_candidate_source_id`, `candidate_id`) REFERENCES `vendor_candidate_sources`(`id`, `candidate_id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Preserve inactive contact/share history while protecting current identity.
CREATE UNIQUE INDEX uq_vendor_active_contact_email ON vendor_contacts
  ((CASE WHEN is_active THEN normalized_email ELSE NULL END));
CREATE UNIQUE INDEX uq_vendor_active_requirement_share ON vendor_requirement_shares
  (vendor_id, requirement_id, (CASE WHEN share_status = 'SHARED' THEN 1 ELSE NULL END));

ALTER TABLE vendor_contacts ADD CONSTRAINT ck_vendor_contact_normalization CHECK (
  CAST(normalized_email AS BINARY) = CAST(LOWER(TRIM(email)) AS BINARY) AND
  CAST(email_domain AS BINARY) = CAST(LOWER(SUBSTRING_INDEX(TRIM(email), '@', -1)) AS BINARY)
);
ALTER TABLE vendor_candidate_sources ADD CONSTRAINT ck_vendor_rejection_reason CHECK
  (review_status <> 'REJECTED' OR (rejection_reason IS NOT NULL AND CHAR_LENGTH(TRIM(rejection_reason)) > 0)),
  ADD CONSTRAINT ck_vendor_approved_candidate CHECK
  (review_status NOT IN ('APPROVED_NEW', 'LINKED_EXISTING') OR candidate_id IS NOT NULL),
  ADD CONSTRAINT ck_vendor_resume_candidate CHECK
  (resume_version_id IS NULL OR candidate_id IS NOT NULL);
ALTER TABLE communication_logs ADD CONSTRAINT ck_graph_message_identity CHECK (
  (graph_mailbox_id IS NULL AND graph_message_dedup_key IS NULL) OR
  (graph_mailbox_id IS NOT NULL AND message_id IS NOT NULL AND graph_message_dedup_key IS NOT NULL AND
    graph_message_dedup_key = SHA2(CONCAT(provider, CHAR(0), graph_mailbox_id, CHAR(0), message_id), 256))
);

-- AddForeignKey
ALTER TABLE `vendor_users` ADD CONSTRAINT `vendor_users_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_users` ADD CONSTRAINT `vendor_users_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_contacts` ADD CONSTRAINT `vendor_contacts_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_requirement_shares` ADD CONSTRAINT `vendor_requirement_shares_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_requirement_shares` ADD CONSTRAINT `vendor_requirement_shares_requirement_id_fkey` FOREIGN KEY (`requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_requirement_shares` ADD CONSTRAINT `vendor_requirement_shares_shared_by_fkey` FOREIGN KEY (`shared_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_requirement_shares` ADD CONSTRAINT `vendor_requirement_shares_withdrawn_by_fkey` FOREIGN KEY (`withdrawn_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_response_records` ADD CONSTRAINT `vendor_response_records_vendor_id_fkey` FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_response_records` ADD CONSTRAINT `vendor_response_records_vendor_requirement_share_id_fkey` FOREIGN KEY (`vendor_requirement_share_id`) REFERENCES `vendor_requirement_shares`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_response_records` ADD CONSTRAINT `vendor_response_records_communication_log_id_fkey` FOREIGN KEY (`communication_log_id`) REFERENCES `communication_logs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_response_records` ADD CONSTRAINT `vendor_response_records_matched_requirement_id_fkey` FOREIGN KEY (`matched_requirement_id`) REFERENCES `requirements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_candidate_sources` ADD CONSTRAINT `vendor_candidate_sources_vendor_response_record_id_fkey` FOREIGN KEY (`vendor_response_record_id`) REFERENCES `vendor_response_records`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_candidate_sources` ADD CONSTRAINT `vendor_candidate_sources_candidate_id_fkey` FOREIGN KEY (`candidate_id`) REFERENCES `candidate_profiles`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `vendor_candidate_sources` ADD CONSTRAINT `vendor_candidate_sources_resume_version_id_candidate_id_fkey` FOREIGN KEY (`resume_version_id`, `candidate_id`) REFERENCES `candidate_resume_versions`(`id`, `candidate_id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `vendor_candidate_sources` ADD CONSTRAINT `vendor_candidate_sources_reviewed_by_fkey` FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `vendor_ai_extractions` ADD CONSTRAINT `vendor_ai_extractions_vendor_response_record_id_fkey` FOREIGN KEY (`vendor_response_record_id`) REFERENCES `vendor_response_records`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
-- Vendor Management V1.0: additive only. Existing rows retain NULL attribution
-- and mailbox identifiers; no retroactive vendor credit or data transformation.
