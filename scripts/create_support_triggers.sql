DROP TRIGGER IF EXISTS trg_support_messages_sender_check_ins;
DROP TRIGGER IF EXISTS trg_support_messages_sender_check_upd;

DELIMITER $$

CREATE TRIGGER trg_support_messages_sender_check_ins
BEFORE INSERT ON support_messages
FOR EACH ROW
BEGIN
    IF NEW.sender_id IS NOT NULL THEN
        IF NEW.sender_type = 'customer' AND NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.sender_id) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'FK Violation: customer sender_id not found in users table';
        ELSEIF NEW.sender_type = 'admin' AND NOT EXISTS (SELECT 1 FROM admin_users WHERE id = NEW.sender_id) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'FK Violation: admin sender_id not found in admin_users table';
        END IF;
    END IF;
END$$

CREATE TRIGGER trg_support_messages_sender_check_upd
BEFORE UPDATE ON support_messages
FOR EACH ROW
BEGIN
    IF NEW.sender_id IS NOT NULL THEN
        IF NEW.sender_type = 'customer' AND NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.sender_id) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'FK Violation: customer sender_id not found in users table';
        ELSEIF NEW.sender_type = 'admin' AND NOT EXISTS (SELECT 1 FROM admin_users WHERE id = NEW.sender_id) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'FK Violation: admin sender_id not found in admin_users table';
        END IF;
    END IF;
END$$

DELIMITER ;
