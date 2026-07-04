const fs = require('fs');

const files = [
  'D:/TOAN_STORE/src/app/api/admin/attributes/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/categories/reorder/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/flash-sales/[id]/items/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/gift-cards/[id]/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/inventory/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/inventory/transfers/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/inventory/transfers/[id]/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/marketing/bulk-discounts/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/newsletter/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/permissions/seed/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/products/[id]/attributes/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/profile/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/recommendations/sync/route.ts',
  'D:/TOAN_STORE/src/app/api/admin/settings/emails/route.ts',
];

files.forEach((f) => {
  if (fs.existsSync(f)) {
    let content = fs.readFileSync(f, 'utf8');
    // We will use a regex to match the exact injected string
    //   // Add audit log
    //   if (admin && admin.userId) { try { await logAdminAction(admin.userId, 'UPDATE', 'various', 0, null, null); } catch(e){} }
    const regex =
      /\/\/\s*Add audit log\s*\n\s*if\s*\(admin\s*&&\s*admin\.userId\)\s*\{\s*try\s*\{\s*await\s*logAdminAction\([^)]+\);\s*\}\s*catch\(e\)\{\}\s*\}/g;

    if (regex.test(content)) {
      content = content.replace(regex, '');
      fs.writeFileSync(f, content, 'utf8');
      console.log('Removed from:', f);
    }
  }
});
console.log('All files processed.');
