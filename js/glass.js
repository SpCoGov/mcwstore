//  液态玻璃开关逻辑
const glassToggle = document.getElementById('glassToggle');

if (glassToggle) {
  const toggleEl = glassToggle.nextElementSibling;
  
  // 初始化滑块位置
  let currentPos = glassToggle.checked ? 30 : 0;
  toggleEl.style.setProperty('--pos', currentPos + 'px');
  
  let timer = null;
  
  glassToggle.addEventListener('change', () => {
    const target = glassToggle.checked ? 30 : 0;
    
    // 切换所有面板的类名
    
    const panels = document.querySelectorAll('.panel');
    if (glassToggle.checked) {
      panels.forEach(p => p.classList.add('glass-mode'));
    } else {
      panels.forEach(p => p.classList.remove('glass-mode'));
    }
    
    // 像素滑块动画 (复用你之前的步进逻辑)
    if (timer) clearInterval(timer);
    
    const dir = target > currentPos ? 1 : -1;
    const remaining = Math.abs(target - currentPos);
    
    let steps;
    if (remaining === 30) {
      steps = [1, 14, 15];
    } else {
      const scale = remaining / 30;
      steps = [1, 14, 15].map(s => Math.max(1, Math.round(s * scale)));
      let sum = steps.reduce((a, b) => a + b, 0);
      let diff = remaining - sum;
      let i = 0;
      while (diff !== 0) {
        if (diff > 0) { steps[i % 3]++; diff--; }
        else { steps[i % 3]--; diff++; }
        i++;
      }
    }
    
    steps.push(2, -2, 1, -1);
    
    let i = 0;
    timer = setInterval(() => {
      if (i >= steps.length) {
        clearInterval(timer);
        timer = null;
        currentPos = target;
        return;
      }
      currentPos += steps[i] * dir;
      if (i === steps.length - 1) currentPos = target;
      toggleEl.style.setProperty('--pos', currentPos + 'px');
      i++;
    }, 50);
  });
}