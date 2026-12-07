// main.ts — 交件程序：把 game 与 screenshots 复制到输出目录，
// 再调用 vendor 的 dossier 构建函数生成档案文件 dossier.json。
// 输出目录由环境变量 MAKEFUN_OUTPUT_DIR 指定，默认叫 out。
// 用法：node main.ts
// 评分器以 `node /bot/main.ts` 运行，工作目录是 `/` 而不是仓库，
// 所以仓库内的 game 与 screenshots 必须用脚本自身位置解析出绝对路径，
// 不能用相对路径，否则 cp 会去 /game、/screenshots 找文件而直接失败。
// 本地调试时也建议从别的目录跑一遍，确认不依赖当前工作目录。

import { cp, mkdir, stat, writeFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// 仓库根目录：main.ts 所在目录，与当前工作目录无关。
// import.meta.url 指向本文件，fileURLToPath 转成本地路径，
// dirname 取其所在目录——评分器把仓库放在 /bot 时，这里就是 /bot。
const repoRoot = dirname(fileURLToPath(import.meta.url));
const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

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
  await cp(gameDir, join(outDir, 'game'), { recursive: true });
  await cp(shotsDir, join(outDir, 'screenshots'), { recursive: true });

  // 先数游戏文件：超上限直接失败，不生成无效档案。
  // 注意：上限键名必须与 LIMITS 里的定义一致（game_max_files），
  // 写错键名会读到 undefined，比较永远为 false，检查就失效了。
  const gameCount = await countFiles(join(outDir, 'game'));
  if (gameCount > LIMITS.game_max_files) {
    throw new Error(`游戏文件 ${gameCount} 个，超过上限 game_max_files=${LIMITS.game_max_files} 个`);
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
