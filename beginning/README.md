# Beginning 模块 - 背景故事系统

## 概述

这是一个**完全独立、可插拔**的游戏背景故事模块，用于在主游戏开始前让玩家体验从出生到考上浙大的人生历程。

## 特性

- ✅ **完全独立**: 所有代码在 `beginning/` 目录，删除目录即可移除
- ✅ **低耦合**: 仅通过 `postMessage` 和 `localStorage` 与主游戏通信
- ✅ **可配置**: 通过 `config.json` 启用/禁用
- ✅ **可跳过**: 玩家可以跳过背景故事使用默认设定
- ✅ **自动保存**: 完成后的初始状态会保存，下次直接使用

## 目录结构

```
beginning/
├── README.md               # 本文档
├── beginning.html          # 独立 HTML 入口
├── beginning.css           # 独立样式（玻璃拟态风格）
├── beginning.js            # 核心逻辑（约 800 行）
├── data/
│   ├── stages.json         # 5 个阶段配置
│   └── events/
│       ├── birth.json      # 出生事件
│       ├── childhood.json  # 童年事件
│       ├── middle.json     # 初中事件
│       ├── high.json       # 高中事件
│       └── gaokao.json     # 高考事件
└── pictures/               # 背景图片和场景图片
    ├── bg_birth.jpg
    ├── bg_childhood.jpg
    ├── bg_middle.jpg
    ├── bg_high.jpg
    ├── bg_gaokao.jpg
    ├── event_birth.jpg
    ├── event_childhood.jpg
    ├── event_middle.jpg
    ├── event_high.jpg
    └── event_gaokao.jpg
```

## 工作流程

1. **检查配置**: 主游戏检查 `config.json` 的 `enableBeginning` 字段
2. **加载模块**: 如果启用，通过 iframe 加载 `beginning.html`
3. **玩家选择**: 玩家经历 5 个阶段，每个阶段做出选择
4. **生成初始状态**: 根据选择生成包含属性、特质、背景故事的初始状态
5. **传递状态**: 通过 `postMessage` 将初始状态传递给主游戏
6. **保存状态**: 主游戏保存初始状态到 `localStorage`
7. **应用状态**: 主游戏应用初始状态并开始游戏

## 数据格式

### 初始状态对象

```javascript
{
  stats: {
    hair: 80,        // 发量 (0-100)
    body: 70,        // 身体 (0-100)
    gpa: 3.5,        // 绩点 (0.0-5.0)
    happiness: 75,   // 快乐 (0-100)
    network: 60,     // 人脉 (0-100)
    money: 1500      // 金钱 (>=0)
  },
  traits: ["勤奋", "节俭"],  // 特质列表
  backstory: [               // 背景故事（选择历史）
    {
      stage: "birth",
      event: "birth_family",
      choice: "rural",
      text: "小镇青年"
    },
    // ...
  ],
  timestamp: 1234567890       // 完成时间戳
}
```

## 启用/禁用

### 启用 (默认)

```json
// config.json
{
  "enableBeginning": true,
  "beginningPath": "beginning/beginning.html"
}
```

### 禁用

```json
// config.json
{
  "enableBeginning": false
}
```

或者直接删除 `config.json` 文件。

## 重置

如果想让玩家重新体验背景故事：

1. **手动重置**: 清除浏览器的 `localStorage`
   ```javascript
   localStorage.removeItem('zju_initial_state');
   localStorage.removeItem('zju_beginning_history');
   ```

2. **代码重置**: 设置配置
   ```json
   {
     "enableBeginning": true,
     "forceResetBeginning": true
   }
   ```

## 移除

如果要完全移除 Beginning 模块：

```bash
# 1. 删除 beginning 目录
rm -rf beginning/

# 2. 删除或修改 config.json
echo '{"enableBeginning": false}' > config.json

# 3. 从 index.html 中移除集成代码（可选，代码已做兼容处理）
# 搜索 "Beginning 模块" 相关注释并删除对应代码块

# 4. 从 app.py 中移除 /beginning 路由（可选）
# 删除 serve_beginning 函数

# 5. 从 js/app.js 中移除 applyInitialState 方法（可选）
# 代码已做兼容处理，保留不影响
```

## 内容扩展

### 添加新的阶段

1. 在 `data/stages.json` 中添加新阶段
2. 在 `data/events/` 创建对应的事件文件
3. 准备背景图片和场景图片

### 修改现有事件

编辑 `data/events/*.json` 文件，格式如下：

```json
{
  "events": [
    {
      "id": "unique_id",
      "title": "事件标题",
      "text": "事件描述",
      "image": "event_image.jpg",
      "choices": [
        {
          "id": "choice_id",
          "text": "选项标题",
          "description": "选项详细描述",
          "hint": "提示信息",
          "effects": {
            "traits": ["特质1", "特质2"],
            "stats": {
              "hair": -10,
              "body": 5,
              "gpa": 0.2,
              "happiness": -5,
              "network": 10,
              "money": 500
            }
          },
          "result": "选择后的结果描述"
        }
      ]
    }
  ]
}
```

## 样式定制

编辑 `beginning.css` 文件，主要 CSS 变量：

```css
:root {
    --color-primary: #1976d2;      /* 主色调 */
    --color-secondary: #424242;     /* 次要色 */
    --color-accent: #ff9800;        /* 强调色 */
    --color-success: #4caf50;       /* 成功/正面 */
    --color-danger: #f44336;        /* 危险/负面 */
    --glass-bg: rgba(255, 255, 255, 0.1);       /* 玻璃背景 */
    --glass-border: rgba(255, 255, 255, 0.2);   /* 玻璃边框 */
    --glass-shadow: rgba(0, 0, 0, 0.3);         /* 玻璃阴影 */
}
```

## API

### BeginningSystem (全局对象)

```javascript
// 启动背景故事系统
BeginningSystem.start(callback);

// 跳过背景故事
BeginningSystem.skip();

// 重置历史记录
BeginningSystem.reset();

// 手动完成（传入自定义初始状态）
BeginningSystem.complete(initialState);
```

### 事件监听

主游戏监听完成事件：

```javascript
window.addEventListener('message', (event) => {
  if (event.data.type === 'BEGINNING_COMPLETE') {
    const initialState = event.data.initialState;
    // 处理初始状态
  }
});
```

## 常见问题

### Q: 图片加载失败怎么办？
A: 确保图片文件存在于 `beginning/pictures/` 目录，并且文件名与 JSON 配置中的一致。如果图片缺失，事件仍可正常显示，只是不显示图片。

### Q: 如何测试 Beginning 模块？
A: 可以直接访问 `http://localhost:7860/beginning/beginning.html` 独立测试模块。

### Q: 如何在不同浏览器间共享进度？
A: Beginning 模块使用 `localStorage` 保存进度，无法跨浏览器共享。如需跨设备，需实现云端存档功能（不在当前模块范围内）。

### Q: 初始状态对主游戏有什么影响？
A: 初始状态会影响：
- 游戏开局的六维属性数值
- 特质可能影响事件权重（需主游戏支持）
- 背景故事会记录在游戏日志中（可选）

## 许可

本模块是 ZJU Simulator 项目的一部分，遵循项目整体的许可协议。

## 贡献

欢迎贡献更多的背景故事事件和选项！请确保：
- 内容积极向上，符合教育背景
- 选项平衡，不要有绝对的"最优解"
- 文本生动有趣，避免说教
- 数值变化合理，不要过于极端

## 联系

如有问题或建议，请在项目主仓库提 Issue。
