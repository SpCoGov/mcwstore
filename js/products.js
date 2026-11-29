// quality 品质：1 = 普通（蓝）/ 2 = 稀有（黄）/ 3 = 史诗（紫）
// 史诗品质会触发成就弹窗 + 特效音，并在商店里显示紫色动态光效
export const products = [
  { 
    id: 'p1', 
    name: '麦泽的玩偶', 
    price: 50,  
    sellPrice: 30,
    stock: -1, //无限
    quality: 3,
    achievement: '抱着玩偶入睡',
    desc: '一个麦泽的玩偶，很多人会喜欢的。',
    image: 'https://zh.minecraft.wiki/images/Kiko_Doll.png?57cef&format=original'
  },
  { 
    id: 'p2', 
    name: '虚拟帽子', 
    price: 120, 
    sellPrice: 50,
    stock: 3,  // 限量 3 个
    quality: 2,
    desc: '戴上它，没人看得见。', 
    image: 'images/hat.png' 
  },
  { 
    id: 'p3', 
    name: '传说称号', 
    price: 400, 
    sellPrice: 300,
    stock: 1,  // 全服限定 1 个！
    quality: 3,
    achievement: '传说的开端',
    desc: '只是文字，但很酷。', 
    image: 'images/title.png' 
  },
];
