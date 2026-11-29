import { loadState, buyItem, claimDaily } from './store.js';
import { products as baseProducts } from './products.js';
import { getDailyProducts } from './market.js';
import { dragGlow, shakeScreen, dropParticles } from './fx.js';

const shopEl = document.getElementById('shop');
const coinsEl = document.getElementById('coins');

function render() {
  const state = loadState();
  coinsEl.textContent = state.coins;
  
  const products = getDailyProducts(baseProducts);
  
  shopEl.innerHTML = '';
  products.forEach(p => {
    const owned = state.owned.includes(p.id);
    
    let stockDisplay = '';
    let isSoldOut = false;
    let currentStock = -1;
    
    if (p.stock !== undefined && p.stock !== -1) {
      currentStock = state.inventory[p.id] !== undefined ? state.inventory[p.id] : p.stock;
      stockDisplay = currentStock;
      if (currentStock <= 0) isSoldOut = true;
    }

    const box = document.createElement('div');
    // quality-1 普通(蓝) / quality-2 稀有(黄) / quality-3 史诗(紫)，样式见 css/achievement.css
    box.className = `mp-icon quality-${p.quality || 1}`;
    
    let btnClass = 'btn-primary';
    let btnText = p.name;
    let isDisabled = false;

    if (owned) {
      btnClass = 'btn';
      btnText = '已拥有';
      isDisabled = true;
    } else if (isSoldOut) {
      btnClass = 'btn';
      btnText = '已售罄';
      isDisabled = true;
    }
    
    let badgeHTML = '';
    if (p.stock !== undefined && p.stock !== -1) {
      badgeHTML = `<div class="stock-badge ${isSoldOut ? 'sold-out' : ''}">${currentStock}</div>`;
    }

    let priceHTML = '';
    if (!owned) {
      let trendIcon = '';
      let trendClass = 'bg-same'; 
      if (p.trend === 'up') {
        trendIcon = ' ↑';
        trendClass = 'bg-up'; 
      } else if (p.trend === 'down') {
        trendIcon = ' ↓';
        trendClass = 'bg-down'; 
      }
      priceHTML = `<div class="price-box ${trendClass}"><span>${p.currentPrice} 币${trendIcon}</span></div>`;
    }

    box.innerHTML = `
      <div class="mp-icon-img">
        <img src="${p.image}" alt="${p.name}" onerror="this.src='images/Minecoins.png'">
      </div>
      ${badgeHTML}
      ${priceHTML}
      <button class="${btnClass} mp-icon-link" data-id="${p.id}" ${isDisabled ? 'disabled' : ''}>
        ${btnText}
      </button>
    `;
    shopEl.appendChild(box);
  });
  
  shopEl.querySelectorAll('button[data-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = products.find(x => x.id === btn.dataset.id);
      if (p) handleBuy(p);
    });
  });
}

function handleBuy(p) {
  const res = buyItem(p.id, p.currentPrice, p.stock);
  
  if (!res.ok) {
    if (res.reason === 'coins') alert('金币不足！');
    if (res.reason === 'out_of_stock') alert('手慢了，该商品已售罄！');
    return;
  }
  
  // 触发特效与成就（js/fx.js、js/achievement.js 各自监听这个事件）
  const btn = document.querySelector(`button[data-id="${p.id}"]`);
  window.dispatchEvent(new CustomEvent('itemPurchased', { 
    detail: {
      price: p.currentPrice,
      element: btn || document.body,
      id: p.id,
      name: p.name,
      image: p.image,
      quality: p.quality || 1,
      achievement: p.achievement,
    } 
  }));

  render();
}

// ========== 主题切换 ==========
const themeToggle = document.getElementById('themeToggle');
if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark');
}
let activeTransition = null;
if (themeToggle) {
  themeToggle.addEventListener('click', (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    if (!document.startViewTransition) {
      document.body.classList.toggle('dark');
      localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
      return;
    }
    if (activeTransition) activeTransition.skipTransition();
    activeTransition = document.startViewTransition(() => {
      document.body.classList.toggle('dark');
      localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
    });
    activeTransition.ready.then(() => {
      document.documentElement.style.setProperty('--click-x', `${x}px`);
      document.documentElement.style.setProperty('--click-y', `${y}px`);
    });
    activeTransition.finished.then(() => { activeTransition = null; });
  });
}

// ========== 每日签到 ==========
const dailyBtn = document.getElementById('dailyBtn');
const dailyPanel = document.getElementById('dailyPanel');
const dailyProgress = document.getElementById('dailyProgress');
if (dailyBtn && dailyPanel) {
  dailyBtn.addEventListener('click', () => {
    const res = claimDaily();
    if (res.ok) {
      dailyBtn.disabled = true;
      dailyBtn.style.opacity = '0';
      dailyBtn.style.pointerEvents = 'none';
      dailyProgress.classList.add('fill');
      dailyPanel.classList.add('success');
      dailyProgress.addEventListener('animationend', () => {
        setTimeout(() => {
          dailyPanel.classList.add('collapsed');
          render();
          setTimeout(() => { dailyPanel.style.display = 'none'; }, 400);
        }, 200);
      }, { once: true });
    } else {
      alert('今天已经签到过啦，明天再来吧！');
      dailyPanel.classList.add('collapsed');
      setTimeout(() => dailyPanel.style.display = 'none', 400);
    }
  });
}

// ========== 调试面板改数据后重渲染 ==========
// （重置数据的长按逻辑已经搬进 js/debug.js，这里有改动就重新渲染一次）
window.addEventListener('dataChanged', () => render());

// ========== 面板拖拽排序 ==========
function initSortablePanels() {
  const container = document.getElementById('sortableContainer');
  if (container && window.Sortable) {
    new Sortable(container, {
      animation: 250,
      easing: "cubic-bezier(0.25, 1, 0.5, 1)",
      handle: '.panel',
      draggable: '.panel',
      filter: 'button, a, input, label',
      preventOnFilter: false,
      delay: 400,              
      delayOnTouchOnly: false, 
      forceFallback: true,
      fallbackClass: 'sortable-drag',
      fallbackOnBody: true,
      ghostClass: 'sortable-ghost',
      onChoose: function (evt) { evt.item.classList.add('charging'); },
      onUnchoose: function (evt) { evt.item.classList.remove('charging', 'dragging-active'); },
      onStart: function (evt) {
        evt.item.classList.remove('charging'); 
        evt.item.classList.add('dragging-active'); 
        void evt.item.offsetWidth; 
        dragGlow(evt.item); // 拖起光效
      },
      onEnd: function (evt) {
        const panelIds = Array.from(container.querySelectorAll('.panel')).map(p => p.id).filter(id => id);
        localStorage.setItem('panelOrder', JSON.stringify(panelIds));
        dropParticles(evt && evt.originalEvent, 28); // 放置完成：手指处掉落粒子，落到屏幕底部
        shakeScreen(); // 落地震动
      }
    });
    const savedOrder = JSON.parse(localStorage.getItem('panelOrder'));
    if (savedOrder && savedOrder.length > 0) {
      savedOrder.forEach(id => {
        const el = document.getElementById(id);
        if (el) container.appendChild(el);
      });
    }
  }
}

// ========== 初始化 ==========
render();
setTimeout(() => { initSortablePanels(); }, 100);