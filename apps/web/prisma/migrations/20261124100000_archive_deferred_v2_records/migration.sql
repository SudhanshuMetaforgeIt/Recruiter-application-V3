CREATE TABLE `legacy_v2_deferred_records` (
    `source_collection` VARCHAR(64) NOT NULL,
    `source_object_id` CHAR(24) NOT NULL,
    `source_archive_hash` CHAR(64) NOT NULL,
    `review_reason` VARCHAR(100) NOT NULL,
    `review_field` VARCHAR(100) NULL,
    `source_bson` LONGBLOB NOT NULL,
    `archived_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`source_collection`, `source_object_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
