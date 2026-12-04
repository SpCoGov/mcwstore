// ========== 成就系统 ==========
// 商品 quality 分 1/2/3（普通=蓝 / 稀有=黄 / 史诗=紫）。
// 购买史诗（quality 3）时：播放 achievement.ogg（MC 成就音效），
// 并在右上角以非线性缓动滑入一个「挑战已完成!」弹窗，停留 2 秒后滑出。
// 紫色品质商品的图标与按钮带紫色动态光效，样式在 css/achievement.css。

const STAY_MS = 2000;   // 停留时间
const EXIT_MS = 420;    // 滑出动画时长（与 css 里的 achv-out 保持一致）

// 音效路径候选：优先根目录的 achievement.ogg，找不到再试其它命名/位置
const SOUND_CANDIDATES = [
  'achievement.ogg',
  'audio/achievement.ogg',
  'sounds/achievement.ogg',
  'achievements.mp3',
];

let stackEl = null;
let soundEl = null;

function stack() {
  if (!stackEl || !stackEl.isConnected) {
    stackEl = document.createElement('div');
    stackEl.className = 'achv-stack';
    stackEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(stackEl);
  }
  return stackEl;
}

// 音效：复用同一个 Audio 元素（长按购买时可以立刻重放），
// 文件缺失（404）或被浏览器拦截自动播放时静默失败，不影响弹窗。
export function playAchievementSound(index = 0) {
  if (index >= SOUND_CANDIDATES.length) return;

  const src = SOUND_CANDIDATES[index];
  try {
    if (!soundEl || soundEl.dataset.src !== src) {
      soundEl = new Audio(src);
      soundEl.dataset.src = src;
      soundEl.preload = 'auto';
      soundEl.volume = 0.5;
    }
    // 元数据还没加载时不要碰 currentTime（部分浏览器会抛错）
    if (soundEl.readyState > 0) soundEl.currentTime = 0;
    const playing = soundEl.play();
    if (playing && typeof playing.catch === 'function') {
      // 这个路径放不出声（文件不在 / 格式不支持）就换下一个候选
      playing.catch(() => playAchievementSound(index + 1));
    }
  } catch (err) {
    playAchievementSound(index + 1);
  }
}

export function showAchievement({ title = '挑战已完成!', name = '', icon = 'images/Minecoins.png', quality = 3 } = {}) {
  const toast = document.createElement('div');
  toast.className = `achv-toast achv-q${quality}`;

  const iconBox = document.createElement('div');
  iconBox.className = 'achv-icon';
  const img = document.createElement('img');
  img.src = icon;
  img.alt = '';
  img.onerror = () => { img.src = 'images/Minecoins.png'; };
  iconBox.appendChild(img);

  const text = document.createElement('div');
  text.className = 'achv-text';
  const titleEl = document.createElement('span');
  titleEl.className = 'achv-title';
  titleEl.textContent = title;
  const nameEl = document.createElement('span');
  nameEl.className = 'achv-name';
  nameEl.textContent = name;
  text.append(titleEl, nameEl);

  const spark = document.createElement('span');
  spark.className = 'achv-spark';
  spark.setAttribute('aria-hidden', 'true');

  toast.append(iconBox, text, spark);
  stack().appendChild(toast);

  // 停留 2 秒 → 滑出 → 移除
  setTimeout(() => {
    toast.classList.add('achv-out');
    setTimeout(() => toast.remove(), EXIT_MS);
  }, STAY_MS);
}

// 购买事件：只有史诗品质才弹成就
window.addEventListener('itemPurchased', (e) => {
  const detail = (e && e.detail) || {};
  const quality = detail.quality || 1;
  if (quality < 3) return;
  // 可以重复购买同一件商品，但成就只在第一次购买时弹
  if (detail.firstTime === false) return;

  playAchievementSound();
  showAchievement({
    name: detail.achievement || detail.name || '史诗达成',
    icon: detail.image || 'images/Minecoins.png',
    quality,
  });
});
