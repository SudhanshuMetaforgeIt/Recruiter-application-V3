-- Expand first so existing rows and status history can be converted safely.
ALTER TABLE `requirements` MODIFY `status` ENUM('NEW','ASSIGNED','IN_PROGRESS','ON_HOLD','CLOSED','CANCELLED','OPEN','SOURCING','SUBMISSION','INTERVIEWED','REOPENED') NOT NULL DEFAULT 'OPEN';
ALTER TABLE `requirement_status_history`
  MODIFY `from_status` ENUM('NEW','ASSIGNED','IN_PROGRESS','ON_HOLD','CLOSED','CANCELLED','OPEN','SOURCING','SUBMISSION','INTERVIEWED','REOPENED') NULL,
  MODIFY `to_status` ENUM('NEW','ASSIGNED','IN_PROGRESS','ON_HOLD','CLOSED','CANCELLED','OPEN','SOURCING','SUBMISSION','INTERVIEWED','REOPENED') NOT NULL;

START TRANSACTION;
-- Preserve old values before normalization. On Hold records remain unchanged.
INSERT INTO `audit_logs` (`action`, `entity_name`, `entity_id`, `old_values`, `new_values`, `details`, `created_at`)
SELECT 'REQUIREMENT_STATUS_MIGRATED', 'REQUIREMENT', `id`,
  JSON_OBJECT('status', `status`),
  JSON_OBJECT('status', CASE `status` WHEN 'NEW' THEN 'OPEN' WHEN 'IN_PROGRESS' THEN 'SOURCING' WHEN 'CANCELLED' THEN 'CLOSED' ELSE `status` END),
  JSON_OBJECT('migration', '20261124120000_requirement_workflow_states'), CURRENT_TIMESTAMP(3)
FROM `requirements` WHERE `status` IN ('NEW','IN_PROGRESS','CANCELLED');

INSERT INTO `audit_logs` (`action`, `entity_name`, `entity_id`, `old_values`, `new_values`, `details`, `created_at`)
SELECT 'REQUIREMENT_HISTORY_STATUS_MIGRATED', 'REQUIREMENT_STATUS_HISTORY', `id`,
  JSON_OBJECT('fromStatus', `from_status`, 'toStatus', `to_status`),
  JSON_OBJECT('fromStatus', CASE `from_status` WHEN 'NEW' THEN 'OPEN' WHEN 'IN_PROGRESS' THEN 'SOURCING' WHEN 'CANCELLED' THEN 'CLOSED' ELSE `from_status` END,
              'toStatus', CASE `to_status` WHEN 'NEW' THEN 'OPEN' WHEN 'IN_PROGRESS' THEN 'SOURCING' WHEN 'CANCELLED' THEN 'CLOSED' ELSE `to_status` END),
  JSON_OBJECT('migration', '20261124120000_requirement_workflow_states'), CURRENT_TIMESTAMP(3)
FROM `requirement_status_history` WHERE `from_status` IN ('NEW','IN_PROGRESS','CANCELLED') OR `to_status` IN ('NEW','IN_PROGRESS','CANCELLED');

UPDATE `requirements` SET `status` = CASE `status` WHEN 'NEW' THEN 'OPEN' WHEN 'IN_PROGRESS' THEN 'SOURCING' WHEN 'CANCELLED' THEN 'CLOSED' ELSE `status` END
WHERE `status` IN ('NEW','IN_PROGRESS','CANCELLED');
UPDATE `requirement_status_history` SET
  `from_status` = CASE `from_status` WHEN 'NEW' THEN 'OPEN' WHEN 'IN_PROGRESS' THEN 'SOURCING' WHEN 'CANCELLED' THEN 'CLOSED' ELSE `from_status` END,
  `to_status` = CASE `to_status` WHEN 'NEW' THEN 'OPEN' WHEN 'IN_PROGRESS' THEN 'SOURCING' WHEN 'CANCELLED' THEN 'CLOSED' ELSE `to_status` END
WHERE `from_status` IN ('NEW','IN_PROGRESS','CANCELLED') OR `to_status` IN ('NEW','IN_PROGRESS','CANCELLED');
COMMIT;

ALTER TABLE `requirements` MODIFY `status` ENUM('OPEN','ASSIGNED','SOURCING','SUBMISSION','INTERVIEWED','CLOSED','REOPENED','ON_HOLD') NOT NULL DEFAULT 'OPEN';
ALTER TABLE `requirement_status_history`
  MODIFY `from_status` ENUM('OPEN','ASSIGNED','SOURCING','SUBMISSION','INTERVIEWED','CLOSED','REOPENED','ON_HOLD') NULL,
  MODIFY `to_status` ENUM('OPEN','ASSIGNED','SOURCING','SUBMISSION','INTERVIEWED','CLOSED','REOPENED','ON_HOLD') NOT NULL;
