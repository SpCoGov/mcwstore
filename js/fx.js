// ========== 特效引擎 ==========
// 开关状态统一由 js/toggle.js 维护：它在 <body> 上切换 .fx-on，
// 并把状态写进 localStorage.fxMode。这里只读取，不再自己绑滑块动画，
// 否则同一个开关会被两套定时器同时写 --pos。
export function isFxEnabled() {
  return document.body.classList.contains('fx-on');
}

// 震动页面元素
export function shakeScreen() {
  if (!isFxEnabled()) return;
  const container = document.getElementById('sortableContainer');
  if (!container) return;
  container.classList.remove('fx-shake');
  void container.offsetWidth; // 触发重绘
  container.classList.add('fx-shake');
  setTimeout(() => container.classList.remove('fx-shake'), 500);
}

// 拖拽光效
export function dragGlow(element) {
  if (!isFxEnabled()) return;
  element.classList.add('fx-glow');
  setTimeout(() => element.classList.remove('fx-glow'), 600);
}

// 取指针坐标：优先用手/鼠标事件里的位置，取不到再退回元素中心
export function pointerOf(evt, fallbackEl) {
  const e = evt || {};
  const touch =
    (e.changedTouches && e.changedTouches[0]) ||
    (e.touches && e.touches[0]);
  if (touch) return { x: touch.clientX, y: touch.clientY };
  if (typeof e.clientX === 'number' && typeof e.clientY === 'number' && (e.clientX || e.clientY)) {
    return { x: e.clientX, y: e.clientY };
  }
  const el = fallbackEl || e.item;
  if (el && el.getBoundingClientRect) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

// 拖动放置完成：在手指处掉落绿色圆形粒子，一路掉到屏幕底部（模拟重力）
export function dropParticles(evt, count = 28) {
  if (!isFxEnabled()) return;
  const { x, y } = pointerOf(evt, evt && evt.item);
  const floor = window.innerHeight - 3; // 视口最底部

  for (let i = 0; i < count; i++) {
    const particle = document.createElement('div');
    particle.className = 'fx-particle fx-drop';

    const size = 3 + Math.random() * 6;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;

    // 起始点：手指附近散开
    const startX = x + (Math.random() - 0.5) * 28;
    const startY = y + (Math.random() - 0.5) * 16;
    // 下落距离：一直落到屏幕底部；水平方向随机飘一点
    const fall = Math.max(40, floor - startY);
    const drift = (Math.random() - 0.5) * 70;
    // 掉得越远用时越久，视觉上更像自由落体
    const duration = 0.55 + fall / 1400;
    const delay = Math.random() * 0.12;

    particle.style.left = `${startX}px`;
    particle.style.top = `${startY}px`;
    particle.style.setProperty('--tx', `${drift}px`);
    particle.style.setProperty('--ty', `${fall}px`);
    particle.style.animationDuration = `${duration}s`;
    particle.style.animationDelay = `${delay}s`;

    document.body.appendChild(particle);
    setTimeout(() => particle.remove(), (duration + delay) * 1000 + 300);
  }
}

// 生成绿色粒子
export function spawnParticles(x, y, count = 12) {
  if (!isFxEnabled()) return;
  for (let i = 0; i < count; i++) {
    const particle = document.createElement('div');
    particle.className = 'fx-particle';
    
    // 随机角度和距离
    const angle = Math.random() * Math.PI * 2;
    const distance = 30 + Math.random() * 60;
    const tx = Math.cos(angle) * distance;
    const ty = Math.sin(angle) * distance;
    
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.setProperty('--tx', `${tx}px`);
    particle.style.setProperty('--ty', `${ty}px`);
    
    // 随机大小和动画延迟
    const size = 4 + Math.random() * 6;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.animationDelay = `${Math.random() * 0.1}s`;
    
    document.body.appendChild(particle);
    setTimeout(() => particle.remove(), 800);
  }
}

// 监听购买事件
window.addEventListener('itemPurchased', (e) => {
  if (!isFxEnabled()) return;
  const { price, element } = e.detail;
  
  // 如果价格 >= 200，触发大特效
  if (price >= 200) {
    shakeScreen();
    const rect = element.getBoundingClientRect();
    spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 30);
  } else {
    const rect = element.getBoundingClientRect();
    spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 10);
  }
});