import { db } from '@/lib/db/drizzle';
import { sizeCharts } from '@/lib/db/schema';
import { eq, desc, sql } from 'drizzle-orm';

export const DEFAULT_DATABASE_SIZE_CHARTS = [
  {
    brand: 'Nike',
    category: 'shoes' as const,
    gender: 'unisex' as const,
    chartData: [
      { eu: '38.5', us: '6', uk: '5.5', cm: '24' },
      { eu: '39', us: '6.5', uk: '6', cm: '24.5' },
      { eu: '40', us: '7', uk: '6.5', cm: '25' },
      { eu: '40.5', us: '7.5', uk: '6.5', cm: '25.5' },
      { eu: '41', us: '8', uk: '7', cm: '26' },
      { eu: '42', us: '8.5', uk: '7.5', cm: '26.5' },
      { eu: '42.5', us: '9', uk: '8', cm: '27' },
      { eu: '43', us: '9.5', uk: '8.5', cm: '27.5' },
      { eu: '44', us: '10', uk: '9', cm: '28' },
      { eu: '45', us: '11', uk: '10', cm: '29' },
    ],
  },
  {
    brand: 'Nike',
    category: 'apparel' as const,
    gender: 'unisex' as const,
    chartData: [
      {
        size: 'XS',
        height: '155 - 165 cm',
        weight: '45 - 55 kg',
        chest: '80 - 88 cm',
        waist: '65 - 73 cm',
      },
      {
        size: 'S',
        height: '160 - 170 cm',
        weight: '55 - 65 kg',
        chest: '88 - 96 cm',
        waist: '73 - 81 cm',
      },
      {
        size: 'M',
        height: '168 - 178 cm',
        weight: '65 - 75 kg',
        chest: '96 - 104 cm',
        waist: '81 - 89 cm',
      },
      {
        size: 'L',
        height: '175 - 185 cm',
        weight: '75 - 85 kg',
        chest: '104 - 112 cm',
        waist: '89 - 97 cm',
      },
      {
        size: 'XL',
        height: '180 - 190 cm',
        weight: '85 - 95 kg',
        chest: '112 - 124 cm',
        waist: '97 - 109 cm',
      },
      {
        size: 'XXL',
        height: '185 - 195 cm',
        weight: '95 - 110 kg',
        chest: '124 - 136 cm',
        waist: '109 - 121 cm',
      },
    ],
  },
  {
    brand: 'Nike',
    category: 'hats' as const,
    gender: 'unisex' as const,
    chartData: [
      { size: 'S/M', headCircumference: '54 - 57 cm', fit: 'Vừa vặn đầu nhỏ đến trung bình' },
      { size: 'M/L', headCircumference: '57 - 60 cm', fit: 'Chuẩn kích cỡ người lớn' },
      { size: 'L/XL', headCircumference: '60 - 63 cm', fit: 'Đầu to / Tóc dày' },
      {
        size: 'One Size',
        headCircumference: '55 - 61 cm',
        fit: 'Có quai bấm / khóa dán điều chỉnh',
      },
    ],
  },
];

export async function ensureSizeChartsTableAndSeed() {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`size_charts\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`brand\` VARCHAR(100) NOT NULL,
        \`category\` VARCHAR(100) NOT NULL DEFAULT 'shoes',
        \`gender\` ENUM('men', 'women', 'unisex', 'kids') NOT NULL DEFAULT 'unisex',
        \`chart_data\` JSON NOT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const existing = await db.select({ count: sql<number>`count(*)` }).from(sizeCharts);
    const count = Number(existing[0]?.count || 0);

    if (count === 0) {
      for (const record of DEFAULT_DATABASE_SIZE_CHARTS) {
        await db.insert(sizeCharts).values({
          brand: record.brand,
          category: record.category,
          gender: record.gender,
          chartData: record.chartData,
        });
      }
    }
  } catch (err) {
    console.error('Lỗi khởi tạo & seed bảng size_charts:', err);
  }
}
