// 获取今天的日期字符串
function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

// 种子 = 日期 + 盐。盐由调试面板的「刷新随机价格」更换，
// 这样同一天也能重新生成一整套新价格。
function getSeedKey() {
  return `${getTodayKey()}|${localStorage.getItem('marketSalt') || '0'}`;
}

// 使用种子做伪随机 保证同一次缓存内所有商品的价格浮动固定
function seededRandom(seedStr) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = Math.imul(31, hash) + seedStr.charCodeAt(i) | 0;
  }
  return function() {
    hash = Math.imul(48271, hash) % 2147483647;
    return (hash & 2147483647) / 2147483647;
  };
}

// 调试用：换一个随机盐并丢掉旧缓存，下一次 getDailyProducts 立即生成新价格
export function refreshMarket() {
  localStorage.setItem('marketSalt', String(Date.now()));
  localStorage.removeItem('marketData');
}

// 获取今天带有波动价格的商品列表
export function getDailyProducts(products) {
  const seed = getSeedKey();
  
  // 检查本地是否有当前种子的价格缓存
  let savedMarket = JSON.parse(localStorage.getItem('marketData') || 'null');
  
  if (!savedMarket || savedMarket.seed !== seed || !savedMarket.prices) {
    // 新的一天或换过盐：重新生成价格
    const random = seededRandom(seed);
    const newPrices = {};
    
    products.forEach(p => {
      // 生成 -20% 到 +20% 的浮动率 (0.8 ~ 1.2)
      const fluctuation = 0.8 + (random() * 0.4);
      const newPrice = Math.max(1, Math.floor(p.price * fluctuation)); // 最低 1 金币
      newPrices[p.id] = {
        currentPrice: newPrice,
        trend: newPrice > p.price ? 'up' : (newPrice < p.price ? 'down' : 'same')
      };
    });
    
    savedMarket = { date: getTodayKey(), seed, prices: newPrices };
    localStorage.setItem('marketData', JSON.stringify(savedMarket));
  }
  
  // 将当前价格合并到商品列表里返回
  return products.map(p => {
    const marketInfo = savedMarket.prices[p.id] || { currentPrice: p.price, trend: 'same' };
    return {
      ...p,
      currentPrice: marketInfo.currentPrice,
      trend: marketInfo.trend
    };
  });
}
