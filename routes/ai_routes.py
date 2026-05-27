"""
AI 相关 API 路由

提供 AI 事件生成接口
"""

from flask import Blueprint, request, jsonify

from ai import is_ai_enabled, get_api_keys_count
from ai.generator import EventGenerator

# 创建蓝图
ai_bp = Blueprint('ai', __name__, url_prefix='/api/ai')

# 事件生成器实例
_generator = None


def get_generator() -> EventGenerator:
    """获取事件生成器实例 (懒加载)"""
    global _generator
    if _generator is None:
        _generator = EventGenerator()
    return _generator


@ai_bp.route('/status', methods=['GET'])
def get_status():
    """
    获取 AI 服务状态

    Returns:
        {
            "enabled": bool,
            "api_keys_count": int
        }
    """
    return jsonify({
        'enabled': is_ai_enabled(),
        'api_keys_count': get_api_keys_count()
    })


@ai_bp.route('/generate-event', methods=['POST'])
def generate_event():
    """
    生成 AI 事件

    Request Body:
        {
            "week": int,           # 当前周数
            "semester": str,       # 学期 (fall/spring)
            "grade": int,          # 年级 (1-4)
            "location_type": str,  # 地点类型
            "hair": int,           # 发量 0-100
            "body": int,           # 身体 0-100
            "gpa": float,          # 绩点 0-5
            "happiness": int,      # 快乐 0-100
            "network": int,        # 人脉 0-100
            "money": int,          # 金钱
            "special_period": str  # 特殊时期 (normal/midterm/exam/holiday)
        }

    Returns:
        成功:
        {
            "success": true,
            "event": {...}
        }

        失败:
        {
            "success": false,
            "error": "错误信息"
        }
    """
    # 检查 AI 是否启用
    if not is_ai_enabled():
        return jsonify({
            'success': False,
            'error': 'AI 服务未启用 (未配置 API Key)'
        }), 503

    # 获取请求数据
    try:
        data = request.get_json() or {}
    except Exception:
        return jsonify({
            'success': False,
            'error': '无效的请求数据'
        }), 400

    # 构建上下文
    context = {
        'week': data.get('week', 1),
        'semester': data.get('semester', 'fall'),
        'grade': data.get('grade', 1),
        'location_type': data.get('location_type', 'study'),
        'hair': data.get('hair', 80),
        'body': data.get('body', 70),
        'gpa': data.get('gpa', 3.5),
        'happiness': data.get('happiness', 75),
        'network': data.get('network', 60),
        'money': data.get('money', 1500),
        'special_period': data.get('special_period', 'normal')
    }

    # 生成事件
    generator = get_generator()
    event = generator.generate(context)

    if event:
        return jsonify({
            'success': True,
            'event': event
        })
    else:
        return jsonify({
            'success': False,
            'error': '事件生成失败，请重试'
        }), 500


@ai_bp.route('/stats', methods=['GET'])
def get_stats():
    """
    获取 AI 生成统计信息

    Returns:
        {
            "total_requests": int,
            "successful": int,
            "failed": int,
            "validation_fixed": int,
            "success_rate": float
        }
    """
    generator = get_generator()
    return jsonify(generator.get_stats())
