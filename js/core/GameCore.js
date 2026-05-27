/**
 * ZJU Simulator - 游戏核心
 *
 * 整合事件系统、时间系统、状态管理
 */

class GameCore {
    constructor() {
        // 子系统
        this.eventSystem = new EventSystem();
        this.timeSystem = new TimeSystem();

        // 玩家状态
        this.stats = {
            hair: 80,       // 发量
            body: 70,       // 体力
            happiness: 75,  // 心情
            network: 60,    // 社交
            money: 1500,    // 金钱
            gpa: 3.5        // 绩点（学期末结算）
        };

        // 学期累计
        this.semesterStats = {
            studyEffort: 50,    // 学习投入度
            lowGpaCount: 0      // 连续低绩点学期数
        };

        // 当前事件
        this.currentEvent = null;

        // 事件历史日志
        this.eventLog = [];

        // 游戏状态
        this.isPlaying = false;
        this.isGameOver = false;
        this.gameOverReason = null;

        // 死亡消息
        this.deathMessages = null;

        // UI回调
        this.onUpdate = null;
        this.onEvent = null;
        this.onGameOver = null;
        this.onGraduate = null;
    }

    /**
     * 初始化游戏
     */
    async init() {
        // 加载事件和日历
        await Promise.all([
            this.eventSystem.load(),
            this.timeSystem.load()
        ]);

        // 加载死亡消息
        if (this.timeSystem.calendar?.deathConditions) {
            this.deathMessages = this.timeSystem.calendar.deathConditions;
        }

        // 应用初始状态
        if (this.timeSystem.calendar?.initialStats) {
            Object.assign(this.stats, this.timeSystem.calendar.initialStats);
        }

        // 注册时间系统钩子
        this.registerTimeHooks();

        console.log('[GameCore] 初始化完成');
        return true;
    }

    /**
     * 注册时间系统钩子
     */
    registerTimeHooks() {
        // 每周结束
        this.timeSystem.on('onWeekChange', (state) => {
            this.applyWeeklyDecay();
            this.checkRandomEvent();
        });

        // 学期结束
        this.timeSystem.on('onSemesterEnd', (state) => {
            this.processSemesterEnd();
        });

        // 特殊周
        this.timeSystem.on('onSpecialWeek', (data) => {
            this.handleSpecialWeek(data);
        });

        // 毕业
        this.timeSystem.on('onGraduate', (state) => {
            this.handleGraduation();
        });
    }

    /**
     * 开始游戏
     */
    start() {
        this.isPlaying = true;
        this.isGameOver = false;
        this.addLog('欢迎来到浙江大学紫金港校区！你的大学生存之旅开始了...');
        this.triggerUpdate();
    }

    /**
     * 设置当前槽位
     */
    setSlot(slotId) {
        this.eventSystem.setSlot(slotId);

        // 应用槽位属性修正
        const modifiers = this.eventSystem.getSlotModifiers();
        // 修正会在时间推进时生效
    }

    /**
     * 在地点触发事件
     */
    triggerLocationEvent(locationType) {
        if (!this.isPlaying || this.isGameOver) return null;

        const context = {
            ...this.timeSystem.getState(),
            locationType,
            stats: this.stats
        };

        const event = this.eventSystem.triggerEvent(locationType, context);

        if (event) {
            this.currentEvent = event;
            if (this.onEvent) {
                this.onEvent(event);
            }
            return event;
        }

        // 没有匹配的数据事件，返回 null 让 UI 使用默认事件
        return null;
    }

    /**
     * 处理玩家选择
     */
    handleChoice(choiceId) {
        if (!this.currentEvent) return;

        const choice = this.currentEvent.choices?.find(c => c.id === choiceId);
        if (!choice) return;

        // 应用效果
        const effects = choice.result?.effects || {};
        this.applyEffects(effects);

        // 记录日志
        const resultText = choice.result?.text || choice.text;
        this.addLog(`${this.currentEvent.title}：${resultText}`);

        // 清除当前事件
        this.currentEvent = null;

        // 推进时间
        this.timeSystem.advanceTimeSlot();

        // 检查死亡
        this.checkGameOver();

        // 更新 UI
        this.triggerUpdate();
    }

    /**
     * 跳过当前事件/时间段
     */
    skipTimeSlot() {
        this.currentEvent = null;
        this.timeSystem.advanceTimeSlot();
        this.addLog('度过了平静的时光');
        this.triggerUpdate();
    }

    /**
     * 应用效果到属性
     */
    applyEffects(effects) {
        const statMap = {
            hair: 'hair',
            body: 'body',
            happiness: 'happiness',
            network: 'network',
            money: 'money',
            gpa: 'gpa',
            studyEffort: 'studyEffort'
        };

        Object.entries(effects).forEach(([key, value]) => {
            if (key === 'studyEffort') {
                this.semesterStats.studyEffort = Math.max(0, Math.min(100,
                    this.semesterStats.studyEffort + value));
            } else if (this.stats.hasOwnProperty(key)) {
                const max = key === 'gpa' ? 5 : (key === 'money' ? Infinity : 100);
                const min = key === 'money' ? -1000 : 0;
                this.stats[key] = Math.max(min, Math.min(max, this.stats[key] + value));
            }
        });
    }

    /**
     * 每周自然衰减
     */
    applyWeeklyDecay() {
        // 基础衰减
        this.stats.happiness = Math.max(0, this.stats.happiness - 5);
        this.stats.body = Math.max(0, this.stats.body - 3);
        this.stats.network = Math.max(0, this.stats.network - 4);

        // 槽位修正
        const modifiers = this.eventSystem.getSlotModifiers();
        Object.entries(modifiers).forEach(([key, value]) => {
            if (this.stats.hasOwnProperty(key)) {
                this.stats[key] = Math.max(0, Math.min(100, this.stats[key] + value));
            }
        });

        // 每月生活费
        if (this.timeSystem.week % 4 === 0) {
            const income = this.timeSystem.calendar?.monthlyIncome;
            if (income) {
                this.stats.money += income.livingExpense || 1500;
                // 奖学金概率
                if (Math.random() < (income.scholarshipChance || 0.1)) {
                    this.stats.money += income.scholarshipAmount || 3000;
                    this.addLog('🎉 获得奖学金！');
                }
            }
        }
    }

    /**
     * 检查随机事件
     */
    checkRandomEvent() {
        const config = this.timeSystem.getDailyEventConfig();
        if (Math.random() < config.base) {
            // 有概率触发随机事件
            // 这里可以从事件系统获取随机事件
            // 暂时用简单逻辑
        }
    }

    /**
     * 处理特殊周
     */
    handleSpecialWeek(data) {
        switch (data.type) {
            case 'military':
                this.addLog('🎖️ 军训周开始！准备接受烈日的考验...');
                break;
            case 'midterm':
                this.addLog('📝 期中考试周！图书馆座位开始紧张...');
                break;
            case 'final':
                this.addLog('📚 期末考试周！这是最后的战斗...');
                break;
        }
    }

    /**
     * 学期结束处理
     */
    processSemesterEnd() {
        // 根据学习投入度计算绩点变化
        const effort = this.semesterStats.studyEffort;
        let gpaChange = 0;

        if (effort >= 80) {
            gpaChange = Math.random() * 0.3 + 0.1;
        } else if (effort >= 60) {
            gpaChange = Math.random() * 0.2 - 0.05;
        } else if (effort >= 40) {
            gpaChange = Math.random() * 0.2 - 0.15;
        } else if (effort >= 20) {
            gpaChange = Math.random() * 0.3 - 0.35;
        } else {
            gpaChange = Math.random() * 0.3 - 0.5;
        }

        this.stats.gpa = Math.max(0, Math.min(5, this.stats.gpa + gpaChange));
        this.addLog(`📊 学期结束！绩点变化: ${gpaChange >= 0 ? '+' : ''}${gpaChange.toFixed(2)}`);

        // 检查学业警告
        if (this.stats.gpa < 1.5) {
            this.semesterStats.lowGpaCount++;
            this.addLog('⚠️ 收到学业警告！');
            if (this.semesterStats.lowGpaCount >= 2) {
                this.triggerGameOver('gpa');
            }
        } else {
            this.semesterStats.lowGpaCount = 0;
        }

        // 重置学期累计
        this.semesterStats.studyEffort = 50;
    }

    /**
     * 处理毕业
     */
    handleGraduation() {
        this.isPlaying = false;
        this.addLog('🎓 恭喜！你成功从浙江大学毕业了！');

        if (this.onGraduate) {
            this.onGraduate({
                stats: this.stats,
                totalWeeks: this.timeSystem.totalWeeks
            });
        }
    }

    /**
     * 检查游戏结束条件
     */
    checkGameOver() {
        const conditions = this.deathMessages || {};

        if (this.stats.hair <= (conditions.hair?.threshold ?? 0)) {
            this.triggerGameOver('hair');
        } else if (this.stats.body <= (conditions.body?.threshold ?? 0)) {
            this.triggerGameOver('body');
        } else if (this.stats.happiness <= (conditions.happiness?.threshold ?? 0)) {
            this.triggerGameOver('happiness');
        } else if (this.stats.network <= (conditions.network?.threshold ?? 0)) {
            this.triggerGameOver('network');
        } else if (this.stats.money <= (conditions.money?.threshold ?? -500)) {
            this.triggerGameOver('money');
        }
    }

    /**
     * 触发游戏结束
     */
    triggerGameOver(reason) {
        this.isPlaying = false;
        this.isGameOver = true;
        this.gameOverReason = reason;

        if (this.onGameOver) {
            this.onGameOver({
                reason,
                stats: this.stats,
                timeState: this.timeSystem.getState()
            });
        }
    }

    /**
     * 添加日志
     */
    addLog(message) {
        const timeState = this.timeSystem.getState();
        const entry = {
            time: `${timeState.year}年${timeState.month}月`,
            message
        };
        this.eventLog.unshift(entry);

        // 限制日志数量
        if (this.eventLog.length > 50) {
            this.eventLog.pop();
        }
    }

    /**
     * 触发 UI 更新
     */
    triggerUpdate() {
        if (this.onUpdate) {
            this.onUpdate({
                stats: this.stats,
                timeState: this.timeSystem.getState(),
                semesterStats: this.semesterStats,
                eventLog: this.eventLog
            });
        }
    }

    /**
     * 重新开始游戏
     */
    restart() {
        // 重置状态
        const initialStats = this.timeSystem.calendar?.initialStats || {};
        this.stats = {
            hair: initialStats.hair || 80,
            body: initialStats.body || 70,
            happiness: initialStats.happiness || 75,
            network: initialStats.network || 60,
            money: initialStats.money || 1500,
            gpa: initialStats.gpa || 3.5
        };

        this.semesterStats = {
            studyEffort: 50,
            lowGpaCount: 0
        };

        this.currentEvent = null;
        this.eventLog = [];
        this.isGameOver = false;
        this.gameOverReason = null;

        // 重置子系统
        this.eventSystem.reset();
        this.timeSystem.reset();

        // 开始
        this.start();
    }

    /**
     * 获取当前游戏状态（用于存档）
     */
    getState() {
        return {
            stats: { ...this.stats },
            semesterStats: { ...this.semesterStats },
            timeState: this.timeSystem.getState(),
            triggeredEvents: Array.from(this.eventSystem.triggeredEvents),
            eventLog: [...this.eventLog]
        };
    }

    /**
     * 加载游戏状态（读档）
     */
    loadState(state) {
        if (state.stats) Object.assign(this.stats, state.stats);
        if (state.semesterStats) Object.assign(this.semesterStats, state.semesterStats);
        if (state.eventLog) this.eventLog = state.eventLog;
        if (state.triggeredEvents) {
            state.triggeredEvents.forEach(id => this.eventSystem.triggeredEvents.add(id));
        }
        // timeState 需要额外处理
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameCore;
}
