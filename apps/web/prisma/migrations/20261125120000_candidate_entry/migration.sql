ALTER TABLE `candidate_profiles`
 ADD COLUMN `external_reference` VARCHAR(100) NULL,
 ADD COLUMN `profile_date` DATE NULL,
 ADD COLUMN `linkedin_url` VARCHAR(500) NULL,
 ADD COLUMN `highest_qualification` VARCHAR(255) NULL,
 ADD COLUMN `skills_text` TEXT NULL,
 ADD COLUMN `technologies` TEXT NULL,
 ADD COLUMN `interview_availability` VARCHAR(1000) NULL,
 ADD COLUMN `offer_in_hand` BOOLEAN NULL,
 ADD COLUMN `reason_for_change` TEXT NULL;

CREATE TABLE `candidate_entry_drafts` (
 `id` BIGINT NOT NULL AUTO_INCREMENT,
 `user_id` BIGINT NOT NULL,
 `profile` JSON NOT NULL,
 `resume_storage_key` VARCHAR(500) NULL,
 `resume_file_name` VARCHAR(255) NULL,
 `resume_mime_type` VARCHAR(150) NULL,
 `resume_file_size` BIGINT NULL,
 `resume_hash` CHAR(64) NULL,
 `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 `updated_at` DATETIME(3) NOT NULL,
 PRIMARY KEY (`id`),
 INDEX `candidate_entry_drafts_user_id_updated_at_idx` (`user_id`, `updated_at`),
 CONSTRAINT `candidate_entry_drafts_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
