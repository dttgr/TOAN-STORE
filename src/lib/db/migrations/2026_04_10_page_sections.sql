-- Migration: Tạo bảng page_sections để quản lý nội dung động cho các trang Landing
-- Cho phép Admin cấu hình Hero Slides, Featured Collections, Category Cards, Athletes...
-- trực tiếp từ Dashboard mà không cần sửa mã nguồn.

CREATE TABLE IF NOT EXISTS `page_sections` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `page_slug` VARCHAR(50) NOT NULL COMMENT 'Trang đích: home, men, women, kids',
  `section_type` VARCHAR(50) NOT NULL COMMENT 'Loại: hero_slide, featured_collection, category_card, athlete_card, banner_cta',
  `title` VARCHAR(255) NOT NULL,
  `subtitle` VARCHAR(500) DEFAULT NULL,
  `image_url` VARCHAR(1000) DEFAULT NULL,
  `mobile_image_url` VARCHAR(1000) DEFAULT NULL,
  `link_url` VARCHAR(1000) DEFAULT NULL,
  `link_text` VARCHAR(100) DEFAULT NULL,
  `badge_text` VARCHAR(50) DEFAULT NULL COMMENT 'VD: From 1.500.000 ₫, NEW',
  `icon` VARCHAR(100) DEFAULT NULL COMMENT 'Lucide icon name cho category card',
  `extra_data` JSON DEFAULT NULL COMMENT 'Dữ liệu mở rộng linh hoạt',
  `display_order` INT DEFAULT 0,
  `is_active` TINYINT DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_ps_page_slug` (`page_slug`),
  INDEX `idx_ps_page_type` (`page_slug`, `section_type`),
  INDEX `idx_ps_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed data: Men Page - Hero Slides
INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `subtitle`, `image_url`, `link_url`, `link_text`, `display_order`) VALUES
('men', 'hero_slide', 'Men''s Collection', 'Discover the latest in men''s athletic and lifestyle gear', 'https://images.unsplash.com/photo-1483721310020-03333e577078?w=1200&q=80', '/men/clothing', 'Shop Clothing', 1),
('men', 'hero_slide', 'Running Essentials', 'Built for performance on every run', 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=1200&q=80', '/men/shoes', 'Shop Shoes', 2),
('men', 'hero_slide', 'Nike Air Max', 'Iconic comfort redefined', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1200&q=80', '/categories?brand=nike', 'Explore', 3);

-- Seed data: Men Page - Featured Collections
INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `subtitle`, `image_url`, `link_url`, `badge_text`, `display_order`) VALUES
('men', 'featured_collection', 'Professional Essentials', 'Fly Off the Track', 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80', '/categories?gender=men&sport=running', 'From 1.500.000 ₫', 1),
('men', 'featured_collection', 'Training', 'Fly On the Track', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', '/categories?gender=men&sport=training', 'From 1.200.000 ₫', 2),
('men', 'featured_collection', 'Basketball', 'Dominate the Court', 'https://images.unsplash.com/photo-1504450758481-7338eba7524a?w=800&q=80', '/categories?gender=men&sport=basketball', 'From 2.500.000 ₫', 3),
('men', 'featured_collection', 'Lifestyle', 'Everyday Comfort', 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&q=80', '/categories?gender=men&category=lifestyle', 'From 1.800.000 ₫', 4);

-- Seed data: Men Page - Category Cards
INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `icon`, `link_url`, `badge_text`, `display_order`) VALUES
('men', 'category_card', 'Shoes', 'Footprints', '/categories?gender=men&category=shoes', '200+', 1),
('men', 'category_card', 'Clothing', 'Shirt', '/categories?gender=men&category=clothing', '150+', 2),
('men', 'category_card', 'Accessories', 'Backpack', '/categories?gender=men&category=accessories', '80+', 3),
('men', 'category_card', 'Training', 'Dumbbell', '/categories?sport=training', '90+', 4),
('men', 'category_card', 'Basketball', 'Trophy', '/categories?sport=basketball', '60+', 5),
('men', 'category_card', 'Running', 'Timer', '/categories?sport=running', '75+', 6);

-- Seed data: Men Page - Athlete Cards
INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `subtitle`, `image_url`, `link_url`, `display_order`) VALUES
('men', 'athlete_card', 'Ace Bailey', 'Comfort Zone', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', '/categories?category=lifestyle', 1),
('men', 'athlete_card', 'Cade Cunningham', 'Effortless Game', 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&q=80', '/categories?sport=basketball', 2),
('men', 'athlete_card', 'Dylan Harper', 'Winning Formula', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80', '/categories?sport=running', 3);

-- Seed data: Women Page
INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `subtitle`, `image_url`, `link_url`, `link_text`, `display_order`) VALUES
('women', 'hero_slide', 'Bộ Sưu Tập Nữ', 'Khám phá những thiết kế thể thao và thời trang mới nhất dành cho phụ nữ', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?w=1200&q=80', '/categories?gender=women&category=clothing', 'Mua Ngay', 1),
('women', 'hero_slide', 'Essentials Nữ', 'Phong cách cho mọi buổi tập luyện', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200&q=80', '/categories?category=essentials', 'Khám Phá', 2),
('women', 'hero_slide', 'Bộ Sưu Tập Yoga', 'Thoải mái trong từng động tác', 'https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=1200&q=80', '/categories?sport=yoga', 'Xem Thêm', 3);

INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `subtitle`, `image_url`, `link_url`, `badge_text`, `display_order`) VALUES
('women', 'featured_collection', 'Essentials Nữ', 'Phong cách cho mọi buổi tập luyện', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', '/categories?gender=women&category=lifestyle', NULL, 1),
('women', 'featured_collection', 'Bộ Sưu Tập Yoga', 'Thoải mái trong từng động tác', 'https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=800&q=80', '/categories?gender=women&sport=training', NULL, 2);

INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `subtitle`, `image_url`, `link_url`, `display_order`) VALUES
('women', 'athlete_card', 'Naomi Osaka', 'Phong Cách Đặc Trưng', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80', '/categories?sport=tennis', 1),
('women', 'athlete_card', 'Serena Williams', 'Bộ Sưu Tập', 'https://images.unsplash.com/photo-1506152983158-b4a74a01c721?w=800&q=80', '/categories?sport=tennis', 2),
('women', 'athlete_card', 'Alex Morgan', 'Phong Cách Thi Đấu', 'https://images.unsplash.com/photo-1504450758481-7338eba7524a?w=800&q=80', '/categories?sport=football', 3);

INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `image_url`, `link_url`, `badge_text`, `display_order`) VALUES
('women', 'category_card', 'Giày', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', '/categories?gender=women&category=shoes', NULL, 1),
('women', 'category_card', 'Quần Áo', 'https://images.unsplash.com/photo-1594381898411-846e7d193883?w=800&q=80', '/categories?gender=women&category=clothing', NULL, 2),
('women', 'category_card', 'Phụ Kiện', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80', '/categories?gender=women&category=accessories', NULL, 3);

-- Seed data: Kids Page
INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `subtitle`, `image_url`, `link_url`, `link_text`, `display_order`) VALUES
('kids', 'hero_slide', 'Kids Collection', 'Fun, comfortable, and ready for adventure', 'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=1200&q=80', '/categories?gender=kids&category=clothing', 'Shop Clothing', 1),
('kids', 'hero_slide', 'Back to School', 'Gear up for learning', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1200&q=80', '/categories?gender=kids&category=shoes', 'Shop Shoes', 2),
('kids', 'hero_slide', 'Active Kids', 'Ready for playground', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1200&q=80', '/categories?gender=kids&sport=running', 'Explore', 3);

INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `subtitle`, `image_url`, `link_url`, `badge_text`, `display_order`) VALUES
('kids', 'featured_collection', 'Back to School', 'Gear up for learning', 'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=800&q=80', '/categories?gender=kids&category=lifestyle', 'From 500.000 ₫', 1),
('kids', 'featured_collection', 'Sporty Kids', 'Ready for playground', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80', '/categories?gender=kids&category=clothing', 'From 350.000 ₫', 2),
('kids', 'featured_collection', 'Mini Jordan', 'Iconic style for little ones', 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&q=80', '/categories?brand=jordan&gender=kids', 'From 1.200.000 ₫', 3),
('kids', 'featured_collection', 'Outdoor Play', 'Protection and comfort', 'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?w=800&q=80', '/categories?gender=kids&sport=running', 'From 600.000 ₫', 4);

INSERT INTO `page_sections` (`page_slug`, `section_type`, `title`, `icon`, `link_url`, `badge_text`, `display_order`) VALUES
('kids', 'category_card', 'Giày', 'Footprints', '/categories?gender=kids&category=shoes', '100+', 1),
('kids', 'category_card', 'Quần áo', 'Shirt', '/categories?gender=kids&category=clothing', '80+', 2),
('kids', 'category_card', 'Phụ kiện', 'Backpack', '/categories?gender=kids&category=accessories', '40+', 3),
('kids', 'category_card', 'Trẻ nhỏ', 'Baby', '/categories?gender=kids&age=baby', '30+', 4),
('kids', 'category_card', 'Đi học', 'School', '/categories?gender=kids&category=lifestyle', '50+', 5),
('kids', 'category_card', 'Thể thao', 'Trophy', '/categories?gender=kids&sport=running', '40+', 6);
