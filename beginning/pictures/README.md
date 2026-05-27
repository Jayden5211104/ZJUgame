# Beginning 模块图片资源

## 所需图片

### 全屏背景图 (1920x1080 推荐)

1. **bg_birth.jpg** - 出生阶段背景
   - 建议: 医院产房、婴儿、温馨的画面
   - 色调: 温暖、明亮

2. **bg_childhood.jpg** - 童年阶段背景
   - 建议: 小学操场、教室、儿童嬉戏
   - 色调: 活泼、阳光

3. **bg_middle.jpg** - 初中阶段背景
   - 建议: 中学教室、课桌、黑板
   - 色调: 稍显紧张但充满活力

4. **bg_high.jpg** - 高中阶段背景
   - 建议: 高中教室、高考倒计时牌、书本堆积
   - 色调: 紧张、励志

5. **bg_gaokao.jpg** - 高考阶段背景
   - 建议: 考场、试卷、浙江大学校门
   - 色调: 庄重、希望

### 事件场景图 (800x600 推荐)

6. **event_birth.jpg** - 出生事件图
   - 建议: 婴儿、父母、家庭

7. **event_childhood.jpg** - 童年事件图
   - 建议: 小学生活场景

8. **event_middle.jpg** - 初中事件图
   - 建议: 初中学习场景

9. **event_high.jpg** - 高中事件图
   - 建议: 高中学习场景

10. **event_gaokao.jpg** - 高考事件图
    - 建议: 考试场景、录取通知书

## 图片规格建议

- **格式**: JPG (压缩) 或 PNG (无损)
- **背景图尺寸**: 1920x1080 或 1280x720
- **事件图尺寸**: 800x600 或 640x480
- **文件大小**: 单张 < 500KB (优化后)

## 图片来源建议

### 免费图库
- Unsplash (https://unsplash.com)
- Pexels (https://pexels.com)
- Pixabay (https://pixabay.com)

### AI 生成
- Midjourney
- Stable Diffusion
- DALL-E

### 自制
- 使用 Blender、Photoshop 等工具制作
- 拍摄并后期处理

## 临时方案

如果暂时没有图片，可以使用纯色背景：

```css
/* 在 beginning.css 中添加 */
.stage-container[style*="bg_birth.jpg"] {
    background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%) !important;
}

.stage-container[style*="bg_childhood.jpg"] {
    background: linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%) !important;
}

.stage-container[style*="bg_middle.jpg"] {
    background: linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%) !important;
}

.stage-container[style*="bg_high.jpg"] {
    background: linear-gradient(135deg, #fa709a 0%, #fee140 100%) !important;
}

.stage-container[style*="bg_gaokao.jpg"] {
    background: linear-gradient(135deg, #30cfd0 0%, #330867 100%) !important;
}
```

## 注意事项

1. **版权**: 确保使用的图片有合法授权
2. **压缩**: 使用 TinyPNG 等工具压缩图片
3. **命名**: 严格按照上述文件名命名
4. **色调**: 保持整体视觉风格统一
5. **文字**: 图片上不要有中文文字（除非设计需要）

## 快速开始

如果你想快速测试功能，可以：

1. 使用纯色背景（见临时方案）
2. 或者下载占位图: https://via.placeholder.com/1920x1080
3. 重命名为对应的文件名

```bash
# 下载占位图示例
curl -o bg_birth.jpg "https://via.placeholder.com/1920x1080/FF6B6B/FFFFFF?text=Birth"
curl -o bg_childhood.jpg "https://via.placeholder.com/1920x1080/4ECDC4/FFFFFF?text=Childhood"
curl -o bg_middle.jpg "https://via.placeholder.com/1920x1080/45B7D1/FFFFFF?text=Middle+School"
curl -o bg_high.jpg "https://via.placeholder.com/1920x1080/FFA07A/FFFFFF?text=High+School"
curl -o bg_gaokao.jpg "https://via.placeholder.com/1920x1080/98D8C8/FFFFFF?text=Gaokao"
curl -o event_birth.jpg "https://via.placeholder.com/800x600/FF6B6B/FFFFFF?text=Event"
curl -o event_childhood.jpg "https://via.placeholder.com/800x600/4ECDC4/FFFFFF?text=Event"
curl -o event_middle.jpg "https://via.placeholder.com/800x600/45B7D1/FFFFFF?text=Event"
curl -o event_high.jpg "https://via.placeholder.com/800x600/FFA07A/FFFFFF?text=Event"
curl -o event_gaokao.jpg "https://via.placeholder.com/800x600/98D8C8/FFFFFF?text=Event"
```
