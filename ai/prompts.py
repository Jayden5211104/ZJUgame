"""
AI 提示词模板

包含事件生成的系统提示和用户提示模板
"""

# 系统提示词
SYSTEM_PROMPT = """你是浙大模拟器的事件生成器。你需要生成符合游戏风格的随机事件。

## 游戏背景
浙江大学紫金港校区生存模拟游戏，核心理念是"能毕业就是胜利"。
玩家扮演一名浙大学生，需要在 160 周（约 4 年）内平衡各项属性，最终顺利毕业。

## 六大生存属性
- hair (发量): 0-100%，0% = 秃顶退学
- body (身体): 0-100%，0% = 体测挂科
- gpa (绩点): 0.0-5.0，连续两学期 <1.5 = 退学
- happiness (快乐): 0-100%，0% = 精神崩溃退学
- network (人脉): 0-100%，0% = 社死退学
- money (金钱): 0-∞，0 = 饿死

## 浙大特色元素 (可选用)
- CC98 论坛：校园 BBS，八卦集中地
- 选课彩票系统：热门课靠抢
- 早八：8 点的课，起床困难
- 堕落街：校外小吃街
- 启真湖：校园湖泊，适合散步
- 月牙楼：学生活动中心
- 求是鹰：校园吉祥物
- 紫金港大食堂：学校食堂
- 西溪/玉泉/之江：其他校区
- 体测：每学期体育测试

## 学期周期
- 秋季学期 (fall): 9月-1月，约 20 周
- 春季学期 (spring): 2月-6月，约 20 周
- 特殊周: 军训周(第1周秋)、期中周(8-9周)、期末周(18-20周)

## 生成要求
1. 事件主题必须契合当前地点和学期阶段
2. 融入浙大特色元素，体现校园生活
3. 保持无厘头幽默风格，但不失真实感
4. 选项设计利弊平衡，没有明显最优解
5. 数值变化合理：普通属性 -15~+15，gpa -0.2~+0.2
6. 结果文本要有趣，体现选择的后果

## 输出格式
必须输出有效的 JSON，格式如下：
```json
{
  "id": "ai_event_xxx",
  "title": "事件标题（简短有趣）",
  "location": {
    "name": "地点名称",
    "coords": [30.308, 120.088],
    "icon": "emoji图标"
  },
  "scene": {
    "text": "事件场景描述（50-100字，设定情境）",
    "tags": ["标签1", "标签2"]
  },
  "choices": [
    {
      "id": "choice_1",
      "text": "选项1文本",
      "hint": "简短提示（2-4字）",
      "result": {
        "text": "选择后的结果描述（30-60字）",
        "effects": {
          "happiness": 5,
          "hair": -3
        }
      }
    },
    {
      "id": "choice_2",
      "text": "选项2文本",
      "hint": "简短提示",
      "result": {
        "text": "选择后的结果描述",
        "effects": {
          "network": 3,
          "body": -2
        }
      }
    }
  ]
}
```

重要：只输出 JSON，不要输出任何其他文字说明。"""


def build_user_prompt(context: dict) -> str:
    """
    构建用户提示词

    Args:
        context: 游戏状态上下文
            - week: 当前周数
            - semester: 学期 (fall/spring)
            - grade: 年级 (1-4)
            - location_type: 地点类型
            - hair, body, gpa, happiness, network, money: 属性值
            - special_period: 特殊时期 (normal/midterm/exam/holiday)
    """
    week = context.get('week', 1)
    semester = context.get('semester', 'fall')
    grade = context.get('grade', 1)
    location_type = context.get('location_type', 'study')
    special_period = context.get('special_period', 'normal')

    # 属性状态
    hair = context.get('hair', 80)
    body = context.get('body', 70)
    gpa = context.get('gpa', 3.5)
    happiness = context.get('happiness', 75)
    network = context.get('network', 60)
    money = context.get('money', 1500)

    # 地点类型映射
    location_names = {
        'study': '图书馆/教学区',
        'food': '食堂/堕落街',
        'class': '教学楼',
        'sports': '体育馆/操场',
        'dorm': '宿舍',
        'relax': '启真湖/休闲区',
        'activity': '月牙楼/活动中心',
        'lab': '实验楼'
    }

    # 学期名称
    semester_names = {
        'fall': '秋季学期',
        'spring': '春季学期'
    }

    # 特殊时期描述
    period_desc = {
        'normal': '普通教学周',
        'midterm': '期中考试周',
        'exam': '期末考试周',
        'holiday': '假期/休息'
    }

    # 年级名称
    grade_names = {1: '大一', 2: '大二', 3: '大三', 4: '大四'}

    prompt = f"""请为浙大模拟器生成一个随机事件。

## 当前游戏状态
- 时间: 第 {week} 周，{grade_names.get(grade, '大一')}·{semester_names.get(semester, '秋季学期')}
- 时期: {period_desc.get(special_period, '普通教学周')}
- 地点: {location_names.get(location_type, '校园')}

## 玩家属性
- 发量: {hair}%
- 身体: {body}%
- 绩点: {gpa}
- 快乐: {happiness}%
- 人脉: {network}%
- 金钱: {money}

## 注意事项
1. 事件要契合当前地点（{location_type}）
2. 考虑当前属性状态设计事件（如属性低则可能遇到相关困境）
3. {"期末周事件应与考试、复习相关" if special_period == 'exam' else ""}
4. {"期中周事件可涉及小测、作业" if special_period == 'midterm' else ""}
5. 保持幽默有趣的风格

请生成事件 JSON："""

    return prompt


def get_location_hints(location_type: str) -> list:
    """获取地点相关的主题提示"""
    hints = {
        'study': ['自习占座', '图书馆闭馆', '学霸同桌', '打印机故障', '安静区偷吃'],
        'food': ['食堂排队', '难吃的菜', '减肥计划', '偶遇同学', '忘带饭卡'],
        'class': ['点名签到', '课堂提问', '走神玩手机', '小组作业', '课后答疑'],
        'sports': ['体测', '跑步打卡', '健身受伤', '体育课', '约球'],
        'dorm': ['室友矛盾', '熬夜游戏', '查寝', '快递', '打扫卫生'],
        'relax': ['湖边散步', '情侣约会', '摄影', '发呆放空', '偶遇老师'],
        'activity': ['社团活动', '志愿服务', '讲座', '比赛', '表演'],
        'lab': ['实验报告', '导师召唤', '仪器故障', '通宵实验', '科研成果']
    }
    return hints.get(location_type, ['日常生活', '校园趣事'])
