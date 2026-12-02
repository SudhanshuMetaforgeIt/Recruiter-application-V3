CREATE TABLE `client_sender_rules` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `sender_email` VARCHAR(254) COLLATE utf8mb4_0900_as_cs NOT NULL,
    `client_id` BIGINT NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `client_sender_rules_sender_email_key`(`sender_email`),
    INDEX `client_sender_rules_client_id_idx`(`client_id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `client_sender_rules_client_id_fkey` FOREIGN KEY (`client_id`)
        REFERENCES `clients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- Bootstrap only the exact addresses previously confirmed for active clients.
-- Fresh databases without these clients start with an empty registry.
START TRANSACTION;

INSERT INTO `client_sender_rules` (`sender_email`, `client_id`, `updated_at`)
SELECT approved.sender_email, clients.id, CURRENT_TIMESTAMP(3)
FROM (
    SELECT 'anusha.k@iexcel.co.in' AS sender_email, 'Accenture' AS client_name
    UNION ALL SELECT 'neeharika.s@iexcel.co.in', 'Accenture'
    UNION ALL SELECT 'hiring@iexcel.co.in', 'Accenture'
    UNION ALL SELECT 'janani.m@idexcel.com', 'LTTS'
    UNION ALL SELECT 'vaishnavi.g@idexcel.com', 'Deloitte'
    UNION ALL SELECT 'vineeth.v@eximietas.design', 'Eximietas Design'
    UNION ALL SELECT 'rajmohan@levitateconsulting.tech', 'Levitate Consulting'
) AS approved
JOIN `clients` ON clients.name = approved.client_name
WHERE clients.status = 'ACTIVE' AND clients.deleted_at IS NULL;

INSERT INTO `audit_logs` (`action`, `entity_name`, `entity_id`, `new_values`, `details`)
SELECT 'CLIENT_SENDER_RULE_BOOTSTRAPPED', 'CLIENT_SENDER_RULE', id,
       JSON_OBJECT('senderEmail', sender_email, 'clientId', CAST(client_id AS CHAR), 'isActive', TRUE),
       JSON_OBJECT('source', 'approved V2 client mappings')
FROM `client_sender_rules`;

COMMIT;
