-- CreateTable
CREATE TABLE `system_config_categories` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `category_key` VARCHAR(100) NOT NULL,
    `category_name` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `display_order` INTEGER NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `system_config_categories_category_key_key`(`category_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `system_configurations` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `category_id` BIGINT NOT NULL,
    `config_key` VARCHAR(150) NOT NULL,
    `config_name` VARCHAR(200) NOT NULL,
    `description` TEXT NULL,
    `config_value` JSON NOT NULL,
    `default_value` JSON NULL,
    `data_type` VARCHAR(30) NOT NULL,
    `validation_rules` JSON NULL,
    `application_mode` VARCHAR(30) NOT NULL,
    `is_editable` BOOLEAN NOT NULL DEFAULT true,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `version` INTEGER NOT NULL DEFAULT 1,
    `updated_by` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `system_configurations_config_key_key`(`config_key`),
    INDEX `system_configurations_category_id_is_active_idx`(`category_id`, `is_active`),
    INDEX `system_configurations_updated_by_idx`(`updated_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- CreateTable
CREATE TABLE `system_feature_toggles` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `category_id` BIGINT NOT NULL,
    `feature_key` VARCHAR(150) NOT NULL,
    `feature_name` VARCHAR(200) NOT NULL,
    `description` TEXT NULL,
    `is_enabled` BOOLEAN NOT NULL DEFAULT false,
    `is_editable` BOOLEAN NOT NULL DEFAULT true,
    `version` INTEGER NOT NULL DEFAULT 1,
    `updated_by` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `system_feature_toggles_feature_key_key`(`feature_key`),
    INDEX `system_feature_toggles_category_id_idx`(`category_id`),
    INDEX `system_feature_toggles_updated_by_idx`(`updated_by`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- AddForeignKey
ALTER TABLE `system_configurations` ADD CONSTRAINT `system_configurations_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `system_config_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_configurations` ADD CONSTRAINT `system_configurations_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_feature_toggles` ADD CONSTRAINT `system_feature_toggles_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `system_config_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_feature_toggles` ADD CONSTRAINT `system_feature_toggles_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE system_configurations ADD CONSTRAINT ck_system_config_version CHECK (version >= 1),
  ADD CONSTRAINT ck_system_config_data_type CHECK (data_type IN ('STRING','INTEGER','DECIMAL','BOOLEAN','JSON')),
  ADD CONSTRAINT ck_system_config_application_mode CHECK (application_mode IN ('HOT_RELOAD','RESTART_REQUIRED'));
ALTER TABLE system_feature_toggles ADD CONSTRAINT ck_system_feature_version CHECK (version >= 1);
