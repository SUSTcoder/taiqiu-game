# 斯诺克与台球

一款支持斯诺克和美式八球的中文 3D 台球游戏。可以和电脑打一局，与朋友在同一台电脑上轮流出杆，也可以在练习台上反复推敲同一杆的力度和走位。

**[下载 Windows 64 位安装包](https://github.com/SUSTcoder/taiqiu-game/releases/latest/download/SnookerPool-0.1.5-win-x64-Setup.exe)** · [免安装 ZIP](https://github.com/SUSTcoder/taiqiu-game/releases/latest/download/SnookerPool-0.1.5-win-x64-Portable.zip) · [查看版本说明](https://github.com/SUSTcoder/taiqiu-game/releases/latest)

![斯诺克与台球中文版封面](docs/images/cover.jpg)

## 开始游戏

在 Windows 10 或 11 上运行安装包，按中文向导完成安装。单机模式可以离线游玩，无需安装 Node.js。若电脑缺少 Microsoft Edge WebView2，向导会提示联网安装运行时。

- **打一场比赛**。选择「进入俱乐部 → 开始」，设置球种和对手，再点「开始比赛」。
- **斯诺克英文报分**。每次合法进球后，裁判会用英语报出当前单杆累计分。例如先打进红球，再打进黑球，就会依次听到“One”和“Eight”。在设置中用「比赛解说」和「解说音量」控制报分。
- **斯诺克犯规**。下一方可选择「现位继续」「复原重打」或「让犯规方从现位打」。复原后由犯规方按击球前的球位重打，已判罚分保留。
- **练习第一杆**。选择「练习 → 8-Ball Pool → 开场击球」，先试瞄准和力度，再调整白球击点。
- **挑战个人纪录**。「口袋挑战」共三杆，每个指定袋口有两次机会，首次进球得两分。

## 游戏实景

| 俱乐部主菜单 | 口袋挑战 · 瞄准指定角袋 |
| :---: | :---: |
| [![中文主菜单与比赛模式](docs/images/clubhouse.jpg)](docs/images/clubhouse.jpg) | [![转播视角下的角袋挑战](docs/images/challenge-broadcast.jpg)](docs/images/challenge-broadcast.jpg) |
| **美式八球 · 球员视角** | **斯诺克 · 俯视全台** |
| [![子午线体育馆的八球开球瞄准线](docs/images/pool-player.jpg)](docs/images/pool-player.jpg) | [![铸造大厅的斯诺克开球布局](docs/images/snooker-overhead.jpg)](docs/images/snooker-overhead.jpg) |

## 瞄准辅助

开启瞄准辅助后，白线显示白球路线，半透明的幽灵球标出碰撞时白球的位置。慢慢移动鼠标，观察目标球的金色路线。直达袋口时，路线会变绿，袋口会出现一个小圆环。遇到挡球或库边时，路线在接触处截止。

![斯诺克练习中的幽灵球与绿色进球辅助线](docs/images/aim-guide.jpg)

瞄准时，幽灵球旁的浅蓝色短线会随瞄准角度实时转动，预示白球与目标球分离的方向。正撞或出杆后短线会隐藏。高低杆和台布摩擦会改变白球后续的路线。限制辅助的对局仍使用短线或关闭辅助。

## 鼠标操作

| 操作 | 效果 |
| --- | --- |
| 在球员或球杆视角左右移动鼠标 | 快速移动转向，慢移时灵敏度最低降至 14%，停下即锁定当前方向 |
| 在俯视或转播视角移动鼠标 | 从白球朝鼠标指向的台面位置瞄准 |
| 在跟杆视角按住 Shift 移动鼠标 | 降低灵敏度，微调角度 |
| 按住左键，再松开 | 锁定方向并蓄力，松开击球。按住不足 0.2 秒不会出杆 |
| 拖动白球图标上的击点 | 调整高杆、低杆和侧旋 |
| 按住右键拖动、滚动滚轮 | 临时观察球台、缩放视角 |
| 按 Esc | 打开暂停菜单，蓄力时可取消出杆 |

## 从源码运行

开发环境需要 Node.js 22.13 或更高版本和 pnpm 11.28.7。仓库已包含编译好的 WebAssembly 物理模块，直接运行游戏无需配置 Rust。

```sh
git clone https://github.com/SUSTcoder/taiqiu-game.git
cd taiqiu-game
npm install --global pnpm@11.28.7
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的地址，默认是 [http://127.0.0.1:4175](http://127.0.0.1:4175)。浏览器和 Windows 桌面版各自保存设置与进度。

## 构建与测试

| 命令 | 用途 |
| --- | --- |
| `pnpm build` | 类型检查并构建网页端，输出到 `apps/web/dist` |
| `pnpm preview` | 在本机预览网页构建结果 |
| `npm run win:build` | 在 64 位 Windows 上生成中文安装包，输出到 `apps/windows/dist` |
| `node --test tests/practice/mouse-aim.test.mjs tests/practice/guide-lifetime.test.mjs tests/practice/player-camera.test.mjs` | 检查鼠标跟随、瞄准线同步和相机行为 |
| `pnpm test:rules` | 检查两种球局的判罚和计分 |
| `pnpm test:physics` | 检查击球、碰撞和球路模拟 |

Windows 版默认安装到安装包旁的 SnookerPool 文件夹。请先退出旧版游戏。安装时可输入 E:\ 自动安装到 E:\SnookerPool，也可以直接填写其他可写路径。若 Windows 拒绝跨目录写入，请将安装包复制到目标盘的普通文件夹后再运行。免安装版请完整解压再启动。可直接运行目录内的 `SnookerPool.exe` 启动，或运行 `Uninstall.exe` 卸载。个人设置和进度保存在 `%LOCALAPPDATA%\SnookerPool\Profile`，无法写入时会尝试使用游戏目录下的 PlayerData，卸载时保留。详见 [Windows 构建说明](apps/windows/README.md)。

联机对战需要单独部署[比赛服务器](apps/server/README.md)并配置 PostgreSQL。手机球杆和电视投屏也需要[配套服务](docs/PHONE_CUE.md)。Windows 安装包未内置这些服务。

## 项目结构

| 目录 | 内容 |
| --- | --- |
| [apps/web](apps/web) · [packages/ui](packages/ui) | 中文界面、鼠标交互和比赛控制 |
| [apps/windows](apps/windows) | 桌面窗口、WebView2 集成和安装向导 |
| [packages/renderer](packages/renderer) | Babylon.js 球台、球杆、场馆和相机 |
| [packages/sim-core](packages/sim-core) · [packages/physics](packages/physics) | Rust 物理引擎及 WebAssembly 调用接口 |
| [packages/rules](packages/rules) · [packages/practice](packages/practice) | 规则判定、电脑对手、练习和回放 |

## 许可与致谢

本项目基于 Dijedon Tahiri 的 Rookie Pool 制作，保留原项目的 [MIT 许可证](LICENSE)。字体、音频、模型、纹理及第三方依赖的许可信息见[素材说明](docs/ASSETS.md)和[第三方声明](apps/web/public/NOTICE.txt)。

v0.1.5 的安装包和游戏程序使用自签名证书 SnookerPool Local Build。Windows 仍可能提示未知发布者或 SmartScreen 警告。
