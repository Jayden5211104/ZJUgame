"""
ModelScope API 客户端

负责与 ModelScope API 通信，支持 API Key 轮询和自动重试
"""

import requests
from typing import Optional, Dict, Any

from .config import (
    get_next_api_key,
    get_retry_limit,
    is_ai_enabled,
    MODELSCOPE_API_URL,
    MODELSCOPE_MODEL,
    REQUEST_TIMEOUT,
    MAX_TOKENS,
    TEMPERATURE
)


class ModelScopeClient:
    """ModelScope API 客户端"""

    # 需要重试的 HTTP 状态码
    RETRY_STATUS_CODES = {429, 500, 502, 503}

    def __init__(self):
        self.api_url = MODELSCOPE_API_URL
        self.model = MODELSCOPE_MODEL
        self.timeout = REQUEST_TIMEOUT

    def chat(self, messages: list, temperature: float = TEMPERATURE) -> Optional[str]:
        """
        发送聊天请求

        Args:
            messages: 消息列表 [{"role": "user", "content": "..."}]
            temperature: 生成温度

        Returns:
            str: 生成的文本，失败返回 None
        """
        if not is_ai_enabled():
            print('[ModelScopeClient] AI 未启用 (无 API Key)')
            return None

        retry_limit = get_retry_limit()
        last_error = None

        for attempt in range(retry_limit):
            api_key = get_next_api_key()

            try:
                response = self._make_request(messages, api_key, temperature)

                if response.status_code == 200:
                    return self._extract_content(response.json())

                # 检查是否需要重试
                if response.status_code in self.RETRY_STATUS_CODES:
                    print(f'[ModelScopeClient] 请求失败 ({response.status_code})，切换 Key 重试 ({attempt + 1}/{retry_limit})')
                    last_error = f'HTTP {response.status_code}'
                    continue

                # 其他错误不重试
                print(f'[ModelScopeClient] 请求失败: HTTP {response.status_code}')
                print(f'[ModelScopeClient] 响应: {response.text[:500]}')
                return None

            except requests.Timeout:
                print(f'[ModelScopeClient] 请求超时，切换 Key 重试 ({attempt + 1}/{retry_limit})')
                last_error = 'Timeout'
                continue

            except requests.RequestException as e:
                print(f'[ModelScopeClient] 请求异常: {e}')
                last_error = str(e)
                continue

        print(f'[ModelScopeClient] 所有重试失败，最后错误: {last_error}')
        return None

    def _make_request(self, messages: list, api_key: str, temperature: float) -> requests.Response:
        """发送 HTTP 请求"""
        headers = {
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json'
        }

        payload = {
            'model': self.model,
            'messages': messages,
            'max_tokens': MAX_TOKENS,
            'temperature': temperature
        }

        return requests.post(
            self.api_url,
            headers=headers,
            json=payload,
            timeout=self.timeout
        )

    def _extract_content(self, response_json: Dict[str, Any]) -> Optional[str]:
        """从响应中提取生成的文本"""
        try:
            choices = response_json.get('choices', [])
            if choices:
                return choices[0].get('message', {}).get('content', '')
            return None
        except (KeyError, IndexError) as e:
            print(f'[ModelScopeClient] 解析响应失败: {e}')
            return None

    def test_connection(self) -> Dict[str, Any]:
        """
        测试 API 连接

        Returns:
            dict: {"success": bool, "message": str}
        """
        if not is_ai_enabled():
            return {"success": False, "message": "AI 未启用 (无 API Key)"}

        # 发送简单测试请求
        test_messages = [{"role": "user", "content": "你好，请回复'连接成功'"}]

        result = self.chat(test_messages, temperature=0.1)

        if result:
            return {"success": True, "message": "连接成功"}
        else:
            return {"success": False, "message": "连接失败"}
