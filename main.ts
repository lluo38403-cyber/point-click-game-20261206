// main.ts — 交件程序：把 game 与 screenshots 复制到输出目录，
// 再调用 vendor 的 dossier 构建函数生成档案文件 dossier.json。
// 输出目录由环境变量 MAKEFUN_OUTPUT_DIR 指定，默认叫 out。
// 用法：bun main.ts

import { cp, mkdir, stat, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? 'out';

const LIMITS = {
  text_max_bytes: 163840, // 文本上限（字节）
  screenshots_max_count: 4, // 截图最多 4 张
  screenshot_max_bytes: 262144, // 每张截图最多 262144 字节
  game_max_files: 993, // 游戏文件最多 993 个
  game_max_bytes: 50331648, // 游戏总共最多 50331648 字节
};

async function countFiles(dir: string): Promise<number> {
  let total = 0;
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) total += await countFiles(join(dir, entry.name));
    else total += 1;
  }
  return total;
}

async function main() {
  await mkdir(outDir, { recursive: true });
  await cp('game', join(outDir, 'game'), { recursive: true });
  await cp('screenshots', join(outDir, 'screenshots'), { recursive: true });

  // 先数游戏文件：超上限直接失败，不生成无效档案。
  const gameCount = await countFiles(join(outDir, 'game'));
  if (gameCount > LIMITS.maxGameFiles) {
    throw new Error(`游戏文件 ${gameCount} 个，超过上限 ${LIMITS.maxGameFiles} 个`);
  }

  const dossier = await buildDossier(outDir, LIMITS);
  await writeFile(join(outDir, 'dossier.json'), dossier);

  const shotCount = (await readdir(join(outDir, 'screenshots'))).length;
  const dossierStat = await stat(join(outDir, 'dossier.json'));

  console.log('交件报告：');
  console.log(`  输出目录：${outDir}`);
  console.log(`  游戏文件：${gameCount} 个（game/）`);
  console.log(`  截图：${shotCount} 张（screenshots/）`);
  console.log(`  档案：dossier.json（${dossierStat.size} 字节）`);
  console.log('交件完成。');
}

main().catch((err) => {
  console.error('交件失败：', err);
  process.exit(1);
});
