# christmas-tree-v17.6 🎄

一树星光 · 手势交互圣诞树（v17.6 部署版）

对着摄像头握拳，一棵圣诞树在掌心里聚拢；张开手，它散成漫天星尘。

- 纯前端 · 零构建 · 断网可跑 · 手机电脑自适应
- 四套配色：鎏金 / 星夜 / 经典 / 冰雪
- 手势：✊ 聚树 · 🖐 散成星尘 · 👋 转视角 · 👌 捏合抓取照片 · `H` 隐藏界面 · `D` 手势诊断
- 无摄像头自动降级鼠标/触屏

## 页面入口

| 页面 | 说明 |
| --- | --- |
| `index.html` | 版本选择页（默认入口） |
| `dream-gold.html` | 鎏金版，暖金富贵 |
| `dream.html` | 星夜版，冷绿星光 |
| `classic.html` | 经典版，抽象珠宝感 |
| `ice.html` | 冰雪版，冰晶材质 |

## 本地预览

页面使用 ES Module 与 WASM，`file://` 直接打开会被浏览器拦截，需起一个本地服务器：

```bash
python -m http.server 8777
```

然后访问 <http://127.0.0.1:8777>。

## 说明

- 全部依赖（three.js、MediaPipe WASM、手势模型、字体）都在 `vendor/` 内，无任何 CDN 请求。
- 摄像头只在 `localhost` 或 `https` 下可用，GitHub Pages 的 https 环境满足要求。
- `.nojekyll` 用于关闭 GitHub Pages 的 Jekyll 处理，请勿删除。

## 手势识别调优（v17.6.1）

原版用 MediaPipe 默认置信度 0.5，且摄像头不设约束（部分笔记本默认 1080p 导致帧率过低），容易出现"看得见手却识别不到"。本版做了三处调整：

- 检测 / 存在 / 跟踪置信度：0.5 → **0.3**
- 摄像头约束固定为 **640×480 @30fps、前置（facingMode: user）**，不满足时自动回退默认设备
- 右下角摄像头预览放大到 160×120，诊断面板新增「识别帧数」（`D` 键切换）

## 加速：媒体资源走国内 CDN（v17.6.3）

GitHub Pages 在国内下载大文件极慢（实测 wasm 0.11~0.2 MB/s，首屏要 1.5~2 分钟）。页面本身只有 78 KB，所以只把两个大件换成国内可达的源，其余仍走本站：

| 资源 | 来源 | 实测速度 |
| --- | --- | --- |
| `vision_bundle.mjs` + `wasm/`（MediaPipe 0.10.3） | `registry.npmmirror.com`（阿里源，与本地内置文件逐字节一致） | 2.77 MB/s |
| `hand_landmarker.task`（7.5 MB） | `fastly.jsdelivr.net`（本仓库镜像） | 0.47 MB/s |
| three.js、字体、页面 | 本站 `vendor/` | — |

预期首次加载从 100 秒量级降到 10 秒量级。`vendor/` 里的原文件保留，供离线或 CDN 不可用时手动改回。

## 版权

基于开源项目 [wangxj26/starlit-christmas-tree](https://github.com/wangxj26/starlit-christmas-tree)（Apache-2.0），原始许可见 `LICENSE` 与 `NOTICE`。