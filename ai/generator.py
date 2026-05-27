"""
事件生成器

整合 API 客户端、提示词模板和验证器，生成完整的游戏事件
"""

import time
from typing import Optional, Dict, Any

from .client import ModelScopeClient
from .prompts import SYSTEM_PROMPT, build_user_prompt
from .validator import EventValidator, extract_json_from_text


class EventGenerator:
    """AI 事件生成器"""

    def __init__(self):
        self.client = ModelScopeClient()
        self.validator = EventValidator()

        # 统计信息
        self.stats = {
            'total_requests': 0,
            'successful': 0,
            'failed': 0,
            'validation_fixed': 0
        }

    def generate(self, context: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        生成一个游戏事件

        Args:
            context: 游戏状态上下文
                - week: 当前周数
                - semester: 学期 (fall/spring)
                - grade: 年级 (1-4)
                - location_type: 地点类型
                - hair, body, gpa, happiness, network, money: 属性值
                - special_period: 特殊时期

        Returns:
            生成的事件字典，失败返回 None
        """
        self.stats['total_requests'] += 1

        # 构建消息
        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": build_user_prompt(context)}
        ]

        # 调用 API
        start_time = time.time()
        response_text = self.client.chat(messages)
        elapsed = time.time() - start_time

        if not response_text:
            print(f'[EventGenerator] API 调用失败')
            self.stats['failed'] += 1
            return None

        print(f'[EventGenerator] API 响应耗时: {elapsed:.2f}s')

        # 提取 JSON
        event_data = extract_json_from_text(response_text)

        if not event_data:
            print(f'[EventGenerator] JSON 解析失败')
            print(f'[EventGenerator] 原始响应: {response_text[:500]}...')
            self.stats['failed'] += 1
            return None

        # 验证和修正
        is_valid, corrected_event = self.validator.validate(event_data)

        if not is_valid:
            print(f'[EventGenerator] 事件验证失败: {self.validator.get_errors()}')
            self.stats['failed'] += 1
            return None

        # 记录警告
        warnings = self.validator.get_warnings()
        if warnings:
            print(f'[EventGenerator] 数据已修正: {warnings}')
            self.stats['validation_fixed'] += 1

        # 添加时间戳到 ID
        corrected_event['id'] = f"ai_event_{int(time.time() * 1000)}"

        self.stats['successful'] += 1
        print(f'[EventGenerator] 事件生成成功: {corrected_event["title"]}')

        return corrected_event

    def get_stats(self) -> Dict[str, Any]:
        """获取生成统计信息"""
        return {
            **self.stats,
            'success_rate': (
                self.stats['successful'] / self.stats['total_requests']
                if self.stats['total_requests'] > 0 else 0
            )
        }

    def reset_stats(self):
        """重置统计信息"""
        self.stats = {
            'total_requests': 0,
            'successful': 0,
            'failed': 0,
            'validation_fixed': 0
        }
