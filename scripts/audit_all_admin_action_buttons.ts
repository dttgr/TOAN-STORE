import fs from 'fs';
import path from 'path';

interface PageAuditResult {
  filePath: string;
  relativePath: string;
  buttonsCount: number;
  linksCount: number;
  hasAuditLog: boolean;
  hasDeleteHandler: boolean;
  hasEditHandler: boolean;
  hasToggleHandler: boolean;
  suspiciousButtons: Array<{
    line: number;
    type: 'empty_onclick' | 'dummy_href' | 'todo_comment' | 'missing_handler' | 'console_only';
    snippet: string;
  }>;
  apiEndpointsCalled: string[];
}

const adminDir = path.resolve('d:/TOAN_STORE/src/app/admin');

function getAllPageFiles(dir: string): string[] {
  let results: string[] = [];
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

function auditPage(filePath: string): PageAuditResult {
  const content = fs.readFileSync(filePath, 'utf-8');
  const relativePath = path.relative(adminDir, filePath).replace(/\\/g, '/');
  const lines = content.split('\n');

  const result: PageAuditResult = {
    filePath,
    relativePath,
    buttonsCount: 0,
    linksCount: 0,
    hasAuditLog: false,
    hasDeleteHandler: false,
    hasEditHandler: false,
    hasToggleHandler: false,
    suspiciousButtons: [],
    apiEndpointsCalled: [],
  };

  // Check features
  result.hasAuditLog =
    content.includes('AuditLogModal') ||
    content.includes('openLogs') ||
    content.includes('audit-logs');
  result.hasDeleteHandler = /delete[A-Z]\w*|handleDelete|handleRemove|onDelete/i.test(content);
  result.hasEditHandler =
    /edit[A-Z]\w*|handleEdit|onEdit|openEdit|setIsEditing/i.test(content) ||
    content.includes('/edit');
  result.hasToggleHandler =
    /toggle[A-Z]\w*|handleToggle|handleStatusChange|onToggle|updateStatus/i.test(content);

  // Find API endpoints called
  const apiMatches = content.matchAll(/fetch\(\s*[`'"](\/api\/[^`'"]+)[`'"]/g);
  for (const match of apiMatches) {
    if (!result.apiEndpointsCalled.includes(match[1])) {
      result.apiEndpointsCalled.push(match[1]);
    }
  }

  // Check lines for suspicious buttons / links
  lines.forEach((line, index) => {
    const lineNum = index + 1;

    // Count buttons and links
    if (line.includes('<button') || line.includes('</button>')) {
      result.buttonsCount++;
    }
    if (line.includes('<Link') || line.includes('</Link>')) {
      result.linksCount++;
    }

    // Check empty onClick
    if (
      /onClick=\s*\{\s*\(\)\s*=>\s*\{\s*\}\s*\}/.test(line) ||
      /onClick=\s*\{\s*\(\)\s*=>\s*undefined\s*\}/.test(line)
    ) {
      result.suspiciousButtons.push({
        line: lineNum,
        type: 'empty_onclick',
        snippet: line.trim(),
      });
    }

    // Check console only onClick
    if (/onClick=\s*\{\s*\(\)\s*=>\s*console\.(log|warn|error)/.test(line)) {
      result.suspiciousButtons.push({
        line: lineNum,
        type: 'console_only',
        snippet: line.trim(),
      });
    }

    // Check dummy href
    if (
      /href=["'](#|\/|\s*|javascript:void\(0\))["']/.test(line) &&
      !line.includes('href="/"') &&
      !line.includes('href={`#')
    ) {
      // Check if it's not a breadcrumb to home or hash anchor
      if (line.includes('href="#"') || line.includes('href=""') || line.includes('javascript:')) {
        result.suspiciousButtons.push({
          line: lineNum,
          type: 'dummy_href',
          snippet: line.trim(),
        });
      }
    }

    // Check TODO or FIXME near button
    if (
      (line.includes('TODO') || line.includes('FIXME')) &&
      (line.includes('button') || line.includes('click') || line.includes('action'))
    ) {
      result.suspiciousButtons.push({
        line: lineNum,
        type: 'todo_comment',
        snippet: line.trim(),
      });
    }
  });

  return result;
}

async function run() {
  console.log('🔍 Scanning all admin page files in d:/TOAN_STORE/src/app/admin...');
  const files = getAllPageFiles(adminDir);
  console.log(`Found ${files.length} page files to audit.\n`);

  const results = files.map(auditPage);

  let totalSuspicious = 0;
  const issuesList: Array<{ page: string; issues: any[] }> = [];

  for (const res of results) {
    if (res.suspiciousButtons.length > 0) {
      totalSuspicious += res.suspiciousButtons.length;
      issuesList.push({
        page: res.relativePath,
        issues: res.suspiciousButtons,
      });
    }
  }

  console.log('═══════════════════════════════════════════════════════════');
  console.log(`📊 AUDIT SUMMARY FOR ${results.length} ADMIN PAGES`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`Total Pages Scanned: ${results.length}`);
  console.log(`Pages with Potential Issues: ${issuesList.length}`);
  console.log(`Total Suspicious Buttons/Links Found: ${totalSuspicious}\n`);

  if (issuesList.length > 0) {
    console.log('⚠️ DETAILS OF SUSPICIOUS BUTTONS / LINKS:');
    for (const item of issuesList) {
      console.log(`\n📄 Page: ${item.page}`);
      for (const issue of item.issues) {
        console.log(`   - Line ${issue.line} [${issue.type}]: ${issue.snippet}`);
      }
    }
  } else {
    console.log(
      '✅ PERFECT: No empty onClick, dummy href, or disabled dummy buttons found in any admin page!'
    );
  }

  // Print summary breakdown of main table pages
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('📋 CORE ADMIN PAGES ACTION AUDIT BREAKDOWN:');
  console.log('═══════════════════════════════════════════════════════════');

  const mainPages = results.filter(
    (r) => r.relativePath.endsWith('page.tsx') && !r.relativePath.includes('/[id]/print')
  );

  for (const p of mainPages) {
    const statusIcons = [
      p.hasEditHandler ? '✏️ Sửa' : '➖',
      p.hasDeleteHandler ? '🗑️ Xóa' : '➖',
      p.hasToggleHandler ? '🔘 Toggle' : '➖',
      p.hasAuditLog ? '🕒 AuditLog' : '➖',
    ].join(' | ');

    console.log(
      `• ${p.relativePath.padEnd(35)} -> ${statusIcons} (${p.apiEndpointsCalled.length} APIs)`
    );
  }
}

run().catch(console.error);
