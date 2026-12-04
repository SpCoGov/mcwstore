// quality 品质：1 = 普通（蓝）/ 2 = 稀有（黄）/ 3 = 史诗（紫）
// 史诗品质会触发成就弹窗 + 特效音，并在商店里显示紫色动态光效
export const products = [
  { 
    id: 'p1', 
    name: '麦泽的玩偶', 
    price: 500,  
    sellPrice: 460,
    stock: -1, //无限
    quality: 3,
    achievement: '抱着玩偶入睡',
    desc: '一个麦泽的玩偶，很多人喜欢。',
    image: 'https://zh.minecraft.wiki/images/Kiko_Doll.png?57cef&format=original'
  },
  { 
    id: 'p2', 
    name: '舒服的坐垫', 
    price: 60, 
    sellPrice: 55,
    stock: 20,  // 限量 3 个
    quality: 2,
    desc: '舒服的坐垫，看起来怎么方方的…', 
    image: 'https://zh.minecraft.wiki/images/Lime_Cushion_%28S%29_JE1.png?3d83b&format=original' 
  },
  { 
    id: 'p3', 
    name: '鸡骑士帽', 
    price: 300, 
    sellPrice: 280,
    stock: 10,
    quality: 3,
    achievement: 'Chicken Jockey！',
    desc: '很酷的帽子，带上后会变身鸡骑士。', 
    image: 'https://zh.minecraft.wiki/images/MCC_Chicken_Jockey_Hat.png?3fe0d&format=original' 
  },
    { 
    id: 'p4', 
    name: '爆米花', 
    price: 20, 
    sellPrice: 20,
    stock: 100,
    quality: 1,
    achievement: 'Chicken Jockey！',
    desc: '美味的爆米花，为什么就和看电影绑定在一起呢？', 
    image: 'https://zh.minecraft.wiki/images/MCC_Popcorn.png?ab2d3&format=original' 
  },
    { 
    id: 'p5', 
    name: '无尽能源', 
    price: 100, 
    sellPrice: 90,
    stock: 100,
    quality: 2,
    achievement: '无尽能源',
    desc: '红石块，哪来的能量呢。', 
    image: 'https://zh.minecraft.wiki/images/Block_of_Redstone_JE4_BE2.png?8bf77&format=original' 
  },
  { 
    id: 'p6', 
    name: '工作台', 
    price: 100, 
    sellPrice: 90,
    stock: 100,
    quality: 2,
    achievement: '彩虹方糖',
    desc: '来自神秘世界的工作台，吃起来是不是甜的呢…', 
    image: 'https://zh.minecraft.wiki/images/Mccn_%E6%96%B9%E5%9D%97%E7%9A%AE%E8%82%A4_%E5%BD%A9%E8%99%B9%E6%96%B9%E7%B3%96.png?53351&format=original' 
  },
   { 
    id: 'p7', 
    name: 'txt的钻石块', 
    price: 900, 
    sellPrice: 90,
    stock: 100,
    quality: 3,
    achievement: '！？等轴？！',
    desc: 'txt千辛万苦渲染出的钻石块，你居然买了它！', 
    image: 'https://zh.minecraft.wiki/images/Block_of_Diamond_JE5_BE3.png?5b4dc&format=original' 
  },
];
