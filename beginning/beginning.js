/**
 * 浙大模拟器 - 独立背景故事系统
 * 完全独立的模块，可无侵入式接入主游戏
 */

const BeginningSystem = {
    // 配置
    config: {
        dataPath: 'data/',
        picturesPath: 'pictures/',
        enableParticles: true,
        autoSave: true
    },

    // 状态
    stages: [],
    currentStageIndex: 0,
    currentEventIndex: 0,
    history: {
        choices: [],
        traits: [],
        stats: {
            hair: 0,
            body: 0,
            gpa: 0,
            happiness: 0,
            network: 0,
            money: 0
        }
    },
    onComplete: null,

    /**
     * 启动背景故事系统
     * @param {Function} callback - 完成后的回调函数，接收 initialState 参数
     */
    async start(callback) {
        console.log('[BeginningSystem] 启动中...');
        this.onComplete = callback;

        // 在 iframe 中运行时，清除旧记录直接重新开始
        const isInIframe = window.parent !== window;
        if (isInIframe) {
            console.log('[BeginningSystem] 在 iframe 中运行，清除旧记录');
            this.reset();
        } else {
            // 检查是否已完成
            const saved = this.loadHistory();
            if (saved && saved.completed) {
                if (confirm('检测到已完成的背景故事，是否重新开始？\n点击"取消"将使用上次的结果直接进入游戏。')) {
                    this.reset();
                } else {
                    console.log('[BeginningSystem] 使用已保存的结果');
                    this.complete(saved.initialState);
                    return;
                }
            }
        }

        try {
            // 加载数据
            await this.load();

            // 显示第一阶段
            this.showStage(0);

            console.log('[BeginningSystem] 启动成功');
        } catch (error) {
            console.error('[BeginningSystem] 启动失败:', error);
            alert('背景故事系统加载失败，将使用默认设定进入游戏。');
            this.skip();
        }
    },

    /**
     * 带超时的 fetch
     */
    async fetchWithTimeout(url, timeout = 5000) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        try {
            const response = await fetch(url, { signal: controller.signal });
            clearTimeout(timeoutId);
            return response;
        } catch (error) {
            clearTimeout(timeoutId);
            throw error;
        }
    },

    /**
     * 加载所有数据
     */
    async load() {
        console.log('[BeginningSystem] 加载数据...');
        console.log('[BeginningSystem] dataPath:', this.config.dataPath);

        try {
            // 加载阶段配置
            const stagesUrl = `${this.config.dataPath}stages.json`;
            console.log('[BeginningSystem] 加载 stages.json:', stagesUrl);
            const stagesResponse = await this.fetchWithTimeout(stagesUrl);
            if (!stagesResponse.ok) {
                throw new Error(`加载 stages.json 失败: ${stagesResponse.status}`);
            }
            const stagesData = await stagesResponse.json();
            this.stages = stagesData.stages;
            console.log('[BeginningSystem] stages.json 加载成功，共', this.stages.length, '个阶段');

            // 并行加载所有事件文件
            const eventPromises = this.stages.map(async (stage) => {
                const eventUrl = `${this.config.dataPath}events/${stage.dataFile}`;
                console.log('[BeginningSystem] 加载事件文件:', eventUrl);
                const eventsResponse = await this.fetchWithTimeout(eventUrl);
                if (!eventsResponse.ok) {
                    throw new Error(`加载 ${stage.dataFile} 失败: ${eventsResponse.status}`);
                }
                const events = await eventsResponse.json();
                stage.events = events.events || [];
                console.log('[BeginningSystem]', stage.dataFile, '加载成功');
            });

            await Promise.all(eventPromises);

            console.log('[BeginningSystem] 数据加载完成，共', this.stages.length, '个阶段');
        } catch (error) {
            console.error('[BeginningSystem] 数据加载失败:', error);
            throw error;
        }
    },

    /**
     * 显示指定阶段
     * @param {number} stageIndex - 阶段索引
     */
    showStage(stageIndex) {
        if (stageIndex >= this.stages.length) {
            console.log('[BeginningSystem] 所有阶段已完成');
            this.complete();
            return;
        }

        this.currentStageIndex = stageIndex;
        this.currentEventIndex = 0;
        const stage = this.stages[stageIndex];

        console.log(`[BeginningSystem] 显示阶段 ${stageIndex + 1}/${this.stages.length}: ${stage.title}`);

        // 显示第一个事件
        this.showEvent(stage, 0);
    },

    /**
     * 显示事件
     * @param {Object} stage - 阶段对象
     * @param {number} eventIndex - 事件索引
     */
    showEvent(stage, eventIndex) {
        if (eventIndex >= stage.events.length) {
            // 该阶段的所有事件已完成，进入下一阶段
            console.log(`[BeginningSystem] 阶段 "${stage.title}" 完成`);
            this.showStage(this.currentStageIndex + 1);
            return;
        }

        this.currentEventIndex = eventIndex;
        const event = stage.events[eventIndex];
        const container = document.getElementById('beginning-app');

        // 构建 HTML (使用 CSS 渐变背景)
        const html = `
            <div class="stage-container stage-${stage.id}">
                <div class="story-card glass">
                    <h2>${stage.title}</h2>
                    <div class="narrative">${stage.narrative}</div>
                    <div class="event">
                        <p>${event.text}</p>
                    </div>
                    <div class="choices">
                        ${event.choices.map((choice, i) => `
                            <button class="choice-btn" data-choice-index="${i}">
                                <div class="choice-title">${choice.text}</div>
                                <div class="choice-desc">${choice.description}</div>
                                <div class="choice-hint">${choice.hint || ''}</div>
                            </button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = html;

        // 绑定选择按钮事件
        const choiceBtns = container.querySelectorAll('.choice-btn');
        choiceBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const choiceIndex = parseInt(btn.dataset.choiceIndex);
                this.selectChoice(stage, event, choiceIndex);
            });
        });
    },

    /**
     * 处理选择
     * @param {Object} stage - 阶段对象
     * @param {Object} event - 事件对象
     * @param {number} choiceIndex - 选择索引
     */
    selectChoice(stage, event, choiceIndex) {
        const choice = event.choices[choiceIndex];

        console.log(`[BeginningSystem] 选择: ${choice.text}`);

        // 记录选择历史
        this.history.choices.push({
            stage: stage.id,
            event: event.id || `event_${this.currentEventIndex}`,
            choice: choice.id || choice.text,
            text: choice.text
        });

        // 应用效果
        this.applyEffects(choice.effects);

        // 显示结果
        this.showResult(choice, () => {
            // 下一个事件
            this.showEvent(stage, this.currentEventIndex + 1);
        });

        // 自动保存
        if (this.config.autoSave) {
            this.saveHistory();
        }
    },

    /**
     * 应用效果
     * @param {Object} effects - 效果对象
     */
    applyEffects(effects) {
        if (!effects) return;

        // 应用特质
        if (effects.traits && Array.isArray(effects.traits)) {
            effects.traits.forEach(trait => {
                if (!this.history.traits.includes(trait)) {
                    this.history.traits.push(trait);
                }
            });
            console.log('[BeginningSystem] 获得特质:', effects.traits);
        }

        // 应用属性变化
        if (effects.stats) {
            Object.entries(effects.stats).forEach(([key, value]) => {
                if (this.history.stats.hasOwnProperty(key)) {
                    this.history.stats[key] += value;
                    console.log(`[BeginningSystem] 属性变化: ${key} ${value > 0 ? '+' : ''}${value}`);
                }
            });
        }
    },

    /**
     * 显示结果
     * @param {Object} choice - 选择对象
     * @param {Function} callback - 完成后的回调
     */
    showResult(choice, callback) {
        const overlay = document.createElement('div');
        overlay.className = 'result-overlay';

        const resultText = choice.result || choice.description;
        const effectsHtml = this.formatEffects(choice.effects);

        overlay.innerHTML = `
            <div class="result-card glass">
                <h3>结果</h3>
                <p>${resultText}</p>
                ${effectsHtml ? `<div class="effects">${effectsHtml}</div>` : ''}
                <button id="continue-btn">继续</button>
            </div>
        `;

        document.body.appendChild(overlay);

        // 绑定继续按钮
        document.getElementById('continue-btn').addEventListener('click', () => {
            overlay.remove();
            callback();
        });

        // 粒子效果
        if (this.config.enableParticles && window.confetti) {
            confetti({
                particleCount: 50,
                spread: 70,
                origin: { y: 0.6 }
            });
        }
    },

    /**
     * 格式化效果显示
     * @param {Object} effects - 效果对象
     * @returns {string} HTML 字符串
     */
    formatEffects(effects) {
        if (!effects) return '';

        const parts = [];

        // 特质
        if (effects.traits && effects.traits.length > 0) {
            parts.push(`<div class="trait">🏆 获得特质: ${effects.traits.join(', ')}</div>`);
        }

        // 属性
        if (effects.stats) {
            const statsHtml = Object.entries(effects.stats).map(([key, value]) => {
                const icon = this.getStatIcon(key);
                const sign = value > 0 ? '+' : '';
                const className = value > 0 ? 'positive' : 'negative';
                return `<span class="stat-change ${className}">${icon} ${sign}${value}</span>`;
            }).join('');
            parts.push(statsHtml);
        }

        return parts.join('');
    },

    /**
     * 获取属性图标
     * @param {string} key - 属性键
     * @returns {string} 图标
     */
    getStatIcon(key) {
        const icons = {
            hair: '💇',
            body: '💪',
            gpa: '📊',
            happiness: '😊',
            network: '👥',
            money: '💰'
        };
        return icons[key] || '📊';
    },

    /**
     * 完成背景故事
     * @param {Object} initialState - 初始状态（可选，用于恢复）
     */
    complete(initialState) {
        if (!initialState) {
            // 生成初始状态
            initialState = {
                stats: {
                    hair: Math.max(0, Math.min(100, 80 + this.history.stats.hair)),
                    body: Math.max(0, Math.min(100, 70 + this.history.stats.body)),
                    gpa: Math.max(0, Math.min(5.0, 3.5 + this.history.stats.gpa)),
                    happiness: Math.max(0, Math.min(100, 75 + this.history.stats.happiness)),
                    network: Math.max(0, Math.min(100, 60 + this.history.stats.network)),
                    money: Math.max(0, 1500 + this.history.stats.money)
                },
                traits: [...this.history.traits],
                backstory: [...this.history.choices],
                timestamp: Date.now()
            };

            console.log('[BeginningSystem] 生成初始状态:', initialState);

            // 保存完成状态
            this.saveHistory(true, initialState);
        }

        // 显示完成画面
        const container = document.getElementById('beginning-app');
        container.innerHTML = `
            <div class="stage-container" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
                <div class="story-card glass">
                    <h2>🎓 2024年9月</h2>
                    <div class="narrative">
                        <p style="font-size: 1.3rem; text-align: center; margin-bottom: 20px;">
                            恭喜你，被浙江大学录取！
                        </p>
                        <p>经过多年的努力，你终于站在了浙江大学紫金港校区的门口。</p>
                        <p>你的过去塑造了现在的你：</p>
                        <div style="margin: 20px 0; padding: 20px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                            <p><strong>特质:</strong> ${initialState.traits.join(', ') || '无'}</p>
                            <p style="margin-top: 10px;"><strong>初始属性:</strong></p>
                            <p>💇 发量: ${initialState.stats.hair}% | 💪 身体: ${initialState.stats.body}%</p>
                            <p>📊 绩点: ${initialState.stats.gpa.toFixed(1)} | 😊 快乐: ${initialState.stats.happiness}%</p>
                            <p>👥 人脉: ${initialState.stats.network}% | 💰 金钱: ¥${initialState.stats.money}</p>
                        </div>
                        <p style="text-align: center; font-size: 1.2rem; margin-top: 20px;">
                            接下来的四年，你能顺利毕业吗？
                        </p>
                    </div>
                    <div style="text-align: center; margin-top: 30px;">
                        <button id="start-game-btn" style="background: var(--color-primary); border: none; border-radius: 8px; padding: 15px 40px; color: #fff; font-size: 1.2rem; cursor: pointer;">
                            开始游戏
                        </button>
                    </div>
                </div>
            </div>
        `;

        // 绑定开始按钮
        document.getElementById('start-game-btn').addEventListener('click', () => {
            if (this.onComplete) {
                this.onComplete(initialState);
            }
        });

        // 粒子效果
        if (this.config.enableParticles && window.confetti) {
            confetti({
                particleCount: 100,
                spread: 100,
                origin: { y: 0.6 }
            });
        }
    },

    /**
     * 跳过背景故事，使用默认设定
     */
    skip() {
        if (!confirm('确定要跳过背景故事吗？\n将使用默认设定开始游戏。')) {
            return;
        }

        console.log('[BeginningSystem] 跳过背景故事');

        const defaultState = {
            stats: {
                hair: 80,
                body: 70,
                gpa: 3.5,
                happiness: 75,
                network: 60,
                money: 1500
            },
            traits: ['普通青年'],
            backstory: [],
            timestamp: Date.now()
        };

        this.complete(defaultState);
    },

    /**
     * 重置历史记录
     */
    reset() {
        console.log('[BeginningSystem] 重置历史记录');

        this.history = {
            choices: [],
            traits: [],
            stats: {
                hair: 0,
                body: 0,
                gpa: 0,
                happiness: 0,
                network: 0,
                money: 0
            }
        };

        localStorage.removeItem('zju_beginning_history');
    },

    /**
     * 保存历史记录
     * @param {boolean} completed - 是否已完成
     * @param {Object} initialState - 初始状态（完成时）
     */
    saveHistory(completed = false, initialState = null) {
        const data = {
            history: this.history,
            completed: completed,
            initialState: initialState,
            timestamp: Date.now()
        };

        localStorage.setItem('zju_beginning_history', JSON.stringify(data));
        console.log('[BeginningSystem] 历史记录已保存');
    },

    /**
     * 加载历史记录
     * @returns {Object|null} 历史记录对象或 null
     */
    loadHistory() {
        try {
            const saved = localStorage.getItem('zju_beginning_history');
            if (saved) {
                const data = JSON.parse(saved);
                this.history = data.history || this.history;
                console.log('[BeginningSystem] 历史记录已加载');
                return data;
            }
        } catch (error) {
            console.error('[BeginningSystem] 加载历史记录失败:', error);
        }
        return null;
    }
};

// 注册到全局命名空间（如果存在）
if (typeof window !== 'undefined') {
    window.ZJU = window.ZJU || {};
    window.ZJU.Beginning = BeginningSystem;
    console.log('[BeginningSystem] 已注册到 window.ZJU.Beginning');
}
