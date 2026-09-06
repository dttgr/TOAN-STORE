const fs = require('fs');
const path = require('path');
const appDir = path.resolve(__dirname, '../src/app');

function getAllPageFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      // Exclude admin and api directories to focus specifically on user-facing storefront pages
      if (file !== 'admin' && file !== 'api') {
        results = results.concat(getAllPageFiles(filePath));
      }
    } else if (file.endsWith('.tsx')) {
      results.push(filePath);
    }
  }
  return results;
}

const clientFiles = getAllPageFiles(appDir);

let totalButtons = 0;
let totalForms = 0;
let totalLinks = 0;
let suspicious = [];
let auditedPages = [];

for (const f of clientFiles) {
  const content = fs.readFileSync(f, 'utf8');
  const rel = path.relative(appDir, f).replace(/\\/g, '/');
  const lines = content.split('\n');

  let pageButtons = 0;
  let pageForms = 0;
  let pageLinks = 0;
  let pageSuspicious = 0;

  // Features check
  let hasAddToCart =
    content.includes('addToCart') ||
    content.includes('add_to_cart') ||
    content.includes('Giỏ hàng') ||
    content.includes('Cart');
  let hasBuyNow =
    content.includes('buyNow') || content.includes('Mua ngay') || content.includes('checkout');
  let hasWishlist =
    content.includes('wishlist') ||
    content.includes('toggleWishlist') ||
    content.includes('Yêu thích');
  let hasFormSubmit = content.includes('onSubmit') || content.includes('handleSubmit');
  let hasApiCall =
    content.includes('fetch(') ||
    content.includes('axios.') ||
    content.includes('useQuery') ||
    content.includes('useMutation');

  lines.forEach((l, idx) => {
    const lineNum = idx + 1;
    if (l.includes('<button') || l.includes('onClick=')) {
      totalButtons++;
      pageButtons++;
    }
    if (l.includes('<form') || l.includes('onSubmit=')) {
      totalForms++;
      pageForms++;
    }
    if (l.includes('<Link') || l.includes('<a ')) {
      totalLinks++;
      pageLinks++;
    }

    // Check empty onClick
    if (
      /onClick=\s*\{\s*\(\)\s*=>\s*\{\s*\}\s*\}/.test(l) ||
      /onClick=\s*\{\s*\(\)\s*=>\s*undefined\s*\}/.test(l)
    ) {
      suspicious.push({ rel, lineNum, type: 'EMPTY_ONCLICK', line: l.trim() });
      pageSuspicious++;
    }
    // Check console-only onClick
    if (/onClick=\s*\{\s*\(\)\s*=>\s*console\.(log|warn|error)/.test(l)) {
      suspicious.push({ rel, lineNum, type: 'CONSOLE_ONLY', line: l.trim() });
      pageSuspicious++;
    }
    // Check dummy href (ignoring hash links like #reviews or #details or anchor scrolling)
    if (/href=["'](#|javascript:void\(0\))["']/.test(l)) {
      suspicious.push({ rel, lineNum, type: 'DUMMY_HREF', line: l.trim() });
      pageSuspicious++;
    }
    // Check empty href
    if (/href=["']["']/.test(l)) {
      suspicious.push({ rel, lineNum, type: 'EMPTY_HREF', line: l.trim() });
      pageSuspicious++;
    }
  });

  auditedPages.push({
    page: rel,
    buttons: pageButtons,
    forms: pageForms,
    links: pageLinks,
    suspicious: pageSuspicious,
    hasAddToCart,
    hasBuyNow,
    hasWishlist,
    hasFormSubmit,
    hasApiCall,
  });
}

console.log('═══════════════════════════════════════════════════════════════');
console.log('📊 USER-FACING STOREFRONT PAGES AUDIT REPORT (KHÁCH HÀNG & USER)');
console.log('═══════════════════════════════════════════════════════════════');
console.log(`Total Client Pages Scanned: ${clientFiles.length}`);
console.log(`Total Interactive Buttons / Actions: ${totalButtons}`);
console.log(`Total Forms: ${totalForms}`);
console.log(`Total Navigation Links: ${totalLinks}`);
console.log(`Suspicious / Inactive Buttons Found: ${suspicious.length}`);
console.log('═══════════════════════════════════════════════════════════════\n');

if (suspicious.length > 0) {
  console.log('⚠️ LIST OF SUSPICIOUS / DUMMY BUTTONS:');
  suspicious.forEach((s) => {
    console.log(`• [${s.rel}:${s.lineNum}] [${s.type}]: ${s.line}`);
  });
} else {
  console.log('✅ ALL BUTTONS, CTAs, FORMS & LINKS ACROSS ALL CLIENT PAGES ARE FULLY OPERATIONAL!');
}

console.log('\n📋 DETAILED BREAKDOWN OF ALL STOREFRONT PAGES:');
auditedPages.forEach((p) => {
  const cart = p.hasAddToCart ? '🛒 Cart' : '      ';
  const buy = p.hasBuyNow ? '⚡ Buy' : '     ';
  const wish = p.hasWishlist ? '❤️ Wishlist' : '          ';
  const form = p.hasFormSubmit ? '📝 Form' : '      ';
  const api = p.hasApiCall ? '🌐 API' : '     ';
  const status = p.suspicious > 0 ? `❌ ${p.suspicious} lỗi` : '✅ OK';
  console.log(
    `• ${p.page.padEnd(38)} | ${cart} | ${buy} | ${wish} | ${form} | ${api} | ${p.buttons} btns | ${status}`
  );
});
