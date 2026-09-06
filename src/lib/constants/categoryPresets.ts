export interface CategoryPresetConfig {
  type:
    | 'shoes'
    | 'football'
    | 'basketball'
    | 'running'
    | 'apparel'
    | 'hats'
    | 'accessories'
    | 'socks'
    | 'balls'
    | 'general';
  sizeLabel: string;
  sizeLabelEn: string;
  availableSizes: string[];
  attributes: Array<{
    name: string;
    nameEn: string;
    type: 'text' | 'select';
    options?: string[];
  }>;
}

export const CATEGORY_PRESETS: Record<string, CategoryPresetConfig> = {
  // 1. Giày Chạy Bộ & Thời Trang Thường Ngày (Running & Lifestyle)
  shoes: {
    type: 'shoes',
    sizeLabel: 'Size Giày (EU)',
    sizeLabelEn: 'Shoe Size (EU)',
    availableSizes: [
      '36',
      '36.5',
      '37.5',
      '38',
      '38.5',
      '39',
      '40',
      '40.5',
      '41',
      '42',
      '42.5',
      '43',
      '44',
      '44.5',
      '45',
      '46',
    ],
    attributes: [
      {
        name: 'Độ rộng bàn chân (Fit)',
        nameEn: 'Shoe Width / Fit',
        type: 'select',
        options: [
          'Standard Fit (Tiêu chuẩn)',
          'Wide Fit (Chân Bè - 2E)',
          'Extra Wide (4E)',
          'Narrow Fit (Chân Thon)',
        ],
      },
      {
        name: 'Độ cao cổ giày (Collar)',
        nameEn: 'Collar Height',
        type: 'select',
        options: ['Low-Top (Cổ thấp)', 'Mid-Top (Cổ lửng)', 'High-Top (Cổ cao)'],
      },
      {
        name: 'Công nghệ đệm (Cushion)',
        nameEn: 'Cushioning Tech',
        type: 'select',
        options: ['Nike Zoom Air', 'React Foam', 'ZoomX (Siêu nhẹ nảy)', 'Air Max', 'Phylon / EVA'],
      },
      {
        name: 'Kháng nước / Thời tiết',
        nameEn: 'Weather Tech',
        type: 'select',
        options: [
          'Bản thường (Thoáng khí)',
          'GORE-TEX (Chống thấm 100%)',
          'Shield (Trượt nước đi mưa)',
        ],
      },
      {
        name: 'Chất liệu thân trên (Upper)',
        nameEn: 'Upper Material',
        type: 'select',
        options: [
          'Da thật (Leather)',
          'Vải dệt Flyknit',
          'Vải lưới thoáng khí (Engineered Mesh)',
          'Da lộn (Suede)',
          'Vật liệu tái chế Next Nature',
        ],
      },
    ],
  },

  // 2. Giày Bóng Đá (Football / Soccer Cleats)
  football: {
    type: 'football',
    sizeLabel: 'Size Giày Đá Banh (EU)',
    sizeLabelEn: 'Football Boots Size (EU)',
    availableSizes: ['38.5', '39', '40', '40.5', '41', '42', '42.5', '43', '44', '44.5', '45'],
    attributes: [
      {
        name: 'Loại đinh / Mặt sân',
        nameEn: 'Stud / Surface Type',
        type: 'select',
        options: [
          'TF (Sân cỏ nhân tạo Việt Nam)',
          'FG (Sân cỏ tự nhiên)',
          'AG (Sân cỏ nhân tạo dày)',
          'IC (Sân Futsal / Trong nhà)',
          'MG (Đa mặt sân)',
        ],
      },
      {
        name: 'Kiểu cổ giày',
        nameEn: 'Collar Cut',
        type: 'select',
        options: ['Cổ cao Dynamic Fit (Cổ vớ)', 'Cổ thấp Low Cut truyền thống'],
      },
      {
        name: 'Dòng sản phẩm (Silo)',
        nameEn: 'Product Silo',
        type: 'select',
        options: [
          'Mercurial (Tốc độ / Siêu nhẹ)',
          'Phantom (Kiểm soát / Xoáy bóng)',
          'Tiempo (Da thật / Cảm giác bóng)',
        ],
      },
      {
        name: 'Phân khúc giày',
        nameEn: 'Tier Level',
        type: 'select',
        options: [
          'Elite (Bản cầu thủ thi đấu cao cấp)',
          'Pro (Bản bán chuyên)',
          'Academy (Bản phong trào)',
          'Club (Bản cơ bản)',
        ],
      },
    ],
  },

  // 3. Giày Bóng Rổ (Basketball Shoes)
  basketball: {
    type: 'basketball',
    sizeLabel: 'Size Giày Bóng Rổ (US/EU)',
    sizeLabelEn: 'Basketball Shoe Size',
    availableSizes: [
      '39',
      '40',
      '40.5',
      '41',
      '42',
      '42.5',
      '43',
      '44',
      '44.5',
      '45',
      '46',
      '47.5',
    ],
    attributes: [
      {
        name: 'Độ cao cổ giày (Cut)',
        nameEn: 'Shoe Cut',
        type: 'select',
        options: [
          'Low-Top (Linh hoạt xoay xở)',
          'Mid-Top (Cân bằng hỗ trợ)',
          'High-Top (Khóa chặt cổ chân)',
        ],
      },
      {
        name: 'Độ bền đế ngoài (Outsole)',
        nameEn: 'Outsole Durability',
        type: 'select',
        options: [
          'Đế XDR (Chống mòn sân bê tông ngoài trời)',
          'Đế Cao Su Non-Marking (Sân sàn gỗ)',
        ],
      },
      {
        name: 'Dòng Signature / Ngôi sao',
        nameEn: 'Signature Line',
        type: 'select',
        options: [
          'Jordan Retro / Zion / Tatum',
          'LeBron James',
          'Kevin Durant (KD)',
          'Giannis Immortality / Freak',
          'Ja Morant',
          'Kobe Protro',
          'Sabrina',
        ],
      },
    ],
  },

  // 4. Quần Áo Thể Thao & Thời Trang (Apparel / Tops / Bottoms)
  apparel: {
    type: 'apparel',
    sizeLabel: 'Size Quần Áo (Alpha)',
    sizeLabelEn: 'Apparel Size (Alpha)',
    availableSizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'],
    attributes: [
      {
        name: 'Phom dáng (Fit Type)',
        nameEn: 'Fit Type',
        type: 'select',
        options: [
          'Standard Fit (Vừa vặn tiêu chuẩn)',
          'Slim Fit (Ôm nhẹ tôn dáng)',
          'Loose / Oversized (Rộng rãi Streetwear)',
          'Compression / Pro (Bó cơ tập Gym)',
        ],
      },
      {
        name: 'Công nghệ vải (Fabric Tech)',
        nameEn: 'Fabric Tech',
        type: 'select',
        options: [
          'Nike Dri-FIT (Thấm hút mồ hôi)',
          'Tech Fleece (Giữ ấm siêu nhẹ)',
          'Therma-FIT (Giữ nhiệt mùa đông)',
          'Storm-FIT (Chống gió & mưa)',
          '100% Cotton Organic',
        ],
      },
      {
        name: 'Kiểu tay / Chiều dài ống',
        nameEn: 'Sleeve / Leg Length',
        type: 'select',
        options: [
          'Áo tay ngắn (Short Sleeve)',
          'Áo tay dài (Long Sleeve)',
          'Áo sát nách (Tank Top)',
          'Quần dài (Pants / Joggers)',
          'Quần Short 5" (Ngắn chạy bộ)',
          'Quần Short 7" (Vừa gối)',
          'Quần Short 9" (Qua gối bóng rổ)',
        ],
      },
      {
        name: 'Tính năng bổ sung',
        nameEn: 'Extra Features',
        type: 'select',
        options: [
          'Túi khóa kéo an toàn (Zipper Pockets)',
          'Chi tiết phản quang ban đêm (Reflective)',
          'Quần có lớp lót 2 trong 1 (Built-in Liner)',
          'Mũ trùm đầu có dây rút (Drawstring Hood)',
        ],
      },
    ],
  },

  // 5. Mũ Nón (Hats / Caps / Beanies)
  hats: {
    type: 'hats',
    sizeLabel: 'Kích cỡ Mũ Nón',
    sizeLabelEn: 'Hat Size',
    availableSizes: ['One Size (Freesize)', 'S/M (54-57cm)', 'M/L (57-60cm)', 'L/XL (60-63cm)'],
    attributes: [
      {
        name: 'Kiểu dáng nón (Style)',
        nameEn: 'Hat Style',
        type: 'select',
        options: [
          'Mũ Lưỡi Trai Uốn Cong (Classic Cap)',
          'Mũ Lưỡi Trai Phẳng (Flat Bill Snapback)',
          'Mũ Xô Vành Tròn (Bucket Hat)',
          'Mũ Len Giữ Ấm (Beanie)',
          'Mũ Nửa Đầu Chạy Bộ (Visor)',
        ],
      },
      {
        name: 'Kiểu quai điều chỉnh',
        nameEn: 'Closure System',
        type: 'select',
        options: [
          'Khóa bấm Snapback',
          'Quai dán Velcro thể thao',
          'Khóa kim loại Metal Clasp',
          'Bo thun co giãn Fitted',
        ],
      },
      {
        name: 'Chất liệu nón',
        nameEn: 'Material',
        type: 'select',
        options: [
          '100% Cotton Twill',
          'Vải dù Polyester Dri-FIT siêu nhẹ',
          'Vải len Acrylic giữ ấm',
          'Vải lưới thoáng khí sau gáy (Trucker)',
        ],
      },
    ],
  },

  // 6. Balo, Túi & Phụ Kiện (Bags, Backpacks & Gear)
  accessories: {
    type: 'accessories',
    sizeLabel: 'Kích cỡ / Dung tích Phụ kiện',
    sizeLabelEn: 'Accessory Size / Volume',
    availableSizes: [
      'One Size',
      'Nhỏ (<15L)',
      'Vừa (15L - 25L)',
      'Lớn (26L - 35L)',
      'Du lịch (>35L)',
    ],
    attributes: [
      {
        name: 'Ngăn chứa chuyên dụng',
        nameEn: 'Special Compartments',
        type: 'select',
        options: [
          'Có ngăn chống sốc Laptop 15.6"',
          'Có ngăn đựng giày thông hơi riêng biệt',
          'Có ngăn giữ nhiệt bình nước',
          'Túi đeo chéo / Bao tử (Crossbody/Waist Bag)',
        ],
      },
      {
        name: 'Khả năng chống nước',
        nameEn: 'Water Resistance',
        type: 'select',
        options: ['Chống thấm nước cao cấp', 'Trượt nước bề mặt (Water-resistant)', 'Vải thường'],
      },
    ],
  },

  // 7. Tất / Vớ Thể Thao (Socks)
  socks: {
    type: 'socks',
    sizeLabel: 'Size Tất / Vớ',
    sizeLabelEn: 'Sock Size',
    availableSizes: [
      'S (Size giày 34-38)',
      'M (Size giày 38-42)',
      'L (Size giày 42-46)',
      'XL (Size giày 46+)',
    ],
    attributes: [
      {
        name: 'Độ cao cổ tất (Length)',
        nameEn: 'Sock Height',
        type: 'select',
        options: [
          'Cổ tàng hình / Giấu tất (No-Show)',
          'Cổ ngắn trên mắt cá (Ankle / Low Cut)',
          'Cổ trung (Quarter)',
          'Cổ cao qua bắp chân (Crew / Knee High)',
        ],
      },
      {
        name: 'Độ dày đệm chân',
        nameEn: 'Cushioning',
        type: 'select',
        options: [
          'Đệm êm dày (Everyday Cushion)',
          'Đệm siêu dày trợ lực (Spark / Elite)',
          'Mỏng nhẹ thoáng khí (Lightweight)',
        ],
      },
    ],
  },

  // 8. Quả Bóng (Balls - Football, Basketball, Volleyball)
  balls: {
    type: 'balls',
    sizeLabel: 'Cỡ Bóng (Size)',
    sizeLabelEn: 'Ball Size',
    availableSizes: [
      'Size 3 (Trẻ em dưới 8 tuổi)',
      'Size 4 (Futsal / Thiếu niên)',
      'Size 5 (Tiêu chuẩn 11 người)',
      'Size 7 (Bóng rổ nam tiêu chuẩn)',
    ],
    attributes: [
      {
        name: 'Mặt sân thi đấu tối ưu',
        nameEn: 'Playing Surface',
        type: 'select',
        options: [
          'Sân cỏ tự nhiên',
          'Sân cỏ nhân tạo',
          'Sân trong nhà (Futsal / Indoor)',
          'Sân bê tông đường phố (Street / Outdoor)',
        ],
      },
      {
        name: 'Chứng chỉ chất lượng',
        nameEn: 'Certification',
        type: 'select',
        options: [
          'FIFA Quality Pro (Thi đấu chuyên nghiệp)',
          'FIFA Basic',
          'Luyện tập & Phong trào',
        ],
      },
    ],
  },
};

/**
 * Tự động phát hiện Preset thuộc tính dựa vào tên hoặc Slug của Danh mục
 */
export function detectCategoryPreset(categoryIdentifier: string = ''): CategoryPresetConfig {
  const clean = categoryIdentifier.toLowerCase();

  if (
    clean.includes('da banh') ||
    clean.includes('bong da') ||
    clean.includes('football') ||
    clean.includes('soccer') ||
    clean.includes('cleat')
  ) {
    return CATEGORY_PRESETS.football;
  }
  if (clean.includes('bong ro') || clean.includes('basketball') || clean.includes('jordan')) {
    return CATEGORY_PRESETS.basketball;
  }
  if (clean.includes('tat') || clean.includes('vo') || clean.includes('sock')) {
    return CATEGORY_PRESETS.socks;
  }
  if (clean.includes('bong') || clean.includes('ball')) {
    return CATEGORY_PRESETS.balls;
  }
  if (
    clean.includes('giay') ||
    clean.includes('shoe') ||
    clean.includes('sneaker') ||
    clean.includes('footwear') ||
    clean.includes('chay')
  ) {
    return CATEGORY_PRESETS.shoes;
  }
  if (
    clean.includes('ao') ||
    clean.includes('quan') ||
    clean.includes('shirt') ||
    clean.includes('pant') ||
    clean.includes('hoodie') ||
    clean.includes('jacket') ||
    clean.includes('apparel') ||
    clean.includes('clothing') ||
    clean.includes('short') ||
    clean.includes('tank')
  ) {
    return CATEGORY_PRESETS.apparel;
  }
  if (
    clean.includes('mu') ||
    clean.includes('non') ||
    clean.includes('hat') ||
    clean.includes('cap') ||
    clean.includes('beanie')
  ) {
    return CATEGORY_PRESETS.hats;
  }
  if (
    clean.includes('balo') ||
    clean.includes('tui') ||
    clean.includes('bag') ||
    clean.includes('accessory') ||
    clean.includes('binh')
  ) {
    return CATEGORY_PRESETS.accessories;
  }

  return CATEGORY_PRESETS.shoes;
}
