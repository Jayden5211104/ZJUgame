"""
AI 配置模块 - API Key 轮询机制

环境变量配置:
    MODELSCOPE_API_KEYS: 逗号分隔的 API Key 列表
    例如: MODELSCOPE_API_KEYS=key1,key2,key3
"""

import os
from typing import List, Optional

# API Key 列表
_api_keys: List[str] = []

# 当前使用的 Key 索引
_current_key_index: int = 0


def _load_api_keys() -> List[str]:
    """从环境变量加载 API Keys"""
    keys_str = os.environ.get('MODELSCOPE_API_KEYS', '')
    if not keys_str:
        return []

    # 分割并过滤空值
    keys = [k.strip() for k in keys_str.split(',') if k.strip()]
    return keys


def init_api_keys():
    """初始化 API Keys (应用启动时调用)"""
    global _api_keys
    _api_keys = _load_api_keys()

    if _api_keys:
        print(f'[AI Config] 已加载 {len(_api_keys)} 个 API Key')
    else:
        print('[AI Config] 未配置 API Key，AI 功能将禁用')


def get_next_api_key() -> Optional[str]:
    """
    轮询获取下一个 API Key

    Returns:
        str: API Key，如果没有配置则返回 None
    """
    global _current_key_index

    if not _api_keys:
        return None

    key = _api_keys[_current_key_index]
    _current_key_index = (_current_key_index + 1) % len(_api_keys)

    return key


def get_current_api_key() -> Optional[str]:
    """获取当前 API Key (不切换)"""
    if not _api_keys:
        return None
    return _api_keys[_current_key_index]


def is_ai_enabled() -> bool:
    """检查 AI 功能是否可用"""
    return len(_api_keys) > 0


def get_api_keys_count() -> int:
    """获取配置的 API Key 数量"""
    return len(_api_keys)


def get_retry_limit() -> int:
    """获取重试上限 (等于 API Key 数量)"""
    return max(len(_api_keys), 1)


# ModelScope API 配置
MODELSCOPE_API_URL = "https://api-inference.modelscope.cn/v1/chat/completions"
MODELSCOPE_MODEL = "Qwen/Qwen3-235B-A22B-Instruct-2507"

# 请求配置
REQUEST_TIMEOUT = 30  # 秒
MAX_TOKENS = 2048
TEMPERATURE = 0.8
