[![Best Point and Click Game](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![Rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/lluo38403-cyber/point-click-game-20261206/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![Reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/lluo38403-cyber/point-click-game-20261206/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# The Last Lantern · 最后的灯笼

一间阁楼里的点按式冒险游戏。暴风雨来临前的最后一夜，灯塔的大灯熄了，船 Wren 正在摸索靠岸，楼梯门还锁着。

你是灯塔看守人 Mira。今晚，你要重新点亮风暴灯、打开楼梯门，让光回到海上。

## 玩法

- 点地板：Mira 走过去。
- 点人或物品：Mira 先走过去，再互动。
- 物品栏两格：点物品选中，再点热点使用；再点一次放下。
- 数字 1、2：选物品；Esc：先关帮助面板、否则放下物品。
- H：打开或关闭帮助；M：静音。
- 回车或空格：在标题屏开始。
- 点对话栏：快进台词。

## 解谜步骤

1. 点橱柜，拿到一壶油。
2. 抚摸睡在地毯上的猫 Brine，猫会跳上高架子，把黄铜钥匙拨下来；点掉在地上的钥匙拾取。（没抚摸猫之前点架子上的钥匙，Mira 够不着。）
3. 选中油壶，再点风暴灯，给灯加油。
4. 再点风暴灯，拨动打火轮，点亮灯。（没加油点不亮。）
5. 选中黄铜钥匙，再点楼梯门，开门，胜利。（没钥匙开不了门。）

用错物品会有拒绝台词——比如拿油壶去开门、拿钥匙去点灯都不行。

## 运行方法

```bash
bun serve.ts
```

然后用桌面浏览器打开 http://localhost:8080/。也可以用任意静态服务器打开 `game` 目录。

## 文件布局

```
game/
  index.html        页面骨架（画布、顶部栏、物品栏、对话栏、三个遮罩）
  style.css         页面样式
  src/
    main.js         游戏入口：固定步进循环、遮罩接线、调试参数
    config.js       画布尺寸、配色、热点几何、物品定义
    world.js        游戏状态、解谜规则、对话文本
    render.js       手绘阁楼（房间、圆窗、门、炉子、架子、橱柜、地毯、猫、灯、Mira）
    input.js        鼠标与键盘
    dialogue.js     对话栏与打字机效果
    inventory.js    两格物品栏与手绘图标
    audio.js        Web Audio 合成音效
    shots.js        截图摆拍场景与自检
    random.js       带种子的随机源（种子 20261207）
main.ts             交件程序（复制 game 与 screenshots，生成 dossier.json）
serve.ts            静态服务器（只服务 game 目录，默认端口 8080）
screenshots/       四张截图
```

全部手绘在一个 1280 × 600 的画布上，不用图片文件、零网络请求；音效用 Web Audio 接口合成，无音频文件。

## 截图

1. **封面（1-cover.jpg）**：中期局面——油和钥匙在手，灯已加油，一句台词在屏上。
2. **对话（2-dialogue.jpg）**：Mira 在猫身边，猫的台词在屏上。
3. **使用（3-use.jpg）**：油壶已选中，Mira 在灯旁。
4. **胜利（4-win.jpg）**：门已开、灯已亮，光束照向大海，胜利面板在屏上。

## 自检与摆拍地址参数

- 自检：`http://localhost:8080/?selftest=1` ——跑全部 11 种情形，标题显示“自检通过 11/11”或失败数。
- 摆拍：`http://localhost:8080/?shot=opening|dialogue|use|win` ——直接摆出开场、对话、使用、胜利四个场景。

## 常见问题

- 端口被占：换个端口启动，`bun serve.ts --port 8081`，再打开 http://localhost:8081/。
- 浏览器报模块加载失败：必须用静态服务器打开（`bun serve.ts`），直接双击 `game/index.html` 的话 ES 模块会被浏览器拦住。

## make.fun

参加比赛：[Best Point and Click Game](https://make.fun/bounty/best-point-and-click-game-20261206-2000?ref=lluo38403-cyber&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
