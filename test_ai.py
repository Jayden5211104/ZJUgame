#!/usr/bin/env python3
"""
AI 功能测试脚本

测试 AI 事件生成系统的各个组件
"""

import os
import sys
import json

# 设置测试用 API Key (如果环境变量未设置)
if not os.environ.get('MODELSCOPE_API_KEYS'):
    print('⚠️  未设置 MODELSCOPE_API_KEYS 环境变量')
    print('提示: export MODELSCOPE_API_KEYS=your-key')
    print('继续测试离线功能...\n')

from ai.config import init_api_keys, is_ai_enabled, get_api_keys_count
from ai.validator import EventValidator, extract_json_from_text
from ai.prompts import build_user_prompt, SYSTEM_PROMPT
from ai.generator import EventGenerator


def test_config():
    """测试配置模块"""
    print('=' * 60)
    print('测试 1: 配置模块')
    print('=' * 60)

    init_api_keys()
    print(f'✓ AI 启用状态: {is_ai_enabled()}')
    print(f'✓ API Key 数量: {get_api_keys_count()}')
    print()


def test_validator():
    """测试验证器"""
    print('=' * 60)
    print('测试 2: 事件验证器')
    print('=' * 60)

    validator = EventValidator()

    # 测试事件
    test_event = {
        'id': 'test_001',
        'title': '图书馆占座风波',
        'scene': {
            'text': '期末周图书馆一座难求...',
            'tags': ['学习', '期末']
        },
        'choices': [
            {
                'id': 'choice_1',
                'text': '提前去占座',
                'hint': '早起',
                'result': {
                    'text': '成功占到好位置！',
                    'effects': {
                        'happiness': 50,  # 超出范围，应该被修正
                        'body': -5,
                        'gpa': 0.5  # 超出范围，应该被修正
                    }
                }
            },
            {
                'id': 'choice_2',
                'text': '去其他地方学习',
                'hint': '随缘',
                'result': {
                    'text': '虽然环境差点，但也能学',
                    'effects': {
                        'happiness': -3
                    }
                }
            }
        ]
    }

    is_valid, corrected = validator.validate(test_event)

    print(f'✓ 验证结果: {is_valid}')
    print(f'✓ 警告信息: {validator.get_warnings()}')
    print(f'✓ 修正后的 effects:')
    for choice in corrected['choices']:
        print(f"  - {choice['text']}: {choice['result']['effects']}")
    print()


def test_json_extraction():
    """测试 JSON 提取"""
    print('=' * 60)
    print('测试 3: JSON 提取')
    print('=' * 60)

    test_cases = [
        # 纯 JSON
        '{"id": "test1", "title": "测试"}',

        # Markdown 代码块
        '''```json
{"id": "test2", "title": "测试2"}
```''',

        # 带有额外文字
        '''这是一个事件：
{
  "id": "test3",
  "title": "测试3"
}
生成完成！'''
    ]

    for i, text in enumerate(test_cases):
        result = extract_json_from_text(text)
        print(f'✓ 测试用例 {i+1}: {result["id"] if result else "失败"}')

    print()


def test_prompt_building():
    """测试提示词构建"""
    print('=' * 60)
    print('测试 4: 提示词构建')
    print('=' * 60)

    context = {
        'week': 5,
        'semester': 'fall',
        'grade': 1,
        'location_type': 'study',
        'hair': 75,
        'body': 70,
        'gpa': 3.2,
        'happiness': 60,
        'network': 55,
        'money': 1200,
        'special_period': 'normal'
    }

    prompt = build_user_prompt(context)

    print(f'✓ 系统提示词长度: {len(SYSTEM_PROMPT)} 字符')
    print(f'✓ 用户提示词长度: {len(prompt)} 字符')
    print(f'✓ 用户提示词预览:')
    print(prompt[:300] + '...\n')


def test_generator():
    """测试事件生成器 (需要 API Key)"""
    print('=' * 60)
    print('测试 5: 事件生成器')
    print('=' * 60)

    if not is_ai_enabled():
        print('⚠️  跳过 (未配置 API Key)')
        print()
        return

    generator = EventGenerator()

    context = {
        'week': 1,
        'semester': 'fall',
        'grade': 1,
        'location_type': 'study',
        'hair': 80,
        'body': 70,
        'gpa': 3.5,
        'happiness': 75,
        'network': 60,
        'money': 1500,
        'special_period': 'normal'
    }

    print('正在生成事件 (可能需要 10-30 秒)...')

    event = generator.generate(context)

    if event:
        print(f'✓ 生成成功!')
        print(f'  标题: {event["title"]}')
        print(f'  场景: {event["scene"]["text"][:50]}...')
        print(f'  选项数: {len(event["choices"])}')
        print(f'  AI 生成: {event.get("ai_generated", False)}')

        # 保存到文件
        output_file = 'test_ai_event.json'
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(event, f, ensure_ascii=False, indent=2)
        print(f'✓ 已保存到: {output_file}')
    else:
        print('✗ 生成失败')

    stats = generator.get_stats()
    print(f'✓ 统计信息: {stats}')
    print()


def main():
    """运行所有测试"""
    print()
    print('🚀 浙大模拟器 - AI 功能测试')
    print()

    test_config()
    test_validator()
    test_json_extraction()
    test_prompt_building()
    test_generator()

    print('=' * 60)
    print('✅ 所有测试完成')
    print('=' * 60)
    print()

    if not is_ai_enabled():
        print('💡 提示: 设置 MODELSCOPE_API_KEYS 环境变量以测试完整 AI 功能')
        print('   export MODELSCOPE_API_KEYS=your-key-1,your-key-2')
        print()


if __name__ == '__main__':
    main()
