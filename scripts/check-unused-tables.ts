import { executeQuery } from '../src/lib/db/connection';
import fs from 'fs';
import path from 'path';

function getAllFiles(dirPath: string, arrayOfFiles: string[] = []) {
  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
    } else if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx')) {
      if (!fullPath.endsWith('schema.ts')) {
        arrayOfFiles.push(fullPath);
      }
    }
  });

  return arrayOfFiles;
}

async function checkAllTablesInDatabase() {
  console.log('🔍 Đang lấy danh sách TOÀN BỘ các bảng trong CSDL toan_store...\n');

  const tables: any = await executeQuery('SHOW TABLES');
  const tableKey = Object.keys(tables[0])[0];
  const allTableNames: string[] = tables.map((row: any) => row[tableKey]);

  console.log(`📌 TỔNG SỐ BẢNG TRONG CSDL TOAN_STORE: ${allTableNames.length} BẢNG\n`);

  const srcFiles = getAllFiles(path.resolve(process.cwd(), 'src'));
  const fileContents = srcFiles.map((file) => fs.readFileSync(file, 'utf-8'));

  const report: { table: string; usageCount: number; rowCount: number }[] = [];

  for (const table of allTableNames) {
    const camelCase = table.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());

    let usageCount = 0;
    for (const content of fileContents) {
      if (content.includes(table) || content.includes(camelCase)) {
        usageCount++;
      }
    }

    const [{ count }]: any = await executeQuery(`SELECT COUNT(*) as count FROM \`${table}\``);

    report.push({ table, usageCount, rowCount: Number(count) });
  }

  report.sort((a, b) => a.usageCount - b.usageCount);

  console.log('📊 THỐNG KÊ CHI TIẾT TOÀN BỘ BẢNG VÀ MỨC ĐỘ SỬ DỤNG TRONG CODE:');
  console.log('------------------------------------------------------------------');
  for (const item of report) {
    const usageStr =
      item.usageCount === 0 ? '❌ 0 file (Unused / Orphan)' : `✅ ${item.usageCount} file TS/TSX`;
    const rowStr = item.rowCount === 0 ? 'Trống (0 rows)' : `${item.rowCount} rows`;
    console.log(`${item.table.padEnd(34)} | Data: ${rowStr.padEnd(15)} | Usage: ${usageStr}`);
  }

  process.exit(0);
}

checkAllTablesInDatabase().catch(console.error);
