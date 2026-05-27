/**
 * ZJU Simulator - AI 事件桥接器
 *
 * 实现静态事件和 AI 生成事件的混合模式
 */

class AIEventBridge {
    constructor(eventSystem, aiClient) {
        this.eventSystem = eventSystem;
        this.aiClient = aiClient;

        // 混合模式配置
        this.config = {
            enabled: true,                    // 是否启用混合模式
            aiEventProbability: 0.3,          // AI 事件触发概率 (30%)
            maxAIEventsPerWeek: 2,            // 每周最多 AI 事件数
            fallbackToStatic: true,           // AI 失败时回退到静态事件
            minStaticEvents: 3                // 至少保证有这么多静态事件才尝试 AI
        };

        // 本周 AI 事件计数
        this.aiEventsThisWeek = 0;

        // 生成的 AI 事件缓存 (用于避免重复)
        this.aiEventCache = new Map();

        console.log('[AIEventBridge] 初始化完成');
    }

    /**
     * 初始化
     */
    async init() {
        // 检查 AI 客户端是否可用
        if (this.aiClient && this.aiClient.isEnabled()) {
            console.log('[AIEventBridge] AI 客户端已启用，混合模式就绪');
        } else {
            console.log('[AIEventBridge] AI 客户端未启用，仅使用静态事件');
            this.config.enabled = false;
        }
    }

    /**
     * 设置配置
     * @param {Object} newConfig - 新配置
     */
    setConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        console.log('[AIEventBridge] 配置已更新:', this.config);
    }

    /**
     * 获取事件 (混合模式)
     * @param {string} locationType - 地点类型
     * @param {Object} context - 游戏状态上下文
     * @returns {Promise<Object|null>} 事件对象
     */
    async getEvent(locationType, context) {
        // 判断是否应该尝试 AI 生成
        const shouldTryAI = this._shouldTryAI();

        if (shouldTryAI) {
            console.log('[AIEventBridge] 尝试 AI 生成事件...');

            const aiEvent = await this._tryGenerateAIEvent(locationType, context);

            if (aiEvent) {
                this.aiEventsThisWeek++;
                console.log(`[AIEventBridge] 使用 AI 事件 (本周第 ${this.aiEventsThisWeek} 个)`);
                return aiEvent;
            }

            // AI 失败，检查是否回退
            if (!this.config.fallbackToStatic) {
                console.log('[AIEventBridge] AI 失败且不回退');
                return null;
            }

            console.log('[AIEventBridge] AI 失败，回退到静态事件');
        }

        // 使用静态事件
        return this._getStaticEvent(locationType, context);
    }

    /**
     * 判断是否应该尝试 AI 生成
     */
    _shouldTryAI() {
        // 检查是否启用
        if (!this.config.enabled) {
            return false;
        }

        // 检查 AI 客户端
        if (!this.aiClient || !this.aiClient.isEnabled()) {
            return false;
        }

        // 检查本周配额
        if (this.aiEventsThisWeek >= this.config.maxAIEventsPerWeek) {
            console.log('[AIEventBridge] 本周 AI 事件配额已用完');
            return false;
        }

        // 检查是否正在加载
        if (this.aiClient.isLoading()) {
            return false;
        }

        // 概率判断
        const roll = Math.random();
        const shouldTry = roll < this.config.aiEventProbability;

        if (!shouldTry) {
            console.log(`[AIEventBridge] 概率判断: ${(roll * 100).toFixed(1)}% > ${this.config.aiEventProbability * 100}%，使用静态事件`);
        }

        return shouldTry;
    }

    /**
     * 尝试生成 AI 事件
     */
    async _tryGenerateAIEvent(locationType, context) {
        // 构建 AI 上下文
        const aiContext = {
            week: context.week || 1,
            semester: context.semester || 'fall',
            grade: context.grade || 1,
            location_type: locationType,
            hair: context.stats?.hair || 80,
            body: context.stats?.body || 70,
            gpa: context.stats?.gpa || 3.5,
            happiness: context.stats?.happiness || 75,
            network: context.stats?.network || 60,
            money: context.stats?.money || 1500,
            special_period: this._detectSpecialPeriod(context.week)
        };

        try {
            const event = await this.aiClient.generateEvent(aiContext);

            if (event) {
                // 补充缺失字段
                event.trigger = event.trigger || {
                    slots: [this._locationToSlot(locationType)],
                    probability: 1.0
                };

                // 缓存事件
                this.aiEventCache.set(event.id, event);

                return event;
            }
        } catch (err) {
            console.error('[AIEventBridge] AI 生成异常:', err);
        }

        return null;
    }

    /**
     * 获取静态事件
     */
    _getStaticEvent(locationType, context) {
        if (!this.eventSystem) {
            console.error('[AIEventBridge] EventSystem 未设置');
            return null;
        }

        return this.eventSystem.triggerEvent(locationType, context);
    }

    /**
     * 检测特殊时期
     */
    _detectSpecialPeriod(week) {
        if (!week) return 'normal';

        // 期末周 (18-20)
        if (week >= 18 && week <= 20) return 'exam';

        // 期中周 (8-9)
        if (week >= 8 && week <= 9) return 'midterm';

        return 'normal';
    }

    /**
     * 地点类型转槽位
     */
    _locationToSlot(locationType) {
        const mapping = {
            'study': 'study',
            'class': 'study',
            'lab': 'study',
            'food': 'leisure',
            'dorm': 'leisure',
            'relax': 'leisure',
            'sports': 'health',
            'activity': 'social'
        };

        return mapping[locationType] || 'leisure';
    }

    /**
     * 重置周计数 (每周开始时调用)
     */
    resetWeekCounter() {
        this.aiEventsThisWeek = 0;
        console.log('[AIEventBridge] 周计数已重置');
    }

    /**
     * 获取状态
     */
    getStatus() {
        return {
            enabled: this.config.enabled,
            aiAvailable: this.aiClient?.isEnabled() || false,
            aiEventsThisWeek: this.aiEventsThisWeek,
            maxAIEventsPerWeek: this.config.maxAIEventsPerWeek,
            aiEventProbability: this.config.aiEventProbability,
            cachedEvents: this.aiEventCache.size
        };
    }

    /**
     * 清除缓存
     */
    clearCache() {
        this.aiEventCache.clear();
        console.log('[AIEventBridge] 缓存已清除');
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIEventBridge;
}
