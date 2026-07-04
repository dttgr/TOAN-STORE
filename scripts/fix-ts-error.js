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
    // Replace ', request);' or ', req);' with ');'
    if (content.includes('null, null, request)')) {
      content = content.replace(/null, null, request\)/g, 'null, null)');
      fs.writeFileSync(f, content, 'utf8');
      console.log('Fixed:', f);
    }
  }
});
console.log('All files processed.');
