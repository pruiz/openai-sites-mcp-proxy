import { execFileSync } from 'node:child_process';
import { mkdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
execFileSync('tsc', [], { stdio: 'inherit' });
mkdirSync('dist/client', { recursive: true });
mkdirSync('dist/.openai', { recursive: true });
copyFileSync('public/index.html', 'dist/client/index.html');
copyFileSync(existsSync('.openai/hosting.json') ? '.openai/hosting.json' : '.openai/hosting.example.json', 'dist/.openai/hosting.json');
copyFileSync('dist/server/worker.js', 'dist/server/index.js');
