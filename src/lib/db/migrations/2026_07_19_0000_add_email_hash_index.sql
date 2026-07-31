-- Migration: Add index for emailHash on users table to speed up lookups
ALTER TABLE `users` ADD INDEX `idx_email_hash` (`email_hash`);
