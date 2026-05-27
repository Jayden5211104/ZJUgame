"""
浙大模拟器 - Flask 后端
ZJU Simulator - Flask Backend
"""

from flask import Flask, send_file, jsonify, send_from_directory
from flask_cors import CORS
import os

# 加载 .env 文件
def load_dotenv():
    """手动加载 .env 文件到环境变量"""
    env_path = os.path.join(os.path.dirname(__file__), '.env')
    if os.path.exists(env_path):
        with open(env_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    os.environ[key] = value
        print(f'[App] 已加载 .env 文件')

load_dotenv()

# 初始化 AI 配置 (在导入路由之前)
try:
    from ai.config import init_api_keys
    init_api_keys()
    from routes.ai_routes import ai_bp
    has_ai = True
except ImportError:
    has_ai = False

app = Flask(__name__, static_folder='.')
CORS(app)

# 注册 AI 蓝图 (如果存在)
if has_ai:
    app.register_blueprint(ai_bp)

@app.route('/')
def index():
    """Serve the main game page"""
    return send_file('index.html')

@app.route('/<path:filename>.html')
def serve_html(filename):
    """Serve HTML pages (demo pages, etc.)"""
    return send_file(f'{filename}.html')

@app.route('/map/<path:filename>')
def serve_map(filename):
    """Serve map data files"""
    return send_from_directory('map', filename)

@app.route('/css/<path:filename>')
def serve_css(filename):
    """Serve CSS files"""
    return send_from_directory('css', filename)

@app.route('/js/<path:filename>')
def serve_js(filename):
    """Serve JavaScript modules"""
    return send_from_directory('js', filename)

@app.route('/pictures/<path:filename>')
def serve_pictures(filename):
    """Serve picture assets"""
    return send_from_directory('pictures', filename)

@app.route('/data/<path:filename>')
def serve_data(filename):
    """Serve game data (events, cards, schedules)"""
    return send_from_directory('data', filename)

@app.route('/images/<path:filename>')
def serve_images(filename):
    """Serve static images (map icons, events, UI)"""
    return send_from_directory('images', filename)

@app.route('/static/<path:filename>')
def serve_static(filename):
    """Serve static files (tiles, images)"""
    return send_from_directory('static', filename)

@app.route('/beginning/<path:filename>')
def serve_beginning(filename):
    """Serve beginning module files"""
    return send_from_directory('beginning', filename)

@app.route('/config.json')
def serve_config():
    """Serve config file"""
    return send_file('config.json')

@app.route('/api/health')
def health():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'game': 'zju-simulator'})

@app.route('/api/game/init')
def game_init():
    """Initialize game state (placeholder for future expansion)"""
    return jsonify({
        'success': True,
        'message': '游戏初始化成功',
        'version': '1.0.0'
    })

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 7860))
    # use_reloader=False 避免多进程冲突
    app.run(host='0.0.0.0', port=port, debug=True, use_reloader=False)
