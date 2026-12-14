#!/usr/bin/env node
// Dò chữ tiếng Việt còn nằm cứng trong code FE (chưa qua t()).
// Dùng: node scripts/i18n-leftovers.mjs [đường dẫn…]   (mặc định src/). Thoát mã 1 nếu còn dòng.
// Bỏ qua: comment, test, mockup, file dịch (i18n/messages, *.vi.ts), và dòng có comment `i18n-ignore`
// (dữ liệu chứ không phải chữ giao diện, ví dụ regex tên tỉnh).
import fs from 'node:fs';
import path from 'node:path';

const VI = /[àáảãạăâđèéẻẽẹêìíỉĩịòóỏõọôơùúủũụưỳýỷỹỵấầẩẫậắằẳẵặếềểễệốồổỗộớờởỡợứừửữựĐ]/i;
const SKIP = [/__tests__/, /\.test\.tsx?$/, /mockup/, /i18n[\\/]messages/, /\.vi\.tsx?$/, /\.d\.ts$/];

const roots = process.argv.slice(2);
const files = [];
function walk(target) {
  if (!fs.existsSync(target)) return;
  const stat = fs.statSync(target);
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(target)) walk(path.join(target, entry));
  } else if (/\.tsx?$/.test(target) && !SKIP.some((re) => re.test(target))) {
    files.push(target);
  }
}
(roots.length ? roots : ['src']).forEach(walk);

// Xoá comment nhưng giữ số dòng: /* … */, {/* … */}, // … (không đụng "//" trong chuỗi URL)
function stripComments(source) {
  let out = '';
  let i = 0;
  let quote = null;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\') {
        out += next ?? '';
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
    } else if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const block = source.slice(i, end === -1 ? source.length : end + 2);
      out += block.replace(/[^\n]/g, ' ');
      i += block.length;
    } else if (ch === '/' && next === '/' && source[i - 1] !== ':') {
      const end = source.indexOf('\n', i);
      const stop = end === -1 ? source.length : end;
      out += ' '.repeat(stop - i);
      i = stop;
    } else {
      if (ch === "'" || ch === '"' || ch === '`') quote = ch;
      out += ch;
      i += 1;
    }
  }
  return out;
}

let count = 0;
for (const file of files) {
  const raw = fs.readFileSync(file, 'utf8').split('\n');
  const lines = stripComments(raw.join('\n')).split('\n');
  lines.forEach((line, index) => {
    if (VI.test(line) && !raw[index].includes('i18n-ignore')) {
      count += 1;
      console.log(`${file}:${index + 1}: ${line.trim().slice(0, 140)}`);
    }
  });
}
if (count) {
  console.error(`\n${count} dòng còn chữ tiếng Việt.`);
  process.exit(1);
}
console.log('Không còn chữ tiếng Việt nằm cứng.');
