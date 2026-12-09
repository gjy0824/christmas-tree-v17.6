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

## 版权

基于开源项目 [wangxj26/starlit-christmas-tree](https://github.com/wangxj26/starlit-christmas-tree)（Apache-2.0），原始许可见 `LICENSE` 与 `NOTICE`。