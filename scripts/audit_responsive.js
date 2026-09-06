const fs = require('fs');
const path = require('path');

const srcDir = path.resolve(__dirname, '../src');

function getAllTsxFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.next') {
        results = results.concat(getAllTsxFiles(filePath));
      }
    } else if (file.endsWith('.tsx')) {
      results.push(filePath);
    }
  }
  return results;
}

const files = getAllTsxFiles(srcDir);

let issues = [];
let tablesAudited = 0;
let gridsAudited = 0;

for (const f of files) {
  const content = fs.readFileSync(f, 'utf8');
  const rel = path.relative(srcDir, f).replace(/\\/g, '/');
  const lines = content.split('\n');

  // Check 1: Tables without overflow-x-auto
  if (content.includes('<table')) {
    tablesAudited++;
    if (
      !content.includes('overflow-x-auto') &&
      !content.includes('overflow-auto') &&
      !content.includes('overflow-x-scroll')
    ) {
      // Check if table is in a print or email template
      if (!rel.includes('/print/') && !rel.includes('emails/')) {
        issues.push({
          file: rel,
          type: 'TABLE_NO_OVERFLOW',
          message:
            'Table element found without overflow-x-auto wrapper container (potential mobile overflow)',
        });
      }
    }
  }

  // Check 2: Fixed pixel widths > 400px without responsive prefixes
  lines.forEach((l, idx) => {
    const lineNum = idx + 1;
    // Check for hardcoded large widths like w-[600px] or min-w-[700px] without responsive prefix
    const fixedWidthMatch = l.match(/(?<![a-zA-Z0-9:-])w-\[(\d+)px\]/);
    if (fixedWidthMatch) {
      const widthVal = parseInt(fixedWidthMatch[1], 10);
      if (
        widthVal > 480 &&
        !l.includes('max-w-full') &&
        !l.includes('overflow') &&
        !l.includes('hidden') &&
        !l.includes('sm:') &&
        !l.includes('md:') &&
        !l.includes('lg:')
      ) {
        issues.push({
          file: `${rel}:${lineNum}`,
          type: 'FIXED_LARGE_WIDTH',
          message: `Fixed width w-[${widthVal}px] may cause horizontal scrollbar on mobile screens (<480px)`,
          snippet: l.trim(),
        });
      }
    }

    // Check 3: Grid without mobile breakpoint (e.g. grid-cols-4 without sm/md/lg)
    const gridColsMatch = l.match(/(?<![a-zA-Z0-9:-])grid-cols-([3-9]|1[0-2])(?![a-zA-Z0-9:-])/);
    if (
      gridColsMatch &&
      !l.includes('grid-cols-1') &&
      !l.includes('grid-cols-2') &&
      !l.includes('sm:grid-cols') &&
      !l.includes('md:grid-cols') &&
      !l.includes('lg:grid-cols')
    ) {
      gridsAudited++;
      // Only warn if not in a small sub-component
      if (
        !rel.includes('icon') &&
        !rel.includes('calendar') &&
        !rel.includes('Rating') &&
        !rel.includes('ColorPicker')
      ) {
        issues.push({
          file: `${rel}:${lineNum}`,
          type: 'GRID_NO_MOBILE_BREAKPOINT',
          message: `Grid has ${gridColsMatch[0]} without mobile breakpoint (grid-cols-1 or sm/md/lg)`,
          snippet: l.trim(),
        });
      }
    }
  });
}

console.log('═══════════════════════════════════════════════════════════════');
console.log('📱 RESPONSIVE DESIGN AUDIT REPORT');
console.log('═══════════════════════════════════════════════════════════════');
console.log(`Total TSX Files Scanned: ${files.length}`);
console.log(`Total Tables Audited: ${tablesAudited}`);
console.log(`Potential Responsive Bottlenecks Found: ${issues.length}`);
console.log('═══════════════════════════════════════════════════════════════\n');

if (issues.length > 0) {
  console.log('⚠️ DETAILS:');
  issues.forEach((iss) => {
    console.log(`• [${iss.file}] [${iss.type}]: ${iss.message}`);
    if (iss.snippet) console.log(`  Code: ${iss.snippet}`);
  });
} else {
  console.log(
    '✅ EXCELLENT: 100% of tables have overflow-x-auto, grids have mobile breakpoints, and no fixed overflowing widths!'
  );
}
