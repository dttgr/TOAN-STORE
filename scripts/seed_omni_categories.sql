SET NAMES utf8mb4;

-- 1. Insert Top-Level Parent Categories if not exists
INSERT INTO categories (id, parent_id, name, slug, description, position, is_active) VALUES
(10, NULL, 'Giày Thể Thao', 'giay-the-thao', 'Tất cả các dòng giày Nike, Jordan, Running, Football, Basketball', 1, 1),
(20, NULL, 'Quần Áo', 'quan-ao', 'Bộ sưu tập quần áo thể thao Dri-FIT, Tech Fleece, Hoodie, Áo thun', 2, 1),
(30, NULL, 'Mũ & Nón', 'mu-non', 'Mũ lưỡi trai, Bucket, Beanie thời trang và thể thao', 3, 1),
(40, NULL, 'Balo & Phụ Kiện', 'phu-kien', 'Balo, túi đeo chéo, tất vớ thể thao, quả bóng và bình nước', 4, 1)
ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description), position=VALUES(position);

-- 2. Update existing categories to link to parent Giày Thể Thao (10) and Quần Áo (20)
UPDATE categories SET parent_id = 10, position = 1 WHERE id = 1; -- Running
UPDATE categories SET parent_id = 10, position = 2 WHERE id = 2; -- Basketball
UPDATE categories SET parent_id = 20, position = 1 WHERE id = 3; -- Training
UPDATE categories SET parent_id = 10, position = 3 WHERE id = 4; -- Lifestyle
UPDATE categories SET parent_id = 10, position = 4 WHERE id = 5; -- Jordan
UPDATE categories SET parent_id = 10, position = 5 WHERE id = 6; -- Football

-- 3. Insert Sub-Categories for Apparel, Headwear and Accessories
INSERT INTO categories (parent_id, name, slug, description, position, is_active) VALUES
(20, 'Áo Thun & Polo', 'ao-thun', 'Áo thun thể thao Dri-FIT, áo Polo cao cấp', 2, 1),
(20, 'Áo Hoodie & Sweater', 'ao-hoodie', 'Áo Hoodie Tech Fleece, áo nỉ ấm áp', 3, 1),
(20, 'Áo Khoác & Gió', 'ao-khoac', 'Áo khoác gió thể thao Storm-FIT chống nước', 4, 1),
(20, 'Quần Dài & Joggers', 'quan-dai', 'Quần dài thể thao, quần Jogger dáng ôm', 5, 1),
(20, 'Quần Short', 'quan-short', 'Quần short tập gym, chạy bộ và bóng rổ', 6, 1),
(30, 'Mũ Lưỡi Trai (Cap)', 'mu-luoi-trai', 'Mũ lưỡi trai cổ điển, Snapback thể thao', 1, 1),
(30, 'Mũ Xô (Bucket Hat)', 'mu-bucket', 'Mũ vành tròn dạo phố, chống nắng', 2, 1),
(30, 'Mũ Len (Beanie)', 'mu-len', 'Mũ len giữ ấm mùa đông', 3, 1),
(40, 'Balo & Túi Đeo Chéo', 'balo-tui', 'Balo đựng laptop, túi đeo chéo thể thao', 1, 1),
(40, 'Tất & Vớ Thể Thao', 'tat-vo', 'Tất cổ cao, cổ ngắn đệm dày Cushion', 2, 1),
(40, 'Quả Bóng & Dụng Cụ', 'qua-bong', 'Bóng đá, bóng rổ tiêu chuẩn thi đấu', 3, 1),
(40, 'Bình Nước Thể Thao', 'binh-nuoc', 'Bình nước thể thao giữ nhiệt cao cấp', 4, 1)
ON DUPLICATE KEY UPDATE name=VALUES(name);
