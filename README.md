---
license: Apache License 2.0
tags:
- modelscope
- studio
- game
- simulation
- zju
sdk: docker
python_version: 3.10
app_file: app.py
---

# 浙大模拟器 | ZJU Simulator

**大学四年生存挑战** - 体验浙大紫金港校区的真实生活

## 游戏简介

**"能毕业就是胜利"** - 一个以浙江大学紫金港校区为背景的生存模拟游戏

作为浙大新生，你需要在 160 周（4年）内平衡学业、健康、心理和社交，最终顺利毕业。每一个选择都会影响你的命运！

## 游戏特色

### 背景故事系统
从出生开始塑造你的角色：
- **出生 (2006)** - 选择你的家庭背景
- **童年 (2012)** - 小学时光的成长经历
- **初中 (2018)** - 青春期的抉择
- **高中 (2021-2024)** - 高考冲刺
- **高考 (2024.6)** - 命运的转折点

你的过去决定你的起点属性和特质！

### 六大生存属性

| 属性 | 范围 | 死亡条件 |
|-----|------|---------|
| 发量 | 0-100% | 秃顶退学 |
| 身体 | 0-100% | 体测挂科 |
| 绩点 | 0.0-5.0 | 连续低GPA退学 |
| 快乐 | 0-100% | 精神崩溃 |
| 人脉 | 0-100% | 社死退学 |
| 金钱 | 0-∞ | 饿死 |

### 真实校园地图
基于 OpenStreetMap 数据的紫金港校区地图：
- 图书馆、食堂、教学楼、宿舍、体育馆、实验室、启真湖
- 分层地图渲染，支持建筑/道路/水域等多图层
- GTA 风格地点标记

### AI 动态事件
使用 ModelScope Qwen3 大模型实时生成：
- 根据当前状态生成个性化事件
- 丰富的校园生活场景
- 100+ 预设事件 + AI 生成

### 学期目标系统
每学期选择不同目标，完成后获得奖励：
- 学霸之路、社交达人、健身狂魔
- 自定义目标挑战

### NPC 系统
校园中的各类人物：
- 室友、同学、老师、学长学姐
- NPC 交互影响属性和剧情

### 多种结局
- 顺利毕业
- 各种花式退学
- 隐藏特殊结局

## 玩法

1. **输入名字** - 开始你的浙大之旅
2. **经历背景故事** - 塑造你的初始属性
3. **每周选择** - 面对各种校园事件做出决策
4. **管理属性** - 保持六大属性不归零
5. **完成目标** - 达成学期目标获得奖励
6. **坚持 160 周** - 成功毕业！

## 本地运行

```bash
# 安装依赖
pip install -r requirements.txt

# 配置 AI (可选)
cp .env.example .env
# 编辑 .env 填入 ModelScope API Key

# 启动服务
python app.py
# 或使用启动脚本
./run.sh

# 访问 http://localhost:7860
```

## 技术栈

- **后端**: Flask + Python
- **前端**: 原生 JS + CSS (玻璃拟态主题)
- **地图**: Leaflet.js + GeoJSON
- **AI**: ModelScope Qwen3-235B API

## 项目结构

```
zju-simulator/
├── app.py                  # Flask 后端入口
├── index.html              # 游戏主页面
├── config.json             # 游戏配置
├── beginning/              # 背景故事模块
│   ├── beginning.html/js/css
│   └── data/events/        # 背景故事事件
├── js/
│   ├── core/               # 核心系统
│   │   ├── GameCore.js     # 游戏核心
│   │   ├── EventSystem.js  # 事件系统
│   │   ├── TimeSystem.js   # 时间系统
│   │   ├── AIClient.js     # AI 客户端
│   │   ├── NPCSystem.js    # NPC 系统
│   │   ├── EndingSystem.js # 结局系统
│   │   └── SemesterGoalSystem.js
│   ├── ui/                 # UI 组件
│   │   ├── UIManager.js    # UI 管理器
│   │   ├── MapRenderer.js  # 地图渲染
│   │   ├── EventUI.js      # 事件 UI
│   │   └── ...
│   ├── map/                # 地图模块
│   │   └── LayeredMapRenderer.js
│   └── config/             # 前端配置
├── css/                    # 样式文件
├── data/
│   ├── events/             # 事件配置 (100+事件)
│   ├── semester_goals.json # 学期目标
│   ├── special_endings.json # 特殊结局
│   └── npcs.json           # NPC 数据
├── map/                    # 地图数据
│   ├── zju_campus_complete.json
│   ├── locations.json
│   └── layers_index.json
├── ai/                     # AI 事件生成
│   ├── generator.py        # 事件生成器
│   ├── prompts.py          # 提示词
│   └── validator.py        # 事件验证
├── routes/                 # Flask 路由
└── pictures/               # 图片资源
```

## 致谢

- 浙江大学紫金港校区
- OpenStreetMap 地图数据
- ModelScope AI 平台

---

**能毕业就是胜利！**
