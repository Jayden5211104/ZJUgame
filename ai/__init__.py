"""
AI 模块 - 实时事件生成系统

使用 ModelScope API (Qwen3) 生成动态游戏事件
"""

from .config import get_next_api_key, is_ai_enabled, get_api_keys_count
from .client import ModelScopeClient
from .generator import EventGenerator
from .validator import EventValidator

__all__ = [
    'get_next_api_key',
    'is_ai_enabled',
    'get_api_keys_count',
    'ModelScopeClient',
    'EventGenerator',
    'EventValidator'
]
