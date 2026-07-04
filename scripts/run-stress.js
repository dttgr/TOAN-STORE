const { execSync } = require('child_process');

function runTest(title, command) {
  console.log(`\n======================================================`);
  console.log(`🚀 STARTING: ${title}`);
  console.log(`COMMAND: ${command}`);
  console.log(`======================================================\n`);

  try {
    const output = execSync(command, { encoding: 'utf-8', stdio: 'inherit' });
    console.log(`\n✅ DONE: ${title}\n`);
  } catch (error) {
    console.error(`❌ ERROR: ${title} failed.`, error.message);
  }
}

function start() {
  console.log('🔥 STARTING STRESS TEST SUITE...');

  // 1. Trang chủ SSR/SSG (200 kết nối đồng thời trong 15 giây)
  runTest(
    'Bài 1: Trang chủ (Next.js Rendering)',
    'npx autocannon -c 200 -d 15 http://localhost:3000'
  );

  // 2. API Sản phẩm Database (100 kết nối đồng thời trong 15 giây)
  runTest(
    'Bài 2: API Lấy Sản Phẩm (Drizzle + MySQL Pool)',
    'npx autocannon -c 100 -d 15 "http://localhost:3000/api/products?limit=20"'
  );

  // 3. API Auth Rate Limiting (Redis) (150 kết nối đồng thời trong 10 giây)
  // Rate limit chặn khá nhanh nên 150 connection là đủ sập mảng Brute-force
  runTest(
    'Bài 3: Tấn công Brute-force Login (Redis Rate Limit)',
    'npx autocannon -c 150 -d 10 http://localhost:3000/api/auth/login'
  );

  console.log('\n🎉 ĐÃ HOÀN TẤT TOÀN BỘ STRESS TEST!');
}

start();
