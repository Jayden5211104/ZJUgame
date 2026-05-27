# Beginning 模块测试文档

## 测试环境

- Python 3.x
- Flask 服务器运行在 http://localhost:7860
- 现代浏览器（Chrome, Firefox, Safari, Edge）

## 测试清单

### 1. 独立性测试

#### 测试目的
验证 Beginning 模块可以完全独立运行，删除后不影响主游戏。

#### 测试步骤

**测试 1.1: 禁用 Beginning 模块**
```bash
# 修改 config.json
echo '{"enableBeginning": false}' > config.json

# 启动服务器
python app.py

# 访问 http://localhost:7860
# 预期结果: 主游戏正常显示开始屏幕，无 Beginning 界面
```

**测试 1.2: 删除 Beginning 目录**
```bash
# 备份 beginning 目录
mv beginning beginning.backup

# 禁用 Beginning
echo '{"enableBeginning": false}' > config.json

# 启动服务器
python app.py

# 访问 http://localhost:7860
# 预期结果: 主游戏正常运行，无报错

# 恢复
mv beginning.backup beginning
```

### 2. 集成测试

#### 测试 2.1: 启用 Beginning 模块

```bash
# 启用 Beginning
echo '{"enableBeginning": true, "beginningPath": "beginning/beginning.html"}' > config.json

# 清除浏览器缓存和 localStorage
# 在浏览器控制台执行:
# localStorage.clear()

# 刷新页面
# 预期结果: 显示 Beginning 模块的第一个阶段
```

#### 测试 2.2: 完成背景故事流程

1. 访问 http://localhost:7860
2. 应该看到"出生 (2006年)"阶段
3. 选择一个选项（例如"小镇青年"）
4. 点击"继续"按钮
5. 重复步骤 2-4，经历所有 5 个阶段：
   - 出生 (2006年)
   - 童年 (2012年)
   - 初中 (2018年)
   - 高中 (2021-2024年)
   - 高考 (2024年6月)
6. 完成后应该看到"恭喜你，被浙江大学录取！"界面
7. 点击"开始游戏"按钮
8. 预期结果: 自动切换到主游戏，属性显示修改后的值

#### 测试 2.3: 状态传递验证

在主游戏界面，打开浏览器控制台，执行：

```javascript
// 检查初始状态是否已保存
const savedState = localStorage.getItem('zju_initial_state');
console.log('保存的初始状态:', JSON.parse(savedState));

// 检查 App 实例的状态
console.log('当前游戏状态:', window.app.gameState);

// 验证特质
console.log('特质:', window.app.gameState.traits);

// 验证背景故事
console.log('背景故事:', window.app.gameState.backstory);
```

预期结果:
- `savedState` 包含完整的初始状态对象
- `gameState` 的属性值已被修改
- `traits` 包含在背景故事中获得的特质
- `backstory` 包含选择历史

### 3. 跳过功能测试

#### 测试 3.1: 跳过背景故事

1. 清除 localStorage: `localStorage.clear()`
2. 刷新页面，进入 Beginning 模块
3. 点击右上角的"跳过 ⏭"按钮
4. 在确认对话框中点击"确定"
5. 预期结果: 直接进入主游戏，使用默认属性值

#### 测试 3.2: 重新开始背景故事

1. 完成一次背景故事
2. 在主游戏中点击"重新开始"
3. 在弹出的对话框中选择"重新开始"
4. 预期结果: localStorage 被清除，重新加载 Beginning 模块

### 4. 缓存测试

#### 测试 4.1: 已完成的背景故事

1. 完成一次背景故事
2. 刷新页面
3. 预期结果:
   - 弹出对话框询问"检测到已完成的背景故事，是否重新开始？"
   - 点击"取消": 直接使用上次结果进入主游戏
   - 点击"确定": 重新开始背景故事

### 5. 兼容性测试

#### 测试 5.1: 浏览器兼容性

在以下浏览器中测试：
- [ ] Chrome (最新版)
- [ ] Firefox (最新版)
- [ ] Safari (最新版)
- [ ] Edge (最新版)

每个浏览器测试：
1. Beginning 模块正常显示
2. 可以完成选择流程
3. 状态正确传递到主游戏

#### 测试 5.2: 响应式设计

在不同屏幕尺寸下测试：
- [ ] 桌面 (1920x1080)
- [ ] 笔记本 (1366x768)
- [ ] 平板 (768x1024)
- [ ] 手机 (375x667)

预期结果: 界面自适应，文字可读，按钮可点击

### 6. 数据验证测试

#### 测试 6.1: 属性边界值

验证初始状态的属性值是否在合理范围内：

```javascript
const state = JSON.parse(localStorage.getItem('zju_initial_state'));
const stats = state.stats;

// 验证范围
console.assert(stats.hair >= 0 && stats.hair <= 100, 'hair 超出范围');
console.assert(stats.body >= 0 && stats.body <= 100, 'body 超出范围');
console.assert(stats.gpa >= 0 && stats.gpa <= 5.0, 'gpa 超出范围');
console.assert(stats.happiness >= 0 && stats.happiness <= 100, 'happiness 超出范围');
console.assert(stats.network >= 0 && stats.network <= 100, 'network 超出范围');
console.assert(stats.money >= 0, 'money 不能为负');
```

#### 测试 6.2: 数据完整性

```javascript
const state = JSON.parse(localStorage.getItem('zju_initial_state'));

// 验证必需字段
console.assert(state.stats !== undefined, 'stats 字段缺失');
console.assert(state.traits !== undefined, 'traits 字段缺失');
console.assert(state.backstory !== undefined, 'backstory 字段缺失');
console.assert(state.timestamp !== undefined, 'timestamp 字段缺失');

// 验证 backstory 长度
console.assert(state.backstory.length === 5, '背景故事数量不正确');
```

### 7. 错误处理测试

#### 测试 7.1: 数据文件缺失

```bash
# 备份 stages.json
mv beginning/data/stages.json beginning/data/stages.json.backup

# 刷新页面
# 预期结果: 显示错误提示，提供跳过选项

# 恢复
mv beginning/data/stages.json.backup beginning/data/stages.json
```

#### 测试 7.2: 图片缺失

图片缺失不应导致功能失败，事件仍应正常显示（只是没有图片）。

### 8. 性能测试

#### 测试 8.1: 加载时间

使用浏览器开发者工具的 Network 面板：
- [ ] Beginning 模块加载时间 < 2 秒
- [ ] 图片加载时间 < 3 秒（取决于图片大小）
- [ ] 阶段切换动画流畅，无卡顿

#### 测试 8.2: 内存占用

使用浏览器开发者工具的 Performance 面板：
- [ ] 完成整个背景故事流程，内存占用 < 50MB
- [ ] 无明显内存泄漏

### 9. 用户体验测试

#### 测试 9.1: 流畅度

- [ ] 阶段切换动画流畅
- [ ] 按钮点击响应及时
- [ ] 结果卡片显示有动画效果
- [ ] 粒子效果（如果启用）正常显示

#### 测试 9.2: 文本可读性

- [ ] 所有文本清晰可读
- [ ] 长文本自动换行
- [ ] 滚动条样式美观
- [ ] 玻璃拟态效果视觉舒适

### 10. 回归测试

#### 测试 10.1: 主游戏功能

启用 Beginning 模块后，验证主游戏功能不受影响：
- [ ] 开始游戏正常
- [ ] 事件触发正常
- [ ] 属性计算正常
- [ ] 游戏结束判定正常
- [ ] 重新开始功能正常

## 测试结果记录

| 测试项 | 结果 | 备注 | 测试人 | 日期 |
|--------|------|------|--------|------|
| 1.1 禁用模块 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 1.2 删除目录 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 2.1 启用模块 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 2.2 完成流程 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 2.3 状态传递 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 3.1 跳过功能 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 3.2 重新开始 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 4.1 缓存机制 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 5.1 浏览器兼容 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 5.2 响应式设计 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 6.1 属性边界 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 6.2 数据完整性 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 7.1 数据缺失处理 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 7.2 图片缺失处理 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 8.1 加载时间 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 8.2 内存占用 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 9.1 流畅度 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 9.2 文本可读性 | ⬜ 通过 / ⬜ 失败 |  |  |  |
| 10.1 主游戏功能 | ⬜ 通过 / ⬜ 失败 |  |  |  |

## 已知问题

记录测试中发现的问题：

1. [问题描述]
   - 严重程度: 高/中/低
   - 复现步骤:
   - 预期行为:
   - 实际行为:
   - 解决方案:

## 测试环境配置

- OS:
- Browser:
- Python Version:
- Flask Version:
- Screen Resolution:

## 附录

### 快速测试脚本

```bash
#!/bin/bash
# quick_test.sh - Beginning 模块快速测试脚本

echo "=== Beginning 模块快速测试 ==="

# 1. 测试配置文件
echo "测试 1: 检查配置文件"
if [ -f config.json ]; then
    echo "✓ config.json 存在"
    cat config.json
else
    echo "✗ config.json 不存在"
fi

# 2. 测试目录结构
echo -e "\n测试 2: 检查目录结构"
if [ -d beginning ]; then
    echo "✓ beginning 目录存在"
    ls -la beginning/
else
    echo "✗ beginning 目录不存在"
fi

# 3. 测试数据文件
echo -e "\n测试 3: 检查数据文件"
for file in beginning/data/stages.json beginning/data/events/*.json; do
    if [ -f "$file" ]; then
        echo "✓ $file"
    else
        echo "✗ $file 缺失"
    fi
done

# 4. 启动服务器
echo -e "\n测试 4: 启动服务器"
python app.py &
SERVER_PID=$!
sleep 3

# 5. 测试 API
echo -e "\n测试 5: 测试 API"
curl -s http://localhost:7860/api/health
echo ""
curl -I http://localhost:7860/beginning/beginning.html 2>&1 | head -1

# 6. 清理
kill $SERVER_PID
echo -e "\n测试完成"
```

### 浏览器控制台测试代码

```javascript
// 完整测试脚本
(function() {
    console.log('=== Beginning 模块测试 ===');

    // 检查模块是否已加载
    if (window.ZJU && window.ZJU.Beginning) {
        console.log('✓ Beginning 模块已加载');
    } else {
        console.log('✗ Beginning 模块未加载');
        return;
    }

    // 检查 localStorage
    const savedState = localStorage.getItem('zju_initial_state');
    if (savedState) {
        console.log('✓ 初始状态已保存');
        const state = JSON.parse(savedState);
        console.log('属性:', state.stats);
        console.log('特质:', state.traits);
        console.log('背景故事:', state.backstory);
    } else {
        console.log('✗ 初始状态未保存');
    }

    // 检查游戏状态
    if (window.app && window.app.gameState) {
        console.log('✓ 主游戏已初始化');
        console.log('当前属性:', window.app.gameState);
    } else {
        console.log('✗ 主游戏未初始化');
    }

    console.log('=== 测试完成 ===');
})();
```
