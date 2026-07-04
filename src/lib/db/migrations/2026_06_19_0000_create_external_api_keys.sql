CREATE TABLE `external_api_keys` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`prefix` varchar(16) NOT NULL,
	`hashed_key` varchar(64) NOT NULL,
	`scopes` json NOT NULL,
	`status` enum('active','revoked') NOT NULL DEFAULT 'active',
	`expires_at` timestamp NULL DEFAULT NULL,
	`last_used_at` timestamp NULL DEFAULT NULL,
	`created_at` timestamp DEFAULT (now()),
	`updated_at` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `external_api_keys_id` PRIMARY KEY(`id`),
	CONSTRAINT `idx_hashed_key` UNIQUE(`hashed_key`)
);
