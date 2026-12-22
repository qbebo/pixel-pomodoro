// Runs every test file side by side, or only the ones named on the command line.
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
const dir = import.meta.dirname, only = process.argv.slice(2);
const files = fs.readdirSync(dir).filter(f => f.endsWith('.test.mjs') && (!only.length || only.some(o => f.startsWith(o))));
let bad = 0;
await Promise.all(files.map(f => new Promise(res => {
  let out = '';
  const p = spawn(process.execPath, [path.join(dir, f)]);
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
  p.on('close', code => { if (code) bad++; console.log('\n' + f + '\n' + out.trimEnd()); res(); });
})));
console.log(bad ? `\n${bad} of ${files.length} files failed` : `\nAll ${files.length} files passed`);
process.exit(bad ? 1 : 0);
