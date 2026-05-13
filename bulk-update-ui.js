const fs = require('fs');
const path = require('path');

const walkSync = (dir, filelist = []) => {
  fs.readdirSync(dir).forEach((file) => {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      filelist = walkSync(filePath, filelist);
    } else {
      if (filePath.endsWith('.tsx')) {
        filelist.push(filePath);
      }
    }
  });
  return filelist;
};

const files = walkSync(path.join(__dirname, 'src/app/admin'));

const replacements = [
  {
    from: /bg-white rounded-lg shadow p-4/g,
    to: 'bg-white rounded-3xl shadow-sm border border-zinc-100 p-6',
  },
  {
    from: /bg-white rounded-lg shadow overflow-x-auto/g,
    to: 'bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-x-auto',
  },
  {
    from: /bg-white rounded-lg shadow overflow-hidden/g,
    to: 'bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden',
  },
  { from: /divide-gray-200/g, to: 'divide-zinc-100' },
  { from: /className="bg-gray-50"/g, to: 'className="bg-zinc-50/50"' },
  { from: /text-gray-900/g, to: 'text-zinc-900' },
  { from: /text-gray-500/g, to: 'text-zinc-500' },
  { from: /text-gray-700/g, to: 'text-zinc-700' },
  { from: /border-gray-200/g, to: 'border-zinc-200' },
  { from: /border-gray-300/g, to: 'border-zinc-200' },
  { from: /text-blue-600 hover:text-blue-800/g, to: 'text-zinc-600 hover:text-zinc-900' },
  { from: /text-blue-600 hover:text-blue-900/g, to: 'text-zinc-600 hover:text-zinc-900' },
  { from: /text-indigo-600 hover:text-indigo-800/g, to: 'text-zinc-600 hover:text-zinc-900' },
  { from: /text-indigo-600 hover:text-indigo-900/g, to: 'text-zinc-600 hover:text-zinc-900' },
  { from: /bg-indigo-50/g, to: 'bg-zinc-100' },
  { from: /text-indigo-600/g, to: 'text-zinc-600' },
  { from: /bg-indigo-600 hover:bg-indigo-700/g, to: 'bg-black hover:bg-zinc-800' },
  {
    from: /px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent/g,
    to: 'w-full px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium',
  },
  {
    from: /px-4 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/g,
    to: 'px-5 py-2.5 bg-white border border-zinc-200 text-zinc-700 rounded-xl hover:bg-zinc-50 font-bold text-sm transition-all disabled:opacity-50',
  },
  {
    from: /text-sm font-medium text-gray-500 uppercase tracking-wider/g,
    to: 'text-[11px] font-bold text-zinc-500 uppercase tracking-widest',
  },
  {
    from: /text-xs font-medium text-gray-500 uppercase tracking-wider/g,
    to: 'text-[11px] font-bold text-zinc-500 uppercase tracking-widest',
  },
  {
    from: /text-sm font-bold text-gray-500 uppercase tracking-wider/g,
    to: 'text-[11px] font-bold text-zinc-500 uppercase tracking-widest',
  },
  // Review specific action buttons
  {
    from: /p-2 hover:bg-green-50 rounded-lg text-green-600/g,
    to: 'p-2 hover:bg-emerald-50 rounded-lg text-emerald-600',
  },
  {
    from: /p-2 hover:bg-blue-50 rounded-lg text-blue-600/g,
    to: 'p-2 hover:bg-zinc-100 rounded-lg text-zinc-600',
  },
  {
    from: /p-2 hover:bg-amber-50 rounded-lg text-amber-600/g,
    to: 'p-2 hover:bg-amber-50 rounded-lg text-amber-600',
  },
  { from: /bg-green-100 text-green-800/g, to: 'bg-emerald-100 text-emerald-800' },
  { from: /bg-red-100 text-red-800/g, to: 'bg-rose-100 text-rose-800' },
  { from: /bg-yellow-100 text-yellow-800/g, to: 'bg-amber-100 text-amber-800' },
];

let changedFiles = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let newContent = content;

  for (const r of replacements) {
    newContent = newContent.replace(r.from, r.to);
  }

  if (content !== newContent) {
    fs.writeFileSync(file, newContent, 'utf8');
    console.log(`Updated ${file}`);
    changedFiles++;
  }
}

console.log(`Total files updated: ${changedFiles}`);
