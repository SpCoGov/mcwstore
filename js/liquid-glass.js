// ========== 液态玻璃折射（参考 shuding/liquid-glass 的 SDF 位移贴图思路） ==========
// 给每个 .panel 生成一张圆角矩形 SDF 的位移贴图（canvas），
// 再通过 SVG feDisplacementMap + backdrop-filter 作用在面板上。
// 越靠近玻璃边缘，采样点越往中心收，形成参考图里那种边缘透镜折射。

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';

const MAP_MAX_SIDE = 480;   // 位移贴图最长边，够平滑也够快
const MAX_SHIFT = 30;       // 边缘最大折射位移（px）
const EDGE_MIN = 10;        // 折射影响范围
const EDGE_MAX = 120;
const EDGE_RATIO = 0.35;
const STRENGTH = 0.02;      // 边缘采样缩放强度
const BULGE_RANGE = 10;     // 边缘鼓包影响范围（px）
const BULGE_SHIFT = 2;     // 边缘鼓包额外向内的位移（px）
const DISPERSION = 0.2;    // 色散：R/G/B 三个通道的折射强度差

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function softClamp(value, limit) {
  if (Math.abs(value) <= limit) return value;
  return limit * Math.tanh(value / limit);
}

function smoothstep(a, b, t) {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
}

function squircleRectSDF(x, y, halfW, halfH, radius) {
  const qx = Math.abs(x) - halfW + radius;
  const qy = Math.abs(y) - halfH + radius;
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  const corner = Math.pow(
    Math.pow(ox, 4) + Math.pow(oy, 4),
    0.25
  );
  return Math.min(Math.max(qx, qy), 0) + corner - radius;
}

// 只有浏览器真的支持在 backdrop-filter 里引用 SVG 滤镜时才启用
const supportsUrlFilter = (() => {
  if (typeof CSS === 'undefined' || !CSS.supports) return false;
  return CSS.supports('backdrop-filter', 'url(#lg-check) blur(0.25px)')
    || CSS.supports('-webkit-backdrop-filter', 'url(#lg-check) blur(0.25px)');
})();

const panels = Array.from(document.querySelectorAll('.panel'));
const APPLE_CORNER = Object.freeze({
  edge: 1.528665,
  firstControl: 1.08849296,
  secondControl: 0.86840694,
  shoulder: 0.63149379,
  tangent: 0.07491139,
  innerControl: 0.37282383,
  outerControl: 0.16905956,
});

function createAppleContinuousCornerPath(width, height, radius) {
  const { edge, firstControl, secondControl, shoulder, tangent, innerControl, outerControl } = APPLE_CORNER;
  const r = clamp(radius, 0, Math.min(width, height) / (2 * edge));
  const n = (value) => Number(value.toFixed(3));
  const left = (factor) => n(factor * r);
  const right = (factor) => n(width - factor * r);
  const top = (factor) => left(factor);
  const bottom = (factor) => n(height - factor * r);
  const path = [
    `M ${left(edge)} 0`,
    `L ${right(edge)} 0`,
    `C ${right(firstControl)} 0 ${right(secondControl)} 0 ${right(shoulder)} ${top(tangent)}`,
    `C ${right(innerControl)} ${top(outerControl)} ${right(outerControl)} ${top(innerControl)} ${right(tangent)} ${top(shoulder)}`,
    `C ${width} ${top(secondControl)} ${width} ${top(firstControl)} ${width} ${top(edge)}`,
    `L ${width} ${bottom(edge)}`,
    `C ${width} ${bottom(firstControl)} ${width} ${bottom(secondControl)} ${right(tangent)} ${bottom(shoulder)}`,
    `C ${right(outerControl)} ${bottom(innerControl)} ${right(innerControl)} ${bottom(outerControl)} ${right(shoulder)} ${bottom(tangent)}`,
    `C ${right(secondControl)} ${height} ${right(firstControl)} ${height} ${right(edge)} ${height}`,
    `L ${left(edge)} ${height}`,
    `C ${left(firstControl)} ${height} ${left(secondControl)} ${height} ${left(shoulder)} ${bottom(tangent)}`,
    `C ${left(innerControl)} ${bottom(outerControl)} ${left(outerControl)} ${bottom(innerControl)} ${left(tangent)} ${bottom(shoulder)}`,
    `C 0 ${bottom(secondControl)} 0 ${bottom(firstControl)} 0 ${bottom(edge)}`,
    `L 0 ${top(edge)}`,
    `C 0 ${top(firstControl)} 0 ${top(secondControl)} ${left(tangent)} ${top(shoulder)}`,
    `C ${left(outerControl)} ${top(innerControl)} ${left(innerControl)} ${top(outerControl)} ${left(shoulder)} ${top(tangent)}`,
    `C ${left(secondControl)} 0 ${left(firstControl)} 0 ${left(edge)} 0`,
    "Z",
  ];
  return `path("${path.join(" ")}")`;
}

function applyAppleContinuousCorner(panel) {
  if (!panel.classList.contains("glass-mode")) {
    panel.style.removeProperty("clip-path");
    panel.style.removeProperty("-webkit-clip-path");
    return;
  }
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  if (width < 1 || height < 1) return;
  const parsedRadius = parseFloat(getComputedStyle(panel).borderTopLeftRadius);
  const radius = Number.isFinite(parsedRadius) ? parsedRadius : 24;
  const path = createAppleContinuousCornerPath(width, height, radius);
  panel.style.setProperty("clip-path", path);
  panel.style.setProperty("-webkit-clip-path", path);
}

const supportsAppleCornerPath = typeof CSS !== "undefined"
  && (CSS.supports("clip-path", 'path("M 0 0 L 1 0 L 1 1 Z")')
    || CSS.supports("-webkit-clip-path", 'path("M 0 0 L 1 0 L 1 1 Z")'));

if (supportsAppleCornerPath && typeof ResizeObserver !== "undefined" && typeof MutationObserver !== "undefined") {
  const cornerResizeObserver = new ResizeObserver((entries) => {
    entries.forEach(({ target }) => applyAppleContinuousCorner(target));
  });
  const cornerClassObserver = new MutationObserver((mutations) => {
    mutations.forEach(({ target }) => applyAppleContinuousCorner(target));
  });
  panels.forEach((panel) => {
    cornerResizeObserver.observe(panel);
    cornerClassObserver.observe(panel, { attributes: true, attributeFilter: ["class"] });
    panel.addEventListener("transitionend", (event) => {
      if (event.target !== panel || !event.propertyName.includes("radius")) return;
      applyAppleContinuousCorner(panel);
    });
    applyAppleContinuousCorner(panel);
  });
}
if (panels.length && supportsUrlFilter) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('glass-defs');
  document.body.appendChild(svg);

  const cache = new WeakMap();   // panel -> 对应的 filter 状态
  const pending = new Set();
  let seq = 0;
  let timer = 0;

  function buildMap(w, h, radius) {
    const scaleDown = Math.min(1, MAP_MAX_SIDE / Math.max(w, h));
    const mw = Math.max(4, Math.round(w * scaleDown));
    const mh = Math.max(4, Math.round(h * scaleDown));
    const canvas = document.createElement('canvas');
    canvas.width = mw;
    canvas.height = mh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const image = ctx.createImageData(mw, mh);
    const data = image.data;
    const cx = w / 2;
    const cy = h / 2;
    const edge = clamp(Math.min(w, h) * EDGE_RATIO, EDGE_MIN, EDGE_MAX);
    const raw = new Float32Array(mw * mh * 2);
    let max = 0;

    for (let y = 0; y < mh; y++) {
      const py = (y + 0.5) * h / mh;
      for (let x = 0; x < mw; x++) {
        const px = (x + 0.5) * w / mw;
        const ox = px - cx;
        const oy = py - cy;
        const d = squircleRectSDF(ox, oy, w / 2, h / 2, radius);
        // 边缘 1，向内衰减到 0
        const fall = smoothstep(0, 1, clamp(1 + d / edge, 0, 1));
        let dx = 0;
        let dy = 0;
        if (fall > 0.0005) {
          // 参考 shuding 的做法：边缘样本往中心缩放，像透镜一样放大
          const scaled = 1 - STRENGTH * fall;
          dx = (scaled - 1) * ox;
          dy = (scaled - 1) * oy;

          // liquid-diamond 的边缘鼓包：再给边缘一点向内的位移，做出玻璃厚度
          const bulge = smoothstep(0, 1, clamp(1 + d / BULGE_RANGE, 0, 1));
          if (bulge > 0.0005) {
            const len = Math.hypot(ox, oy) || 1;
            dx += (-ox / len) * BULGE_SHIFT * bulge;
            dy += (-oy / len) * BULGE_SHIFT * bulge;
          }

          // 平滑限制最大位移，避免大面板边缘被拉出硬折角
          dx = softClamp(dx, MAX_SHIFT);
          dy = softClamp(dy, MAX_SHIFT);
          max = Math.max(max, Math.abs(dx), Math.abs(dy));
        }
        const i = (y * mw + x) * 2;
        raw[i] = dx;
        raw[i + 1] = dy;
      }
    }

    if (max < 0.5) return null;

    // 位移已经过 softClamp，直接按最大值映射到 0~1
    const filterScale = max * 2;
    let i = 0;
    for (let p = 0; p < data.length; p += 4) {
      data[p] = Math.round((raw[i] / filterScale + 0.5) * 255);
      data[p + 1] = Math.round((raw[i + 1] / filterScale + 0.5) * 255);
      data[p + 2] = 0;
      data[p + 3] = 255;
      i += 2;
    }
    ctx.putImageData(image, 0, 0);
    return { url: canvas.toDataURL('image/png'), scale: filterScale };
  }

  function ensureFilter(panel) {
    let state = cache.get(panel);
    if (state) return state;

    const id = `lg-glass-${++seq}`;
    const filter = document.createElementNS(SVG_NS, 'filter');
    filter.setAttribute('id', id);
    filter.setAttribute('filterUnits', 'userSpaceOnUse');
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    filter.setAttribute('x', '0');
    filter.setAttribute('y', '0');

    const feImage = document.createElementNS(SVG_NS, 'feImage');
    feImage.setAttribute('result', 'map');
    feImage.setAttribute('preserveAspectRatio', 'none');

    // 贴图是低分辨率放大的，轻微模糊一下让折射过渡更顺滑
    const feSmooth = document.createElementNS(SVG_NS, 'feGaussianBlur');
    feSmooth.setAttribute('in', 'map');
    feSmooth.setAttribute('stdDeviation', '0.9');
    feSmooth.setAttribute('result', 'soft-map');

    filter.appendChild(feImage);
    filter.appendChild(feSmooth);

    // 拆出 R / G / B 三个通道，各自用略有差异的折射强度，合起来就是色散
    const channels = [
      { key: 'r', matrix: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0' },
      { key: 'g', matrix: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0' },
      { key: 'b', matrix: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' },
    ];
    const displaced = {};

    channels.forEach((channel) => {
      const matrix = document.createElementNS(SVG_NS, 'feColorMatrix');
      matrix.setAttribute('in', 'SourceGraphic');
      matrix.setAttribute('type', 'matrix');
      matrix.setAttribute('values', channel.matrix);
      matrix.setAttribute('result', `ch-${channel.key}`);

      const displacement = document.createElementNS(SVG_NS, 'feDisplacementMap');
      displacement.setAttribute('in', `ch-${channel.key}`);
      displacement.setAttribute('in2', 'soft-map');
      displacement.setAttribute('xChannelSelector', 'R');
      displacement.setAttribute('yChannelSelector', 'G');
      displacement.setAttribute('result', `disp-${channel.key}`);

      filter.appendChild(matrix);
      filter.appendChild(displacement);
      displaced[channel.key] = displacement;
    });

    // 三个通道各自只保留一个颜色分量，screen 叠加回去
    const blendRG = document.createElementNS(SVG_NS, 'feBlend');
    blendRG.setAttribute('mode', 'screen');
    blendRG.setAttribute('in', 'disp-r');
    blendRG.setAttribute('in2', 'disp-g');
    blendRG.setAttribute('result', 'disp-rg');

    const blendRGB = document.createElementNS(SVG_NS, 'feBlend');
    blendRGB.setAttribute('mode', 'screen');
    blendRGB.setAttribute('in', 'disp-rg');
    blendRGB.setAttribute('in2', 'disp-b');

    filter.appendChild(blendRG);
    filter.appendChild(blendRGB);
    svg.appendChild(filter);

    state = {
      id,
      panel,
      filter,
      feImage,
      feDispR: displaced.r,
      feDispG: displaced.g,
      feDispB: displaced.b,
      w: 0,
      h: 0,
      radius: -1,
    };
    cache.set(panel, state);
    return state;
  }

  function refresh(panel) {
    if (!panel.classList.contains('glass-mode')) return;
    // 默认不做折射，只有打开「折射与色散」才生成/使用贴图
    if (!document.body.classList.contains('refraction-on')) return;
    const w = Math.round(panel.clientWidth);
    const h = Math.round(panel.clientHeight);
    if (w < 8 || h < 8) return;

    const state = ensureFilter(panel);

    // 0 也是合法圆角（直角），这里不能用 || 28 把 0 当成“没读到”
    const parsedRadius = parseFloat(getComputedStyle(panel).borderTopLeftRadius);
    const radiusValue = Number.isNaN(parsedRadius) ? 28 : parsedRadius;
    const radius = clamp(radiusValue, 0, Math.min(w, h) / 2);
    if (state.w === w && state.h === h && state.radius === radius) return;

    const map = buildMap(w, h, radius);
    if (!map) return;

    state.filter.setAttribute('width', w);
    state.filter.setAttribute('height', h);
    state.feImage.setAttribute('x', '0');
    state.feImage.setAttribute('y', '0');
    state.feImage.setAttribute('width', w);
    state.feImage.setAttribute('height', h);
    state.feImage.setAttribute('href', map.url);
    state.feImage.setAttributeNS(XLINK_NS, 'xlink:href', map.url);

    // R / G / B 用略有差异的 scale，形成边缘色散
    state.feDispR.setAttribute('scale', (map.scale * (1 + DISPERSION)).toFixed(3));
    state.feDispG.setAttribute('scale', map.scale.toFixed(3));
    state.feDispB.setAttribute('scale', (map.scale * (1 - DISPERSION)).toFixed(3));

    state.w = w;
    state.h = h;
    state.radius = radius;

    // 贴图生成成功后才切到折射滤镜；失败时保持 CSS 里的模糊回退
    panel.style.setProperty('--glass-filter', `url(#${state.id})`);
  }

  function schedule(panel) {
    pending.add(panel);
    clearTimeout(timer);
    timer = setTimeout(() => {
      pending.forEach((p) => refresh(p));
      pending.clear();
    }, 120);
  }

  const resizeObserver = new ResizeObserver((entries) => {
    entries.forEach((entry) => schedule(entry.target));
  });
  const classObserver = new MutationObserver((mutations) => {
    mutations.forEach((m) => {
      if (m.target.classList.contains('glass-mode')) schedule(m.target);
    });
  });

  // 打开「折射与色散」开关时，给所有玻璃面板补生成贴图
  const bodyObserver = new MutationObserver(() => {
    if (!document.body.classList.contains('refraction-on')) return;
    panels.forEach((panel) => {
      if (panel.classList.contains('glass-mode')) schedule(panel);
    });
  });
  bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  panels.forEach((panel) => {
    resizeObserver.observe(panel);
    classObserver.observe(panel, { attributes: true, attributeFilter: ['class'] });
    if (panel.classList.contains('glass-mode')) schedule(panel);
  });

  // 等首屏布局稳定后再生成第一版
  requestAnimationFrame(() => {
    panels.forEach((panel) => {
      if (panel.classList.contains('glass-mode')) schedule(panel);
    });
  });
}
