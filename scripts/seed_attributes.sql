SET NAMES utf8mb4;
DELETE FROM category_attributes;

INSERT INTO category_attributes (category_id, name, type, is_filterable, is_required, options) VALUES
(1, 'Độ rộng bàn chân (Fit)', 'select', 1, 0, '["Standard Fit (Tiêu chuẩn)", "Wide Fit (Chân Bè - 2E)", "Extra Wide (4E)", "Narrow Fit (Chân Thon)"]'),
(1, 'Độ cao cổ giày (Collar)', 'select', 1, 0, '["Low-Top (Cổ thấp)", "Mid-Top (Cổ lửng)", "High-Top (Cổ cao)"]'),
(1, 'Công nghệ đệm (Cushion)', 'select', 1, 0, '["Nike Zoom Air", "React Foam", "ZoomX (Siêu nhẹ nảy)", "Air Max", "Phylon / EVA"]'),
(1, 'Kháng nước / Thời tiết', 'select', 1, 0, '["Bản thường (Thoáng khí)", "GORE-TEX (Chống thấm 100%)", "Shield (Trượt nước đi mưa)"]'),
(2, 'Độ cao cổ giày (Cut)', 'select', 1, 0, '["Low-Top (Linh hoạt xoay xở)", "Mid-Top (Cân bằng hỗ trợ)", "High-Top (Khóa chặt cổ chân)"]'),
(2, 'Độ bền đế ngoài (Outsole)', 'select', 1, 0, '["Đế XDR (Chống mòn sân bê tông ngoài trời)", "Đế Cao Su Non-Marking (Sân sàn gỗ)"]'),
(2, 'Dòng Signature / Ngôi sao', 'select', 1, 0, '["Jordan Retro / Zion / Tatum", "LeBron James", "Kevin Durant (KD)", "Giannis Freak", "Ja Morant", "Kobe Protro"]'),
(3, 'Phom dáng (Fit Type)', 'select', 1, 0, '["Standard Fit (Vừa vặn)", "Slim Fit (Ôm nhẹ)", "Loose / Oversized (Rộng rãi)", "Compression / Pro (Bó cơ tập Gym)"]'),
(3, 'Công nghệ vải (Fabric Tech)', 'select', 1, 0, '["Nike Dri-FIT (Thấm hút mồ hôi)", "Tech Fleece (Giữ ấm siêu nhẹ)", "Therma-FIT (Giữ nhiệt)", "Storm-FIT (Chống gió & mưa)"]'),
(4, 'Phom dáng thời trang', 'select', 1, 0, '["Standard Fit", "Oversized Streetwear", "Boxy Fit", "Relaxed Fit"]'),
(5, 'Phiên bản Retro / OG', 'select', 1, 0, '["Air Jordan 1 High OG", "Air Jordan 1 Mid", "Air Jordan 1 Low", "Air Jordan 4 Retro", "Jordan 11 Retro"]'),
(6, 'Loại đinh / Mặt sân', 'select', 1, 0, '["TF (Sân cỏ nhân tạo Việt Nam)", "FG (Sân cỏ tự nhiên)", "AG (Sân cỏ nhân tạo dày)", "IC (Sân Futsal / Trong nhà)"]'),
(6, 'Kiểu cổ giày', 'select', 1, 0, '["Cổ cao Dynamic Fit (Cổ vớ)", "Cổ thấp Low Cut truyền thống"]'),
(6, 'Dòng sản phẩm (Silo)', 'select', 1, 0, '["Mercurial (Tốc độ / Siêu nhẹ)", "Phantom (Kiểm soát / Xoáy bóng)", "Tiempo (Da thật / Cảm giác bóng)"]');
