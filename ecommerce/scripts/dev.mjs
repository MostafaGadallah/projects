#!/usr/bin/env node
// Runs the API and the portal together, prefixing each line with its source.
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const targets = [
  { name: 'api  ', color: '\x1b[36m', cwd: resolve(root, 'ecommerce-server'), args: ['dev'] },
  { name: 'store', color: '\x1b[35m', cwd: resolve(root, 'ecommerce-app'), args: ['dev', '--', '--port', '3107'] },
];

const children = targets.map(({ name, color, cwd, args }) => {
  const child = spawn('npm', ['run', ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  const pipe = (stream) => {
    stream.setEncoding('utf8');
    let buffer = '';
    stream.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) console.log(`${color}[${name}]\x1b[0m ${line}`);
    });
  };
  pipe(child.stdout);
  pipe(child.stderr);
  child.on('exit', (code) => {
    console.log(`${color}[${name}]\x1b[0m exited with code ${code}`);
    shutdown();
  });
  return child;
});

let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
