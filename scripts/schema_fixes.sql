-- SQL Fix Script for TOAN Store Schema Issues (v6 - Stability)
-- Created: 2026-04-15

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Aligning Collation
ALTER TABLE `media` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
ALTER TABLE `password_resets` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
ALTER TABLE `cookie_consents` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
ALTER TABLE `archive_admin_activity_logs` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
ALTER TABLE `system_logs` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
ALTER TABLE `admin_activity_logs` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- 2. Fixing coupon_usage
ALTER TABLE `coupon_usage` MODIFY `coupon_id` bigint unsigned NOT NULL;

-- 4. Aligning Order Data & Adding CHECK Constraint
UPDATE `orders` 
SET `total` = CAST((CAST(subtotal AS DECIMAL(15,2)) - CAST(discount AS DECIMAL(15,2)) + CAST(tax AS DECIMAL(15,2)) + CAST(shipping_fee AS DECIMAL(15,2)) - CAST(voucher_discount AS DECIMAL(15,2)) - CAST(giftcard_discount AS DECIMAL(15,2)) - CAST(membership_discount AS DECIMAL(15,2))) AS DECIMAL(15,2))
WHERE ABS(CAST(total AS DECIMAL(15,2)) - (CAST(subtotal AS DECIMAL(15,2)) - CAST(discount AS DECIMAL(15,2)) + CAST(tax AS DECIMAL(15,2)) + CAST(shipping_fee AS DECIMAL(15,2)) - CAST(voucher_discount AS DECIMAL(15,2)) - CAST(giftcard_discount AS DECIMAL(15,2)) - CAST(membership_discount AS DECIMAL(15,2)))) > 0.01;

ALTER TABLE `orders` 
ADD CONSTRAINT `chk_order_total_integrity` 
CHECK (ABS(CAST(total AS DECIMAL(15,2)) - (CAST(subtotal AS DECIMAL(15,2)) - CAST(discount AS DECIMAL(15,2)) + CAST(tax AS DECIMAL(15,2)) + CAST(shipping_fee AS DECIMAL(15,2)) - CAST(voucher_discount AS DECIMAL(15,2)) - CAST(giftcard_discount AS DECIMAL(15,2)) - CAST(membership_discount AS DECIMAL(15,2)))) < 0.01);

-- 5. Fixing customer_notes Foreign Key
-- Note: id in admin_users is bigint unsigned. Matching here.
ALTER TABLE `customer_notes` 
MODIFY `admin_id` bigint unsigned NULL,
ADD CONSTRAINT `fk_notes_admin` FOREIGN KEY (`admin_id`) REFERENCES `admin_users` (`id`) ON DELETE SET NULL;

-- 6. Cleaning up residual backup tables
DROP TABLE IF EXISTS `pages_backup_1774107811899`;

-- 7. Standardizing refunds.status
ALTER TABLE `refunds` MODIFY `status` ENUM('pending','processing','completed','failed') DEFAULT 'completed';

-- 8. Cleaning up Duplicate Indexes
ALTER TABLE `cookie_consents` DROP INDEX `idx_session`;
ALTER TABLE `sepay_transactions` DROP INDEX `idx_sepay_id`;
ALTER TABLE `archive_admin_activity_logs` DROP INDEX `idx_admin_user`;

-- 9. Cleaning up vouchers.discount_type
ALTER TABLE `vouchers` MODIFY `discount_type` ENUM('fixed') DEFAULT 'fixed';

SET FOREIGN_KEY_CHECKS = 1;
