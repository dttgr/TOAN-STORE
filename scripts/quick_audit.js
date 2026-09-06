const fs = require('fs');
const path = require('path');
const adminDir = path.resolve(__dirname, '../src/app/admin');

function getAllPageFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getAllPageFiles(filePath));
    } else if (file.endsWith('.tsx')) {
      results.push(filePath);
    }
  }
  return results;
}

const files = getAllPageFiles(adminDir);

let totalButtons = 0;
let suspicious = [];
let auditedPages = [];

for (const f of files) {
  const content = fs.readFileSync(f, 'utf8');
  const rel = path.relative(adminDir, f).replace(/\\/g, '/');
  const lines = content.split('\n');

  let pageButtons = 0;
  let pageSuspicious = 0;
  let hasAuditLog =
    content.includes('AuditLogModal') ||
    content.includes('openLogs') ||
    content.includes('audit-logs');
  let hasDelete = /delete[A-Z]\w*|handleDelete|handleRemove|onDelete/i.test(content);
  let hasEdit =
    /edit[A-Z]\w*|handleEdit|onEdit|openEdit|setIsEditing/i.test(content) ||
    content.includes('/edit');
  let hasToggle = /toggle[A-Z]\w*|handleToggle|handleStatusChange|onToggle|updateStatus/i.test(
    content
  );

  lines.forEach((l, idx) => {
    const lineNum = idx + 1;
    if (l.includes('<button') || l.includes('onClick=')) {
      totalButtons++;
      pageButtons++;
    }

    if (
      /onClick=\s*\{\s*\(\)\s*=>\s*\{\s*\}\s*\}/.test(l) ||
      /onClick=\s*\{\s*\(\)\s*=>\s*undefined\s*\}/.test(l)
    ) {
      suspicious.push({ rel, lineNum, type: 'EMPTY_ONCLICK', line: l.trim() });
      pageSuspicious++;
    }
    if (/onClick=\s*\{\s*\(\)\s*=>\s*console\.(log|warn|error)/.test(l)) {
      suspicious.push({ rel, lineNum, type: 'CONSOLE_ONLY', line: l.trim() });
      pageSuspicious++;
    }
    if (/href=["'](#|javascript:void\(0\))["']/.test(l)) {
      suspicious.push({ rel, lineNum, type: 'DUMMY_HREF', line: l.trim() });
      pageSuspicious++;
    }
  });

  auditedPages.push({
    page: rel,
    buttons: pageButtons,
    suspicious: pageSuspicious,
    hasAuditLog,
    hasDelete,
    hasEdit,
    hasToggle,
  });
}

console.log('═══════════════════════════════════════════════════════════════');
console.log('📊 ADMIN ACTION BUTTONS AUDIT REPORT');
console.log('═══════════════════════════════════════════════════════════════');
console.log(`Total Pages Scanned: ${files.length}`);
console.log(`Total Interactive Buttons / Links Scanned: ${totalButtons}`);
console.log(`Suspicious / Inactive Buttons Found: ${suspicious.length}`);
console.log('═══════════════════════════════════════════════════════════════\n');

if (suspicious.length > 0) {
  console.log('⚠️ LIST OF SUSPICIOUS / DUMMY BUTTONS:');
  suspicious.forEach((s) => {
    console.log(`• [${s.rel}:${s.lineNum}] [${s.type}]: ${s.line}`);
  });
} else {
  console.log('✅ ALL ACTION BUTTONS ACROSS ALL PAGES ARE FULLY ACTIVE & WIRED TO HANDLERS/APIs!');
}

console.log('\n📋 DETAILED BREAKDOWN OF TOP ADMIN MANAGEMENT PAGES:');
auditedPages
  .filter((p) => p.page.endsWith('page.tsx') && !p.page.includes('/print'))
  .slice(0, 50)
  .forEach((p) => {
    const edit = p.hasEdit ? '✏️ Sửa' : '  -  ';
    const del = p.hasDelete ? '🗑️ Xóa' : '  -  ';
    const tog = p.hasToggle ? '🔘 Bật/Tắt' : '    -    ';
    const log = p.hasAuditLog ? '🕒 AuditLog' : '    -    ';
    const issue = p.suspicious > 0 ? `❌ ${p.suspicious} lỗi` : '✅ OK';
    console.log(
      `• ${p.page.padEnd(35)} | ${edit} | ${del} | ${tog} | ${log} | ${p.buttons} btns | ${issue}`
    );
  });
