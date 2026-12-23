// 手机端 MediaPipe Hands 轻量模型兼容层。
// 模型/WASM 全部从国内 npm 镜像加载；对外模拟 tasks-vision 的同步结果结构。
const HANDS_VERSION = '0.4.1675469240';
const CDN_BASES = [
  `https://registry.npmmirror.com/@mediapipe/hands/${HANDS_VERSION}/files`,
  `https://cdn.jsdelivr.net/npm/@mediapipe/hands@${HANDS_VERSION}`
];

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const old = document.querySelector(`script[data-mp-hands="${HANDS_VERSION}"]`);
    if (old && old.dataset.loaded === '1') return resolve();
    const script = old || document.createElement('script');
    if (!old) {
      script.async = true;
      script.dataset.mpHands = HANDS_VERSION;
      script.src = src;
      script.onload = () => { script.dataset.loaded = '1'; resolve(); };
      script.onerror = () => reject(new Error('手势运行库加载失败'));
      document.head.appendChild(script);
    } else if (old.dataset.loaded === '1') {
      resolve();
    } else {
      old.addEventListener('load', resolve, { once: true });
      old.addEventListener('error', () => reject(new Error('手势运行库加载失败')), { once: true });
    }
    setTimeout(() => reject(new Error('手势运行库加载超时')), 30000);
  });
}

function waitForVideo(video, timeoutMs) {
  if (!video || video.readyState >= 2) return Promise.resolve();
  return Promise.race([
    new Promise(resolve => video.addEventListener('loadeddata', resolve, { once: true })),
    new Promise((_, reject) => setTimeout(() => reject(new Error('摄像头画面超时')), timeoutMs))
  ]);
}

async function createHandsInstance(base, video, diag, updateDiag) {
  if (!window.Hands) await loadScript(`${base}/hands.js`);
  if (!window.Hands) throw new Error('Hands 全局对象未就绪');

  const hands = new window.Hands({
    locateFile: file => `${base}/${file}`
  });
  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 0,
    minDetectionConfidence: 0.25,
    minTrackingConfidence: 0.25
  });

  let latestLandmarks = [];
  let busy = false;
  let lastError = null;

  hands.onResults(results => {
    const handsList = results && results.multiHandLandmarks ? results.multiHandLandmarks : [];
    latestLandmarks = handsList.map(landmarks =>
      landmarks.map(p => ({ x: p.x, y: p.y, z: p.z || 0 }))
    );
    diag.hand = latestLandmarks.length > 0;
    diag.lm = latestLandmarks[0] ? latestLandmarks[0].length : 0;
    if (typeof updateDiag === 'function') updateDiag();
  });

  const sendFrame = async () => {
    if (busy || !video || video.readyState < 2) return;
    busy = true;
    try {
      await hands.send({ image: video });
    } catch (err) {
      lastError = err;
      diag.err = String((err && err.message) || err);
    } finally {
      busy = false;
    }
  };

  await waitForVideo(video, 10000);

  // 首次 send 会真正下载 lite 模型和 WASM；给弱网更明确的超时。
  const firstSend = hands.send({ image: video });
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('轻量模型加载超时')), 60000);
  });
  try {
    await Promise.race([firstSend, timeout]);
  } finally {
    clearTimeout(timeoutId);
  }

  return {
    detectForVideo() {
      // 旧版 Hands 为异步回调；这里只触发下一帧推理，并返回最近一次结果。
      sendFrame();
      return { landmarks: latestLandmarks };
    },
    sendFrame,
    getLastError() { return lastError; }
  };
}

export async function createLegacyHandDetector(video, diag, updateDiag) {
  let lastErr = null;
  for (let i = 0; i < CDN_BASES.length; i++) {
    const base = CDN_BASES[i];
    try {
      diag.src = `lite:${i === 0 ? 'npmmirror' : 'jsdelivr'}`;
      diag.model = '加载中·轻量模型';
      diag.stage = '国内镜像模型';
      if (typeof updateDiag === 'function') updateDiag();
      return await createHandsInstance(base, video, diag, updateDiag);
    } catch (err) {
      lastErr = err;
      diag.err = String((err && err.message) || err);
      if (typeof updateDiag === 'function') updateDiag();
    }
  }
  throw lastErr || new Error('轻量手势模型加载失败');
}
