/**
 * ZJU Simulator - AI 客户端
 *
 * 负责与后端 AI 接口通信
 */

class AIClient {
    constructor() {
        this.baseUrl = '';  // 同域，无需前缀
        this.enabled = false;
        this.timeout = 35000;  // 35 秒超时 (后端 30 秒)

        // 状态
        this.loading = false;
        this.lastError = null;
    }

    /**
     * 初始化：检查 AI 服务状态
     */
    async init() {
        try {
            const response = await fetch(`${this.baseUrl}/api/ai/status`);
            const data = await response.json();

            this.enabled = data.enabled;
            console.log(`[AIClient] 服务状态: ${this.enabled ? '已启用' : '未启用'} (${data.api_keys_count} 个 Key)`);

            return this.enabled;
        } catch (err) {
            console.warn('[AIClient] 状态检查失败:', err.message);
            this.enabled = false;
            return false;
        }
    }

    /**
     * 检查是否启用
     */
    isEnabled() {
        return this.enabled;
    }

    /**
     * 检查是否正在加载
     */
    isLoading() {
        return this.loading;
    }

    /**
     * 生成 AI 事件
     * @param {Object} context - 游戏状态
     * @returns {Promise<Object|null>} 生成的事件，失败返回 null
     */
    async generateEvent(context) {
        if (!this.enabled) {
            console.log('[AIClient] AI 服务未启用');
            return null;
        }

        if (this.loading) {
            console.log('[AIClient] 已有请求进行中');
            return null;
        }

        this.loading = true;
        this.lastError = null;

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.timeout);

            const response = await fetch(`${this.baseUrl}/api/ai/generate-event`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(context),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            const data = await response.json();

            if (data.success && data.event) {
                console.log('[AIClient] 事件生成成功:', data.event.title);
                return data.event;
            } else {
                this.lastError = data.error || '未知错误';
                console.warn('[AIClient] 生成失败:', this.lastError);
                return null;
            }

        } catch (err) {
            if (err.name === 'AbortError') {
                this.lastError = '请求超时';
            } else {
                this.lastError = err.message;
            }
            console.error('[AIClient] 请求异常:', this.lastError);
            return null;

        } finally {
            this.loading = false;
        }
    }

    /**
     * 获取最后一次错误
     */
    getLastError() {
        return this.lastError;
    }

    /**
     * 获取生成统计信息
     */
    async getStats() {
        try {
            const response = await fetch(`${this.baseUrl}/api/ai/stats`);
            return await response.json();
        } catch (err) {
            console.warn('[AIClient] 获取统计失败:', err.message);
            return null;
        }
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIClient;
}
