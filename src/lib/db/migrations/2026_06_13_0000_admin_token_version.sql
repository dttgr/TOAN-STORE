-- Keep admin auth schema aligned with the runtime model.
-- Admin JWT validation reads token_version to invalidate old sessions.
SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'admin_users'
       AND COLUMN_NAME = 'token_version') = 0,
    'ALTER TABLE admin_users ADD COLUMN token_version INT DEFAULT 1 AFTER two_factor_backup_codes',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
