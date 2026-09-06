-- ─────────────────────────────────────────────────────────────────────────────
-- BỘ TRIGGER DOANH NGHIỆP BẢO VỆ TOÀN VẸN & TỰ ĐỘNG HÓA CSDL TOAN STORE
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. TRIGGER: Đảm bảo product_variants.color_id PHẢI thuộc về đúng product_id đó
DROP TRIGGER IF EXISTS trg_product_variants_color_check_ins;
DROP TRIGGER IF EXISTS trg_product_variants_color_check_upd;

DELIMITER $$

CREATE TRIGGER trg_product_variants_color_check_ins
BEFORE INSERT ON product_variants
FOR EACH ROW
BEGIN
    IF NEW.color_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM product_colors WHERE id = NEW.color_id AND product_id = NEW.product_id) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Integrity Violation: color_id does not belong to this product_id';
        END IF;
    END IF;
END$$

CREATE TRIGGER trg_product_variants_color_check_upd
BEFORE UPDATE ON product_variants
FOR EACH ROW
BEGIN
    IF NEW.color_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM product_colors WHERE id = NEW.color_id AND product_id = NEW.product_id) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Integrity Violation: color_id does not belong to this product_id';
        END IF;
    END IF;
END$$

-- 2. TRIGGER: Chống số lượng tồn kho âm trong bảng inventory (Negative Stock Guard)
DROP TRIGGER IF EXISTS trg_inventory_no_negative_stock_ins;
DROP TRIGGER IF EXISTS trg_inventory_no_negative_stock_upd;

CREATE TRIGGER trg_inventory_no_negative_stock_ins
BEFORE INSERT ON inventory
FOR EACH ROW
BEGIN
    IF NEW.quantity < 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Inventory Violation: Quantity cannot be negative';
    END IF;
    IF NEW.reserved < 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Inventory Violation: Reserved quantity cannot be negative';
    END IF;
END$$

CREATE TRIGGER trg_inventory_no_negative_stock_upd
BEFORE UPDATE ON inventory
FOR EACH ROW
BEGIN
    IF NEW.quantity < 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Inventory Violation: Quantity cannot be negative';
    END IF;
    IF NEW.reserved < 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Inventory Violation: Reserved quantity cannot be negative';
    END IF;
END$$

-- 3. TRIGGER: Tự động cập nhật average_rating & review_count trong products khi duyệt review
DROP TRIGGER IF EXISTS trg_product_reviews_stats_ins;
DROP TRIGGER IF EXISTS trg_product_reviews_stats_upd;
DROP TRIGGER IF EXISTS trg_product_reviews_stats_del;

CREATE TRIGGER trg_product_reviews_stats_ins
AFTER INSERT ON product_reviews
FOR EACH ROW
BEGIN
    IF NEW.status = 'approved' THEN
        UPDATE products 
        SET 
            review_count = (SELECT COUNT(*) FROM product_reviews WHERE product_id = NEW.product_id AND status = 'approved'),
            average_rating = (SELECT COALESCE(AVG(rating), 0) FROM product_reviews WHERE product_id = NEW.product_id AND status = 'approved')
        WHERE id = NEW.product_id;
    END IF;
END$$

CREATE TRIGGER trg_product_reviews_stats_upd
AFTER UPDATE ON product_reviews
FOR EACH ROW
BEGIN
    UPDATE products 
    SET 
        review_count = (SELECT COUNT(*) FROM product_reviews WHERE product_id = NEW.product_id AND status = 'approved'),
        average_rating = (SELECT COALESCE(AVG(rating), 0) FROM product_reviews WHERE product_id = NEW.product_id AND status = 'approved')
    WHERE id = NEW.product_id;
END$$

CREATE TRIGGER trg_product_reviews_stats_del
AFTER DELETE ON product_reviews
FOR EACH ROW
BEGIN
    UPDATE products 
    SET 
        review_count = (SELECT COUNT(*) FROM product_reviews WHERE product_id = OLD.product_id AND status = 'approved'),
        average_rating = (SELECT COALESCE(AVG(rating), 0) FROM product_reviews WHERE product_id = OLD.product_id AND status = 'approved')
    WHERE id = OLD.product_id;
END$$

-- 4. TRIGGER: Tự động cập nhật last_message_at trong support_chats khi có tin nhắn mới
DROP TRIGGER IF EXISTS trg_support_chats_update_last_msg;

CREATE TRIGGER trg_support_chats_update_last_msg
AFTER INSERT ON support_messages
FOR EACH ROW
BEGIN
    UPDATE support_chats 
    SET last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.chat_id;
END$$

DELIMITER ;
