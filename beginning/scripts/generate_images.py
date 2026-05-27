"""
使用 ModelScope API 生成背景故事图片（异步模式）
需要设置环境变量: MODELSCOPE_API_KEYS
"""

import os
import requests
import base64
import time
from pathlib import Path

# ModelScope 文生图 API
API_URL = "https://api-inference.modelscope.cn/v1/images/generations"
TASK_STATUS_URL = "https://api-inference.modelscope.cn/v1/tasks/{task_id}"
MODEL_ID = "black-forest-labs/FLUX.1-schnell"

# 图片配置
IMAGES = [
    {
        "filename": "bg_birth.jpg",
        "prompt": "hospital maternity ward, warm sunlight through window, soft pastel colors, newborn baby concept, peaceful atmosphere, anime style illustration"
    },
    {
        "filename": "bg_childhood.jpg",
        "prompt": "elementary school campus in China, cherry blossoms, playground, children playing, sunny day, anime style illustration, warm colors"
    },
    {
        "filename": "bg_middle.jpg",
        "prompt": "Chinese middle school classroom, desks and blackboard, afternoon sunlight, study atmosphere, anime style illustration"
    },
    {
        "filename": "bg_high.jpg",
        "prompt": "Chinese high school, gaokao countdown board, students studying, night time with desk lamps, determination, anime style illustration"
    },
    {
        "filename": "bg_gaokao.jpg",
        "prompt": "examination hall in China, rows of desks, test papers, serious atmosphere, morning light, anime style illustration"
    },
    {
        "filename": "event_birth.jpg",
        "prompt": "happy family with newborn baby, hospital room, soft lighting, emotional moment, anime style illustration"
    },
    {
        "filename": "event_childhood.jpg",
        "prompt": "Chinese children playing together, schoolyard, sunny day, happy childhood memories, anime style illustration"
    },
    {
        "filename": "event_middle.jpg",
        "prompt": "Chinese teenager studying at desk, books and notes, bedroom, focused expression, anime style illustration"
    },
    {
        "filename": "event_high.jpg",
        "prompt": "Chinese high school students in classroom, uniforms, studying together, friendship, anime style illustration"
    },
    {
        "filename": "event_gaokao.jpg",
        "prompt": "student receiving Zhejiang University acceptance letter, excited expression, happy tears, bright future, anime style illustration"
    }
]

def get_api_key():
    """获取 API Key"""
    keys_str = os.environ.get('MODELSCOPE_API_KEYS', '')
    if not keys_str:
        env_path = Path(__file__).parent.parent.parent / '.env'
        if env_path.exists():
            with open(env_path) as f:
                for line in f:
                    if line.startswith('MODELSCOPE_API_KEYS='):
                        keys_str = line.split('=', 1)[1].strip()
                        break

    if not keys_str:
        return None

    keys = [k.strip() for k in keys_str.split(',') if k.strip()]
    return keys[0] if keys else None

def submit_image_task(prompt: str, api_key: str) -> str:
    """提交异步图片生成任务，返回 task_id"""
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "X-ModelScope-Async-Mode": "true"
    }

    payload = {
        "model": MODEL_ID,
        "prompt": prompt,
        "n": 1,
        "size": "1024x1024"
    }

    response = requests.post(API_URL, headers=headers, json=payload, timeout=60)

    if response.status_code not in [200, 202]:
        raise Exception(f"API 错误: {response.status_code} - {response.text[:300]}")

    result = response.json()

    # 获取 task_id
    if "request_id" in result:
        return result["request_id"]
    elif "task_id" in result:
        return result["task_id"]
    elif "output" in result and "task_id" in result["output"]:
        return result["output"]["task_id"]
    else:
        raise Exception(f"无法获取 task_id: {result}")

def poll_task_result(task_id: str, api_key: str, max_wait: int = 300) -> bytes:
    """轮询任务结果"""
    headers = {
        "Authorization": f"Bearer {api_key}"
    }

    url = TASK_STATUS_URL.format(task_id=task_id)
    start_time = time.time()

    while time.time() - start_time < max_wait:
        response = requests.get(url, headers=headers, timeout=30)

        if response.status_code != 200:
            raise Exception(f"查询任务失败: {response.status_code} - {response.text[:200]}")

        result = response.json()
        status = result.get("status") or result.get("output", {}).get("task_status")

        if status in ["SUCCEEDED", "succeeded", "SUCCESS"]:
            # 获取图片
            output = result.get("output", result)

            if "images" in output:
                image_data = output["images"][0]
                if isinstance(image_data, dict) and "url" in image_data:
                    img_resp = requests.get(image_data["url"], timeout=60)
                    return img_resp.content
                elif isinstance(image_data, str):
                    if image_data.startswith("http"):
                        img_resp = requests.get(image_data, timeout=60)
                        return img_resp.content
                    elif image_data.startswith("data:"):
                        image_data = image_data.split(",", 1)[1]
                    return base64.b64decode(image_data)

            if "results" in output:
                for r in output["results"]:
                    if "url" in r:
                        img_resp = requests.get(r["url"], timeout=60)
                        return img_resp.content

            raise Exception(f"无法解析图片数据: {result}")

        elif status in ["FAILED", "failed", "ERROR"]:
            raise Exception(f"任务失败: {result}")

        # 等待后继续轮询
        time.sleep(5)

    raise Exception("任务超时")

def generate_image(prompt: str, api_key: str) -> bytes:
    """生成图片（异步模式）"""
    print("    提交任务...")
    task_id = submit_image_task(prompt, api_key)
    print(f"    任务ID: {task_id}")
    print("    等待生成...")
    return poll_task_result(task_id, api_key)

def main():
    api_key = get_api_key()
    if not api_key:
        print("错误: 未找到 MODELSCOPE_API_KEYS")
        print("请设置环境变量: export MODELSCOPE_API_KEYS=your_api_key")
        print("或在项目根目录创建 .env 文件")
        return

    output_dir = Path(__file__).parent.parent / "pictures"
    output_dir.mkdir(exist_ok=True)

    print(f"开始生成 {len(IMAGES)} 张图片...")
    print(f"输出目录: {output_dir}")
    print(f"使用模型: {MODEL_ID}")
    print("-" * 50)

    success_count = 0
    for i, img_config in enumerate(IMAGES, 1):
        filename = img_config["filename"]
        prompt = img_config["prompt"]
        output_path = output_dir / filename

        print(f"\n[{i}/{len(IMAGES)}] 生成 {filename}...")
        print(f"    提示词: {prompt[:50]}...")

        try:
            image_data = generate_image(prompt, api_key)

            with open(output_path, 'wb') as f:
                f.write(image_data)

            print(f"    ✓ 成功保存 ({len(image_data)} bytes)")
            success_count += 1

            # 避免请求过快
            if i < len(IMAGES):
                time.sleep(3)

        except Exception as e:
            print(f"    ✗ 失败: {e}")

    print("\n" + "-" * 50)
    print(f"生成完成! 成功: {success_count}/{len(IMAGES)}")

if __name__ == "__main__":
    main()
