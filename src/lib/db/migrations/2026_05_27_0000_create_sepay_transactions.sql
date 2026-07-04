CREATE TABLE IF NOT EXISTS `sepay_transactions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `sepay_id` bigint DEFAULT NULL,
  `gateway` varchar(100) DEFAULT NULL,
  `transaction_date` timestamp NULL DEFAULT NULL,
  `account_number` varchar(100) DEFAULT NULL,
  `transfer_type` enum('in','out') DEFAULT NULL,
  `transfer_amount` decimal(20,2) DEFAULT NULL,
  `accumulated` decimal(20,2) DEFAULT NULL,
  `content` text,
  `code` varchar(100) DEFAULT NULL,
  `reference_code` varchar(255) DEFAULT NULL,
  `description` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sepay_id` (`sepay_id`),
  KEY `idx_sepay_id` (`sepay_id`),
  KEY `idx_sepay_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
