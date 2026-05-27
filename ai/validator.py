"""
事件 JSON 校验器

负责验证和修正 AI 生成的事件数据
"""

import json
import re
from typing import Optional, Dict, Any, Tuple


class EventValidator:
    """事件数据校验器"""

    # 属性值范围
    STAT_RANGES = {
        'hair': (-15, 15),
        'body': (-15, 15),
        'happiness': (-15, 15),
        'network': (-15, 15),
        'money': (-500, 500),
        'gpa': (-0.3, 0.3)
    }

    # 必需字段
    REQUIRED_FIELDS = ['id', 'title', 'scene', 'choices']

    # 选项必需字段
    CHOICE_REQUIRED_FIELDS = ['id', 'text', 'result']

    def __init__(self):
        self.errors = []
        self.warnings = []

    def validate(self, event_data: Dict[str, Any]) -> Tuple[bool, Dict[str, Any]]:
        """
        验证并修正事件数据

        Args:
            event_data: 原始事件数据

        Returns:
            (is_valid, corrected_data): 是否有效，修正后的数据
        """
        self.errors = []
        self.warnings = []

        # 检查必需字段
        for field in self.REQUIRED_FIELDS:
            if field not in event_data:
                self.errors.append(f'缺少必需字段: {field}')

        if self.errors:
            return False, event_data

        # 修正数据
        corrected = self._correct_event(event_data)

        # 验证选项
        if not self._validate_choices(corrected.get('choices', [])):
            return False, corrected

        return True, corrected

    def _correct_event(self, event: Dict[str, Any]) -> Dict[str, Any]:
        """修正事件数据"""
        corrected = event.copy()

        # 确保 ID 格式
        if not corrected.get('id', '').startswith('ai_event_'):
            corrected['id'] = f"ai_event_{corrected.get('id', 'unknown')}"

        # 确保 scene 结构
        if isinstance(corrected.get('scene'), str):
            corrected['scene'] = {'text': corrected['scene'], 'tags': []}
        elif isinstance(corrected.get('scene'), dict):
            if 'text' not in corrected['scene']:
                corrected['scene']['text'] = ''
            if 'tags' not in corrected['scene']:
                corrected['scene']['tags'] = []

        # 确保 location 结构
        if 'location' not in corrected:
            corrected['location'] = {
                'name': '校园',
                'coords': [30.308, 120.088],
                'icon': '📍'
            }

        # 修正选项
        if 'choices' in corrected:
            corrected['choices'] = [
                self._correct_choice(c) for c in corrected['choices']
            ]

        # 添加 AI 生成标记
        corrected['ai_generated'] = True

        return corrected

    def _correct_choice(self, choice: Dict[str, Any]) -> Dict[str, Any]:
        """修正选项数据"""
        corrected = choice.copy()

        # 确保 hint 存在
        if 'hint' not in corrected:
            corrected['hint'] = '选择'

        # 确保 result 结构
        if 'result' not in corrected:
            corrected['result'] = {'text': '...', 'effects': {}}
        elif isinstance(corrected['result'], str):
            corrected['result'] = {'text': corrected['result'], 'effects': {}}

        # 修正 effects
        if 'effects' in corrected.get('result', {}):
            corrected['result']['effects'] = self._clamp_effects(
                corrected['result']['effects']
            )

        return corrected

    def _clamp_effects(self, effects: Dict[str, Any]) -> Dict[str, Any]:
        """将属性变化值限制在合理范围内"""
        clamped = {}

        for stat, value in effects.items():
            if stat in self.STAT_RANGES:
                min_val, max_val = self.STAT_RANGES[stat]
                try:
                    num_value = float(value)
                    clamped_value = max(min_val, min(max_val, num_value))

                    # GPA 保留一位小数，其他取整
                    if stat == 'gpa':
                        clamped[stat] = round(clamped_value, 1)
                    else:
                        clamped[stat] = int(clamped_value)

                    if clamped[stat] != num_value:
                        self.warnings.append(
                            f'{stat} 值 {value} 被修正为 {clamped[stat]}'
                        )
                except (TypeError, ValueError):
                    self.warnings.append(f'{stat} 值无效: {value}')
            else:
                # 未知属性，保留原值
                clamped[stat] = value

        return clamped

    def _validate_choices(self, choices: list) -> bool:
        """验证选项列表"""
        if not choices or len(choices) < 2:
            self.errors.append('选项数量不足 (至少需要 2 个)')
            return False

        for i, choice in enumerate(choices):
            for field in self.CHOICE_REQUIRED_FIELDS:
                if field not in choice:
                    self.errors.append(f'选项 {i+1} 缺少字段: {field}')
                    return False

        return True

    def get_errors(self) -> list:
        """获取错误列表"""
        return self.errors

    def get_warnings(self) -> list:
        """获取警告列表"""
        return self.warnings


def extract_json_from_text(text: str) -> Optional[Dict[str, Any]]:
    """
    从文本中提取 JSON 对象

    支持多种格式：
    - 纯 JSON
    - markdown 代码块包裹的 JSON
    - 带有额外文字说明的 JSON

    Args:
        text: 可能包含 JSON 的文本

    Returns:
        解析后的字典，失败返回 None
    """
    if not text:
        return None

    text = text.strip()

    # 尝试 1: 直接解析
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    # 尝试 2: 提取 markdown 代码块中的 JSON
    code_block_pattern = r'```(?:json)?\s*\n?([\s\S]*?)\n?```'
    matches = re.findall(code_block_pattern, text)
    for match in matches:
        try:
            return json.loads(match.strip())
        except json.JSONDecodeError:
            continue

    # 尝试 3: 找到第一个 { 和最后一个 } 之间的内容
    first_brace = text.find('{')
    last_brace = text.rfind('}')

    if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
        json_str = text[first_brace:last_brace + 1]
        try:
            return json.loads(json_str)
        except json.JSONDecodeError:
            pass

    # 尝试 4: 修复常见 JSON 错误
    # 处理单引号
    try:
        fixed = text.replace("'", '"')
        return json.loads(fixed)
    except json.JSONDecodeError:
        pass

    return None
