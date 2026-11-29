const KEY = 'shopState';

export function loadState() {
  let state = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (!state) {
    state = { coins: 500, owned: [], lastClaim: null, inventory: {} }; // 新增 inventory 记录剩余库存
    saveState(state);
  }
  // 兼容老数据
  if (!state.inventory) state.inventory = {};
  return state;
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function buyItem(id, price, maxStock) {
  const state = loadState();
  if (state.owned.includes(id)) return { ok: false, reason: 'owned' };
  if (state.coins < price) return { ok: false, reason: 'coins' };
  
  // 库存判断（如果不是无限库存 -1）
  if (maxStock !== -1 && maxStock !== undefined) {
    const currentStock = state.inventory[id] !== undefined ? state.inventory[id] : maxStock;
    if (currentStock <= 0) return { ok: false, reason: 'out_of_stock' };
    state.inventory[id] = currentStock - 1; // 扣除库存
  }
  
  state.coins -= price;
  state.owned.push(id);
  saveState(state);
  return { ok: true, state };
}

export function sellItem(id, sellPrice, maxStock) {
  const state = loadState();
  const index = state.owned.indexOf(id);
  
  if (index === -1) return { ok: false, reason: 'not_owned' };
  
  state.owned.splice(index, 1);
  state.coins += sellPrice;
  
  // 恢复库存
  if (maxStock !== -1 && maxStock !== undefined) {
    const currentStock = state.inventory[id] !== undefined ? state.inventory[id] : maxStock;
    state.inventory[id] = currentStock + 1;
  }
  
  saveState(state);
  return { ok: true, state, sellPrice };
}

export function claimDaily() {
  const state = loadState();
  const today = new Date().toDateString();
  if (state.lastClaim === today) return { ok: false, reason: 'already' };
  state.coins += 100;
  state.lastClaim = today;
  saveState(state);
  return { ok: true, state };
}