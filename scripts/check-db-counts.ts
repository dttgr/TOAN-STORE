import { executeQuery } from '../src/lib/db/connection';

async function checkDatabase() {
  console.log('🔍 Bắt đầu kiểm tra toàn bộ các bảng trong CSDL toan_store...\n');

  const tables: any = await executeQuery('SHOW TABLES');
  const tableKey = Object.keys(tables[0])[0];

  const results: { table: string; rows: number }[] = [];

  for (const row of tables) {
    const tableName = row[tableKey];
    try {
      const [res]: any = await executeQuery(`SELECT COUNT(*) as count FROM \`${tableName}\``);
      results.push({ table: tableName, rows: Number(res.count) });
    } catch (e) {
      // ignore table read errors if any
    }
  }

  // Sort by row count descending
  results.sort((a, b) => b.rows - a.rows);

  console.log('📊 THỐNG KÊ SỐ LƯỢNG BẢN GHI THEO BẢNG:');
  console.log('----------------------------------------');
  for (const r of results) {
    const status = r.rows === 0 ? '🟢 Trống (Clean)' : `🟡 ${r.rows} bản ghi`;
    console.log(`${r.table.padEnd(35)} : ${status}`);
  }

  console.log('\n✅ Kiểm tra hoàn tất.');
  process.exit(0);
}

checkDatabase().catch((err) => {
  console.error('Lỗi khi kiểm tra CSDL:', err);
  process.exit(1);
});
