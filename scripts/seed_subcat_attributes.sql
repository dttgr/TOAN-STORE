SET NAMES utf8mb4;

-- Seed attributes for Apparel Sub-categories (41, 42, 43, 44, 45)
INSERT INTO category_attributes (category_id, name, type, is_filterable, is_required, options) VALUES
(41, 'Phom dáng áo', 'select', 1, 0, '["Standard Fit (Vừa vặn)", "Slim Fit (Ôm nhẹ)", "Loose / Oversized (Rộng rãi)", "Boxy Fit"]'),
(41, 'Chất liệu vải', 'select', 1, 0, '["100% Cotton Organic", "Dri-FIT Thể Thao", "Vải Cá Sấu Pique", "Polyester Siêu Nhẹ"]'),
(42, 'Loại áo nỉ', 'select', 1, 0, '["Áo Hoodie Có Mũ", "Áo Sweater Cổ Tròn", "Áo Khoác Nỉ Kéo Khóa (Zip-up)"]'),
(42, 'Công nghệ giữ ấm', 'select', 1, 0, '["Tech Fleece Cao Cấp", "Nỉ Bông Giữ Nhiệt", "Dri-FIT Therma"]'),
(43, 'Khả năng chống thời tiết', 'select', 1, 0, '["Chống gió & Trượt nước (Storm-FIT)", "Chống thấm nước GORE-TEX", "Áo Gió Siêu Nhẹ 1 Lớp"]'),
(44, 'Kiểu dáng ống quần', 'select', 1, 0, '["Ống Bo Chun (Jogger)", "Ống Suông (Straight)", "Ống Ôm (Tapered)"]'),
(45, 'Độ dài ống quần short', 'select', 1, 0, '["5 inch (Ngắn chạy bộ)", "7 inch (Vừa gối tập gym)", "9 inch (Qua gối bóng rổ)"]'),

-- Seed attributes for Headwear Sub-categories (46, 47, 48)
(46, 'Kiểu quai điều chỉnh', 'select', 1, 0, '["Khóa bấm Snapback", "Quai dán Velcro", "Khóa kim loại Metal Clasp", "Bo thun Fitted"]'),
(47, 'Kiểu vành nón', 'select', 1, 0, '["Vành mềm dạo phố", "Vành cứng có dây rút dã ngoại"]'),
(48, 'Kiểu dệt len', 'select', 1, 0, '["Len gân cổ điển (Ribbed)", "Len dày gập vành (Cuffed Beanie)", "Len mỏng thể thao"]'),

-- Seed attributes for Accessories (49, 50, 51, 52)
(49, 'Dung tích balo/túi', 'select', 1, 0, '["Nhỏ (<15L)", "Vừa (15L - 25L)", "Lớn (26L - 35L)", "Du lịch (>35L)"]'),
(49, 'Ngăn chuyên dụng', 'select', 1, 0, '["Có ngăn chống sốc Laptop 15.6 inch", "Có ngăn đựng giày riêng thông hơi", "Túi bao tử đeo chéo"]'),
(50, 'Độ cao cổ tất', 'select', 1, 0, '["Cổ tàng hình (No-Show)", "Cổ ngắn trên mắt cá (Ankle)", "Cổ cao qua bắp chân (Crew)"]'),
(50, 'Độ dày đệm chân', 'select', 1, 0, '["Đệm êm dày Everyday Cushion", "Đệm dày trợ lực Spark/Elite", "Mỏng nhẹ thoáng khí"]'),
(51, 'Kích cỡ bóng', 'select', 1, 0, '["Size 3 (Trẻ em)", "Size 4 (Futsal)", "Size 5 (Tiêu chuẩn 11 người)", "Size 7 (Bóng rổ tiêu chuẩn)"]'),
(52, 'Dung tích bình nước', 'select', 1, 0, '["500ml", "750ml", "1000ml (32oz)", "1500ml"]');
