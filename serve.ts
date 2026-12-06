// serve.ts — 静态服务器，只服务 game 目录。
// 用法：bun serve.ts [--port <端口>] [端口]
//      bun serve.ts --help
// 默认端口 8080；支持 HEAD 请求；防路径穿越。

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize, resolve, sep } from 'node:path';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8',
};

function printUsage() {
  console.log('用法：bun serve.ts [--port <端口>] [端口]');
  console.log('  只服务 game 目录，默认端口 8080。');
  console.log('  例：bun serve.ts --port 8080');
  console.log('      bun serve.ts 8080');
  console.log('      bun serve.ts --help');
}

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  printUsage();
  process.exit(0);
}

let port = 8080;
const portFlag = args.indexOf('--port');
if (portFlag >= 0 && args[portFlag + 1]) {
  const p = Number(args[portFlag + 1]);
  if (Number.isInteger(p) && p > 0 && p < 65536) port = p;
} else if (args[0] && /^\d+$/.test(args[0])) {
  const p = Number(args[0]);
  if (Number.isInteger(p) && p > 0 && p < 65536) port = p;
}

const root = resolve(join(process.cwd(), 'game'));

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    console.log(`${req.method} ${url.pathname}`);
    // 浏览器会自动要 favicon：游戏没有图标文件，回 204，免得控制台刷 404。
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    // 防路径穿越：归一化后必须仍在 game 目录内。
    const filePath = resolve(join(root, normalize(pathname)));
    if (filePath !== root && !filePath.startsWith(root + sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }
    const info = await stat(filePath);
    if (!info.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const type = MIME[extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': info.size,
    });
    // HEAD 只回头不回体。
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const body = await readFile(filePath);
    res.end(body);
  } catch (err) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
});

server.listen(port, () => {
  console.log(`静态服务器已启动：http://localhost:${port}/（只服务 game 目录）`);
});
