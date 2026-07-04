-- Align restored/development databases with the current runtime schema.

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'carts'
       AND COLUMN_NAME = 'abandoned_email_sent') = 0,
    'ALTER TABLE carts ADD COLUMN abandoned_email_sent TINYINT DEFAULT 0 AFTER expires_at',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'data_requests'
       AND COLUMN_NAME = 'reason') = 0,
    'ALTER TABLE data_requests ADD COLUMN reason TEXT AFTER status',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COLUMN_TYPE
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'data_requests'
       AND COLUMN_NAME = 'request_type') NOT LIKE '%modify%',
    'ALTER TABLE data_requests MODIFY COLUMN request_type ENUM(''export'', ''delete'', ''modify'') NOT NULL',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'warehouses'
       AND COLUMN_NAME = 'address') = 0,
    'ALTER TABLE warehouses ADD COLUMN address TEXT AFTER name',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE warehouses
SET address = location
WHERE address IS NULL
  AND location IS NOT NULL;

-- Admin email templates are imported by /api/admin/settings/emails.
CREATE TABLE IF NOT EXISTS email_templates (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  html_body LONGTEXT NOT NULL,
  variables TEXT,
  description VARCHAR(500),
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY email_templates_slug_unique (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Admin newsletter campaign history is read together with subscriptions.
CREATE TABLE IF NOT EXISTS newsletter_campaigns (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  recipient_count INT DEFAULT 0,
  sent_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  admin_id BIGINT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY idx_newsletter_campaign_sent_at (sent_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Internal notes used by /api/admin/customers/[userId]/notes.
CREATE TABLE IF NOT EXISTS customer_notes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  admin_id BIGINT UNSIGNED NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_note_user (user_id),
  KEY idx_note_admin (admin_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Keep role_permissions compatible with the current Drizzle schema while
-- preserving the real uniqueness rule on role_id + permission_id.
SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'role_permissions'
       AND COLUMN_NAME = 'id') = 0,
    'ALTER TABLE role_permissions DROP PRIMARY KEY, ADD COLUMN id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST, ADD UNIQUE KEY role_permissions_role_id_permission_id_unique (role_id, permission_id)',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Collections schema used by dynamic page/product grouping code.
SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'collections'
       AND COLUMN_NAME = 'image_url') = 0,
    'ALTER TABLE collections ADD COLUMN image_url VARCHAR(1000) NULL AFTER description',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'collections'
       AND COLUMN_NAME = 'is_active') = 0,
    'ALTER TABLE collections ADD COLUMN is_active TINYINT DEFAULT 1 AFTER image_url',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'collections'
       AND COLUMN_NAME = 'updated_at') = 0,
    'ALTER TABLE collections ADD COLUMN updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'collections'
       AND COLUMN_NAME = 'deleted_at') = 0,
    'ALTER TABLE collections ADD COLUMN deleted_at TIMESTAMP NULL AFTER updated_at',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Category and attribute admin APIs expect the newer dynamic attribute fields.
SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'category_attributes'
       AND COLUMN_NAME = 'type') = 0,
    'ALTER TABLE category_attributes ADD COLUMN type ENUM(''text'', ''number'', ''select'', ''boolean'') DEFAULT ''text'' AFTER name',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'category_attributes'
       AND COLUMN_NAME = 'type') > 0
    AND (SELECT COUNT(*)
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'category_attributes'
           AND COLUMN_NAME = 'input_type') > 0,
    'UPDATE category_attributes SET type = CASE WHEN input_type IN (''text'', ''number'', ''select'', ''boolean'') THEN input_type ELSE ''text'' END WHERE type IS NULL',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'category_attributes'
       AND COLUMN_NAME = 'is_required') = 0,
    'ALTER TABLE category_attributes ADD COLUMN is_required TINYINT DEFAULT 0 AFTER is_filterable',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'category_attributes'
       AND COLUMN_NAME = 'options') = 0,
    'ALTER TABLE category_attributes ADD COLUMN options JSON NULL AFTER is_required',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'attribute_values'
       AND COLUMN_NAME = 'created_at') = 0,
    'ALTER TABLE attribute_values ADD COLUMN created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP AFTER value',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Gift-card lockouts should not require plaintext card numbers.
SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'gift_card_lockouts'
       AND COLUMN_NAME = 'card_number_hash') = 0,
    'ALTER TABLE gift_card_lockouts ADD COLUMN card_number_hash VARCHAR(64) NULL AFTER ip_address',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'gift_card_lockouts'
       AND COLUMN_NAME = 'card_number') > 0,
    'UPDATE gift_card_lockouts SET card_number_hash = COALESCE(card_number_hash, SHA2(REPLACE(card_number, '' '', ''''), 256)), card_number = NULL WHERE card_number IS NOT NULL',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Support chat admin replies update first_response_at.
SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'support_chats'
       AND COLUMN_NAME = 'first_response_at') = 0,
    'ALTER TABLE support_chats ADD COLUMN first_response_at TIMESTAMP NULL AFTER assigned_admin_id',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Product review and refund flows use the current review/refund schema.
SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'product_reviews'
       AND COLUMN_NAME = 'author_name') = 0,
    'ALTER TABLE product_reviews ADD COLUMN author_name VARCHAR(255) NULL AFTER comment',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'product_reviews'
       AND COLUMN_NAME = 'order_id') = 0,
    'ALTER TABLE product_reviews ADD COLUMN order_id BIGINT UNSIGNED NULL AFTER created_at',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @duplicate_review_pairs = (
  SELECT COUNT(*)
  FROM (
    SELECT product_id, user_id, COUNT(*) AS duplicate_count
    FROM product_reviews
    WHERE user_id IS NOT NULL
    GROUP BY product_id, user_id
    HAVING duplicate_count > 1
  ) duplicate_reviews
);

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'product_reviews'
       AND INDEX_NAME = 'uk_review_user_product') = 0
    AND @duplicate_review_pairs = 0,
    'ALTER TABLE product_reviews ADD UNIQUE KEY uk_review_user_product (product_id, user_id)',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'refund_requests'
       AND COLUMN_NAME = 'admin_notes') = 0,
    'ALTER TABLE refund_requests ADD COLUMN admin_notes TEXT NULL AFTER admin_response',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'refund_requests'
       AND COLUMN_NAME = 'deleted_at') = 0,
    'ALTER TABLE refund_requests ADD COLUMN deleted_at TIMESTAMP NULL AFTER updated_at',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- System error logging writes the module column.
SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'system_logs'
       AND COLUMN_NAME = 'module') = 0,
    'ALTER TABLE system_logs ADD COLUMN module VARCHAR(100) NULL AFTER level',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Account consent API uses purpose/version; legacy DBs used consent_type only.
SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'user_consents'
       AND COLUMN_NAME = 'purpose') = 0,
    'ALTER TABLE user_consents ADD COLUMN purpose ENUM(''marketing'', ''analytics'', ''personalization'', ''third_party'') NULL AFTER user_id',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'user_consents'
       AND COLUMN_NAME = 'purpose') > 0
    AND (SELECT COUNT(*)
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'user_consents'
           AND COLUMN_NAME = 'consent_type') > 0,
    'UPDATE user_consents SET purpose = CASE WHEN consent_type IN (''marketing'', ''analytics'', ''personalization'', ''third_party'') THEN consent_type ELSE ''marketing'' END WHERE purpose IS NULL',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

UPDATE user_consents
SET purpose = 'marketing'
WHERE purpose IS NULL;

SET @s = (
  SELECT IF(
    (SELECT IS_NULLABLE
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'user_consents'
       AND COLUMN_NAME = 'purpose') = 'YES',
    'ALTER TABLE user_consents MODIFY COLUMN purpose ENUM(''marketing'', ''analytics'', ''personalization'', ''third_party'') NOT NULL',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'user_consents'
       AND COLUMN_NAME = 'version') = 0,
    'ALTER TABLE user_consents ADD COLUMN version INT DEFAULT 1 AFTER user_agent',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT IS_NULLABLE
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'user_consents'
       AND COLUMN_NAME = 'consent_type') = 'NO',
    'ALTER TABLE user_consents MODIFY COLUMN consent_type VARCHAR(50) NULL',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'user_consents'
       AND INDEX_NAME = 'idx_user_purpose') = 0,
    'CREATE INDEX idx_user_purpose ON user_consents (user_id, purpose)',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Cookie consent table used preferences historically; expose consents too for schema parity.
SET @s = (
  SELECT IF(
    (SELECT CHARACTER_MAXIMUM_LENGTH
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'cookie_consents'
       AND COLUMN_NAME = 'session_id') < 255,
    'ALTER TABLE cookie_consents MODIFY COLUMN session_id VARCHAR(255) NOT NULL',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'cookie_consents'
       AND COLUMN_NAME = 'consents') = 0,
    'ALTER TABLE cookie_consents ADD COLUMN consents JSON NULL AFTER session_id',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @s = (
  SELECT IF(
    (SELECT COUNT(*)
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'cookie_consents'
       AND COLUMN_NAME = 'preferences') > 0,
    'UPDATE cookie_consents SET consents = preferences WHERE consents IS NULL AND preferences IS NOT NULL',
    'SELECT 1'
  )
);
PREPARE stmt FROM @s;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
