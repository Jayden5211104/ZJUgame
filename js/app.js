/**
 * ZJU Simulator - 应用入口
 *
 * 整合所有模块，管理游戏生命周期
 * 支持 yb 分支的 NPC、学期目标、特殊结局功能
 */

class App {
    constructor() {
        // 子系统实例
        this.eventSystem = null;
        this.timeSystem = null;
        this.uiManager = null;
        this.mapRenderer = null;

        // yb 功能系统
        this.semesterGoalSystem = null;
        this.endingSystem = null;

        // 主题管理器
        this.themeManager = null;

        // AI 系统
        this.aiClient = null;
        this.aiEventBridge = null;

        // 游戏状态
        this.gameState = {
            hair: 80,
            body: 70,
            gpa: 3.5,
            happiness: 75,
            network: 60,
            money: 1500,
            week: 1,
            totalWeeks: 160,
            year: 2024,
            month: 9,
            currentDay: 0,
            grade: 1,
            semester: 'fall',
            phase: 'start',
            isPlaying: false,
            weekEvents: [],
            weekStatChanges: { hair: 0, body: 0, gpa: 0, happiness: 0, network: 0, money: 0 },
            lowGpaCount: 0,
            currentEvent: null,
            // yb 功能状态
            playerName: '新生',
            currentSemesterGoal: null,
            semesterGoalSelected: false
        };

        // 备用事件数据
        this.backupEvents = {
            food: [{
                id: "e1", title: "早八赶课干饭危机",
                trigger: { probability: 0.5 },
                location: { icon: "🏪" },
                scene: { text: "早八第一节是高数课，你起晚了...", tags: ["学渣粽"] },
                choices: [
                    { id: "c1", text: "买学渣粽", hint: "快速搞定", result: { text: "你狼吞虎咽地啃完学渣粽", effects: { body: 10, happiness: 5, money: -5 } } },
                    { id: "c2", text: "冲食堂", hint: "赌一把", result: { text: "迟到被点名", effects: { body: -5, happiness: -10, money: -8 } } }
                ]
            }],
            study: [{
                id: "e2", title: "考试周刷夜",
                trigger: { probability: 0.5 },
                location: { icon: "📚" },
                scene: { text: "考试周来临，知识点太多...", tags: ["考试周"] },
                choices: [
                    { id: "c1", text: "熬夜复习", hint: "拼了", result: { text: "知识点记住了！", effects: { gpa: 0.2, hair: -10, body: -5 } } },
                    { id: "c2", text: "早睡早起", hint: "养精蓄锐", result: { text: "状态不错但复习不完", effects: { happiness: 5, body: 5, gpa: -0.1 } } }
                ]
            }],
            social: [{
                id: "e3", title: "室友约饭",
                trigger: { probability: 0.4 },
                location: { icon: "🍜" },
                scene: { text: "室友说今晚去堕落街撸串...", tags: ["社交"] },
                choices: [
                    { id: "c1", text: "一起去", hint: "增进感情", result: { text: "吃得很开心！", effects: { network: 10, happiness: 10, money: -30 } } },
                    { id: "c2", text: "婉拒", hint: "省钱", result: { text: "室友有点失望", effects: { network: -5, money: 0 } } }
                ]
            }],
            life: [], cc98: [], special: []
        };
    }

    /**
     * 初始化应用
     */
    async init() {
        console.log('[App] 开始初始化...');

        // 初始化子系统
        this.eventSystem = new EventSystem();
        this.timeSystem = new TimeSystem();
        this.uiManager = new UIManager();
        this.mapRenderer = new MapRenderer();

        // 初始化 yb 功能系统
        if (typeof SemesterGoalSystem !== 'undefined') {
            this.semesterGoalSystem = new SemesterGoalSystem();
        }
        if (typeof EndingSystem !== 'undefined') {
            this.endingSystem = new EndingSystem();
        }

        // 初始化主题管理器
        if (typeof ThemeManager !== 'undefined') {
            this.themeManager = new ThemeManager();
            this.themeManager.init();
        }

        // 初始化 AI 系统
        if (typeof AIClient !== 'undefined') {
            this.aiClient = new AIClient();
            await this.aiClient.init();

            if (typeof AIEventBridge !== 'undefined') {
                this.aiEventBridge = new AIEventBridge(this.eventSystem, this.aiClient);
                await this.aiEventBridge.init();
            }
        }

        // 初始化 UI
        this.uiManager.init();
        this.bindUICallbacks();

        // 绑定开始按钮
        const startBtn = document.querySelector('.start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => this.onStartButtonClick());
        }

        console.log('[App] 初始化完成');
    }

    /**
     * 开始按钮点击处理
     * 先运行 beginning 模块，完成后再开始游戏
     */
    onStartButtonClick() {
        // 获取玩家名字
        const playerNameInput = document.getElementById('player-name-input');
        if (playerNameInput) {
            this.gameState.playerName = playerNameInput.value.trim() || '新生';
        }

        // 检查是否有 beginning 模块
        if (window.startBeginning) {
            // 隐藏开始界面，显示 beginning
            this.uiManager.hideStartScreen();

            window.startBeginning((initialState) => {
                if (initialState) {
                    this.applyInitialState(initialState);
                }
                this.startGame(true); // 跳过再次应用初始状态
            });
        } else {
            this.startGame();
        }
    }

    /**
     * 绑定 UI 回调
     */
    bindUICallbacks() {
        this.uiManager.onWeekStart = () => this.beginWeek();
        this.uiManager.onChoiceSelect = (index) => this.selectChoice(index);
        this.uiManager.onResultContinue = () => this.closeResult();
        this.uiManager.onNextWeek = () => this.startNextWeek();
        this.uiManager.onRestart = () => this.restartGame();

        // 地图点击回调
        this.mapRenderer.onLocationClick = (location) => {
            console.log('[App] 点击地点:', location.name);
        };
    }

    /**
     * 加载游戏数据
     */
    async loadGameData() {
        try {
            const loadPromises = [
                this.eventSystem.load(),
                this.timeSystem.load()
            ];

            // 加载 yb 功能数据
            if (this.semesterGoalSystem) {
                loadPromises.push(this.semesterGoalSystem.load());
            }
            if (this.endingSystem) {
                loadPromises.push(this.endingSystem.load());
            }

            await Promise.all(loadPromises);

            // 调试：输出加载的事件数量
            let totalEvents = 0;
            for (const cat in this.eventSystem.events) {
                const count = this.eventSystem.events[cat]?.length || 0;
                console.log(`[App] ${cat}: ${count} 个事件`);
                totalEvents += count;
            }
            console.log(`[App] 数据加载完成，共 ${totalEvents} 个事件`);

            if (totalEvents === 0) {
                console.warn('[App] 没有加载到任何事件，使用备用数据');
                this.useBackupData();
            }
        } catch (e) {
            console.warn('[App] 数据加载失败，使用备用数据', e);
            this.useBackupData();
        }
    }

    /**
     * 使用备用事件数据
     */
    useBackupData() {
        this.eventSystem.events = this.backupEvents;
        for (const cat in this.backupEvents) {
            this.backupEvents[cat].forEach(e => {
                this.eventSystem.eventIndex.set(e.id, e);
            });
        }
        this.eventSystem.loaded = true;
    }

    /**
     * 应用初始状态（来自 Beginning 模块）
     */
    applyInitialState(initialState) {
        if (!initialState) return;

        console.log('[App] 应用初始状态:', initialState);

        // 应用属性
        if (initialState.stats) {
            Object.assign(this.gameState, initialState.stats);
            console.log('[App] 初始属性已应用');
        }

        // 保存特质（可用于事件权重）
        if (initialState.traits) {
            this.gameState.traits = initialState.traits;
            console.log('[App] 特质:', initialState.traits);
        }

        // 记录背景故事（可选）
        if (initialState.backstory && initialState.backstory.length > 0) {
            this.gameState.backstory = initialState.backstory;
            console.log('[App] 背景故事已记录');
        }

        // 更新 UI
        if (this.uiManager) {
            this.updateUI();
        }
    }

    /**
     * 开始游戏
     * @param {boolean} skipInitialState - 是否跳过应用初始状态（从 beginning 来的已经应用过了）
     */
    async startGame(skipInitialState = false) {
        // 获取玩家名字 (yb功能)
        const playerNameInput = document.getElementById('player-name-input');
        if (playerNameInput && !this.gameState.playerName) {
            this.gameState.playerName = playerNameInput.value.trim() || '新生';
        }

        await this.loadGameData();

        // 检查是否有待应用的初始状态
        if (!skipInitialState) {
            const savedState = localStorage.getItem('zju_initial_state');
            if (savedState) {
                try {
                    const initialState = JSON.parse(savedState);
                    this.applyInitialState(initialState);
                } catch (e) {
                    console.warn('[App] 初始状态解析失败', e);
                }
            } else if (window.pendingInitialState) {
                this.applyInitialState(window.pendingInitialState);
                window.pendingInitialState = null;
            }
        }

        this.uiManager.hideStartScreen();
        this.gameState.isPlaying = true;

        // 初始化地图
        await this.mapRenderer.init();

        // 更新 UI
        this.updateUI();

        // 显示周开始界面
        this.showWeekStart();
    }

    /**
     * 重新开始游戏
     */
    restartGame() {
        Object.assign(this.gameState, {
            hair: 80, body: 70, gpa: 3.5, happiness: 75, network: 60, money: 1500,
            week: 1, year: 2024, month: 9, currentDay: 0, grade: 1, semester: 'fall',
            phase: 'start', isPlaying: true,
            weekEvents: [],
            weekStatChanges: { hair: 0, body: 0, gpa: 0, happiness: 0, network: 0, money: 0 },
            lowGpaCount: 0, currentEvent: null,
            // yb 功能状态重置
            currentSemesterGoal: null,
            semesterGoalSelected: false
        });

        if (this.eventSystem) this.eventSystem.reset();
        if (this.timeSystem) this.timeSystem.reset();
        if (this.semesterGoalSystem) this.semesterGoalSystem.reset();

        this.uiManager.hideGameOver();
        this.uiManager.hideVictory();

        // 隐藏特殊结局模态框
        const specialEndingModal = document.getElementById('special-ending-modal');
        if (specialEndingModal) {
            specialEndingModal.classList.remove('active');
        }

        this.updateUI();
        this.showWeekStart();
    }

    /**
     * 更新 UI
     */
    updateUI() {
        this.uiManager.updateStats(this.gameState);
        this.uiManager.updateTime(this.gameState.week, this.getSemesterName());
    }

    /**
     * 获取学期名称
     */
    getSemesterName() {
        const gradeNames = ['大一', '大二', '大三', '大四'];
        const grade = gradeNames[Math.min(this.gameState.grade - 1, 3)];
        const sem = this.gameState.semester === 'fall' ? '秋' : '春';
        return grade + '·' + sem;
    }

    /**
     * 显示周开始界面
     */
    showWeekStart() {
        this.gameState.phase = 'weekStart';
        this.gameState.weekStatChanges = { hair: 0, body: 0, gpa: 0, happiness: 0, network: 0, money: 0 };

        // 重置 AI 事件周计数
        if (this.aiEventBridge) {
            this.aiEventBridge.resetWeekCounter();
        }

        // 检查是否学期第一周（yb功能：学期目标选择）
        const isFirstWeekOfSemester = (this.gameState.week - 1) % 16 === 0;

        if (isFirstWeekOfSemester && this.semesterGoalSystem && this.semesterGoalSystem.loaded) {
            // 显示学期目标选择
            if (typeof showSemesterGoalSelection === 'function') {
                showSemesterGoalSelection();
                return;
            }
        }

        this.uiManager.showWeekStart(this.gameState.week, this.getSemesterName());
    }

    /**
     * 开始本周
     */
    beginWeek() {
        this.uiManager.hideWeekStart();
        this.startExecutionPhase();
    }

    /**
     * 开始执行阶段
     */
    async startExecutionPhase() {
        this.gameState.phase = 'execution';
        this.gameState.currentDay = 0;

        // 刷新地图尺寸
        this.mapRenderer.invalidateSize();

        // 生成本周事件
        await this.generateWeekEvents();

        // 开始第一天
        this.runDay();
    }

    /**
     * 生成本周事件
     */
    async generateWeekEvents() {
        this.gameState.weekEvents = [];
        const minEvents = 3;
        let eventCount = 0;

        for (let d = 0; d < 7; d++) {
            const dayEvents = [];
            let prob = d < 5 ? 0.5 : 0.7; // 周末事件概率更高

            const needMoreEvents = eventCount < minEvents && (7 - d) <= (minEvents - eventCount);

            if (needMoreEvents || Math.random() < prob) {
                const event = await this.selectRandomEvent();
                if (event) {
                    dayEvents.push(event);
                    eventCount++;
                }
            }
            this.gameState.weekEvents[d] = dayEvents;
        }
        console.log(`[App] 本周生成 ${eventCount} 个事件`);
    }

    /**
     * 随机选择事件
     */
    async selectRandomEvent() {
        // 尝试使用 AI 事件桥接器
        if (this.aiEventBridge) {
            const context = {
                week: this.gameState.week,
                semester: this.gameState.semester,
                grade: this.gameState.grade,
                stats: {
                    hair: this.gameState.hair,
                    body: this.gameState.body,
                    gpa: this.gameState.gpa,
                    happiness: this.gameState.happiness,
                    network: this.gameState.network,
                    money: this.gameState.money
                }
            };

            // 随机选择一个地点类型
            const locationTypes = ['study', 'food', 'social', 'life'];
            const locationType = locationTypes[Math.floor(Math.random() * locationTypes.length)];

            const event = await this.aiEventBridge.getEvent(locationType, context);
            if (event) {
                console.log(`[App] 选中事件 (via Bridge): ${event.title}`);
                return event;
            }
        }

        // 回退到静态事件选择
        if (!this.eventSystem?.events) {
            console.warn('[App] eventSystem.events 不存在');
            return null;
        }

        const categories = Object.keys(this.eventSystem.events)
            .filter(k => this.eventSystem.events[k]?.length > 0);

        if (categories.length === 0) {
            console.warn('[App] 没有可用事件分类');
            return null;
        }

        // 应用学期目标事件修正（yb功能）
        let eventModifiers = {};
        if (this.semesterGoalSystem) {
            eventModifiers = this.semesterGoalSystem.getEventModifiers() || {};
        }

        // 根据修正权重选择分类
        const weightedCategories = [];
        categories.forEach(cat => {
            const modifier = eventModifiers[cat] || 1.0;
            const weight = Math.max(0.1, modifier);
            for (let i = 0; i < Math.round(weight * 10); i++) {
                weightedCategories.push(cat);
            }
        });

        const cat = weightedCategories[Math.floor(Math.random() * weightedCategories.length)];
        const events = this.eventSystem.events[cat];
        const event = events[Math.floor(Math.random() * events.length)];

        console.log(`[App] 选中事件: ${event?.title}`);
        return event;
    }

    /**
     * 运行当天
     */
    runDay() {
        this.uiManager.updateDayProgress(this.gameState.currentDay);

        const dayEvents = this.gameState.weekEvents[this.gameState.currentDay];

        if (dayEvents && dayEvents.length > 0) {
            setTimeout(() => this.showEvent(dayEvents[0]), 300);
        } else {
            setTimeout(() => this.nextDay(), 600);
        }
    }

    /**
     * 显示事件
     */
    showEvent(event) {
        this.gameState.currentEvent = event;
        this.uiManager.showEventCard(event);
    }

    /**
     * 选择选项
     */
    selectChoice(index) {
        const choice = this.gameState.currentEvent.choices[index];
        if (!choice) return;

        const result = choice.result;
        const eventTitle = this.gameState.currentEvent.title;

        this.uiManager.hideEventCard();

        // 应用效果
        if (result.effects) {
            this.applyEffects(result.effects);
        }

        // 显示结果卡片
        this.uiManager.showResultCard(result, eventTitle);

        // 更新 UI
        this.updateUI();

        // 检查游戏结束
        this.checkGameOver();
    }

    /**
     * 应用效果
     */
    applyEffects(effects) {
        for (const stat in effects) {
            const value = effects[stat];
            if (value === 0) continue;

            // 记录周变化
            this.gameState.weekStatChanges[stat] = (this.gameState.weekStatChanges[stat] || 0) + value;

            // 应用到状态
            if (stat === 'hair') {
                this.gameState.hair = Math.max(0, Math.min(100, this.gameState.hair + value));
            } else if (stat === 'body') {
                this.gameState.body = Math.max(0, Math.min(100, this.gameState.body + value));
            } else if (stat === 'gpa') {
                this.gameState.gpa = Math.max(0, Math.min(5, this.gameState.gpa + value));
            } else if (stat === 'happiness') {
                this.gameState.happiness = Math.max(0, Math.min(100, this.gameState.happiness + value));
            } else if (stat === 'network') {
                this.gameState.network = Math.max(0, Math.min(100, this.gameState.network + value));
            } else if (stat === 'money') {
                this.gameState.money = Math.max(0, this.gameState.money + value);
            }

            // 显示浮动数字
            this.uiManager.showFloatNumber(stat, value);
        }
    }

    /**
     * 关闭结果，进入下一天
     */
    closeResult() {
        this.uiManager.hideResultCard();
        this.nextDay();
    }

    /**
     * 进入下一天
     */
    nextDay() {
        this.gameState.currentDay++;

        if (this.gameState.currentDay >= 7) {
            this.endWeek();
        } else {
            this.runDay();
        }
    }

    /**
     * 结束本周
     */
    endWeek() {
        this.gameState.phase = 'summary';
        this.uiManager.showWeekSummary(
            this.gameState.week,
            this.gameState,
            this.gameState.weekStatChanges
        );
    }

    /**
     * 开始下一周
     */
    startNextWeek() {
        this.uiManager.hideWeekSummary();
        this.gameState.week++;

        // 每4周约1个月
        if (this.gameState.week % 4 === 0) {
            this.gameState.month++;
            if (this.gameState.month > 12) {
                this.gameState.month = 1;
                this.gameState.year++;
            }
            // 发生活费（非寒暑假）
            if (this.gameState.month !== 1 && this.gameState.month !== 7) {
                this.gameState.money += 1500;
                this.uiManager.showFloatNumber('money', 1500);
            }
        }

        this.updateSemester();

        // 检查是否毕业
        if (this.gameState.week > this.gameState.totalWeeks) {
            this.showVictory();
            return;
        }

        // 检查游戏结束
        if (this.checkGameOver()) return;

        this.updateUI();
        this.showWeekStart();
    }

    /**
     * 更新学期
     */
    updateSemester() {
        const oldSemester = this.gameState.semester;
        this.gameState.semester = (this.gameState.month >= 9 || this.gameState.month === 1) ? 'fall' : 'spring';
        this.gameState.grade = Math.min(this.gameState.year - 2024 + 1, 4);

        if (oldSemester !== this.gameState.semester) {
            this.processSemesterEnd();
        }
    }

    /**
     * 处理学期结束
     */
    processSemesterEnd() {
        // 学期结束随机绩点波动
        const gpaChange = (Math.random() - 0.5) * 0.4;
        this.gameState.gpa = Math.max(0, Math.min(5, this.gameState.gpa + gpaChange));
        this.uiManager.showFloatNumber('gpa', gpaChange);

        if (this.gameState.gpa < 1.5) {
            this.gameState.lowGpaCount++;
            if (this.gameState.lowGpaCount >= 2) {
                this.showGameOver('📉', '学业警告', '连续两学期绩点低于1.5，教务处来信：建议转学到隔壁技校');
            }
        } else {
            this.gameState.lowGpaCount = 0;
        }
    }

    /**
     * 检查游戏结束
     */
    checkGameOver() {
        let icon = '💀', subtitle = '', message = '';

        if (this.gameState.hair <= 0) {
            icon = '👨‍🦲';
            subtitle = '秃顶退学';
            message = '你的最后一根头发在通宵自习室悄然离去...辅导员建议你休学调养';
        } else if (this.gameState.body <= 0) {
            icon = '🏥';
            subtitle = '体测挂科';
            message = '体测成绩不合格，你被体育部请去喝茶后再也没回来';
        } else if (this.gameState.happiness <= 0) {
            icon = '😢';
            subtitle = '精神崩溃';
            message = '你决定退学回家种地，浙大的卷不适合你';
        } else if (this.gameState.network <= 0) {
            icon = '🤖';
            subtitle = '社会性死亡';
            message = '你已经三个月没和人说过话，室友开始怀疑你是AI生成的';
        } else if (this.gameState.money <= 0) {
            icon = '💸';
            subtitle = '饿死了';
            message = '你饿着肚子倒在了去食堂的路上...最后一个念头是：学渣粽真香';
        } else {
            return false;
        }

        this.showGameOver(icon, subtitle, message);
        return true;
    }

    /**
     * 显示游戏结束
     */
    showGameOver(icon, subtitle, message) {
        this.gameState.isPlaying = false;
        this.uiManager.showGameOver(icon, subtitle, message);
    }

    /**
     * 显示胜利
     */
    showVictory() {
        this.gameState.isPlaying = false;

        // 检查特殊结局（yb功能）
        if (this.endingSystem && typeof showSpecialEnding === 'function') {
            const specialEnding = this.endingSystem.checkSpecialEndings(this.gameState);
            if (specialEnding) {
                showSpecialEnding(specialEnding);
                return;
            }
        }

        this.uiManager.showVictory(this.gameState);
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
    window.app.init();
});

// 导出全局访问接口（供 yb 功能 UI 模块使用）
window.getGameState = () => window.app?.gameState;
window.updateUI = () => window.app?.updateUI();
window.showWeekStart = () => window.app?.showWeekStart();
window.applyEffects = (effects) => window.app?.applyEffects(effects);
window.runDay = () => window.app?.runDay();
window.beginWeek = () => window.app?.beginWeek();
window.getSemesterName = () => window.app?.getSemesterName();
window.showNextEvent = () => {
    const dayEvents = window.app?.gameState?.weekEvents[window.app?.gameState?.currentDay];
    if (dayEvents && dayEvents.length > 0) {
        setTimeout(() => window.app?.showEvent(dayEvents[0]), 300);
    } else {
        setTimeout(() => window.app?.nextDay(), 600);
    }
};

// 全局变量（供 yb 功能 UI 模块直接访问）
// 使用 getter 确保获取最新值
Object.defineProperty(window, 'gameState', {
    get: () => window.app?.gameState,
    configurable: true
});
Object.defineProperty(window, 'semesterGoalSystem', {
    get: () => window.app?.semesterGoalSystem,
    configurable: true
});
Object.defineProperty(window, 'endingSystem', {
    get: () => window.app?.endingSystem,
    configurable: true
});

// 属性名称映射
window.statNames = {
    gpa: '绩点',
    body: '体力',
    happiness: '快乐',
    network: '人脉',
    money: '金钱',
    hair: '发量'
};

// 属性图标映射
window.statIcons = {
    hair: '💇',
    body: '💪',
    gpa: '📊',
    happiness: '😊',
    network: '👥',
    money: '💰'
};

// 更多全局函数
window.restartGame = () => window.app?.restartGame();
window.startNextWeek = () => window.app?.startNextWeek();
window.nextDay = () => window.app?.nextDay();

// applyEffect 单个效果应用（供 NPCUI 使用）
window.applyEffect = (stat, value) => {
    if (window.app) {
        const effects = {};
        effects[stat] = value;
        window.app.applyEffects(effects);
    }
};

// 更多游戏流程函数
window.checkGameOver = () => window.app?.checkGameOver();
window.showGameOver = (icon, subtitle, message) => window.app?.showGameOver(icon, subtitle, message);
window.showVictory = () => window.app?.showVictory();
