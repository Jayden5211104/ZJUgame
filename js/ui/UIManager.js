/**
 * ZJU Simulator - UI 管理器
 *
 * 负责所有 UI 状态更新、事件卡片显示、结果展示、动画效果
 */

class UIManager {
    constructor() {
        // DOM 元素缓存
        this.elements = {};

        // 状态图标映射
        this.statIcons = {
            hair: '💇',
            body: '💪',
            gpa: '📊',
            happiness: '😊',
            network: '👥',
            money: '💰'
        };

        // 当前显示状态
        this.isEventVisible = false;
        this.isResultVisible = false;

        // 回调函数
        this.onChoiceSelect = null;
        this.onResultContinue = null;
        this.onWeekStart = null;
        this.onNextWeek = null;
        this.onRestart = null;
    }

    /**
     * 初始化 UI 管理器
     */
    init() {
        this.cacheElements();
        this.bindEvents();
        this.initStartScreenParticles();
        console.log('[UIManager] 初始化完成');
    }

    /**
     * 缓存 DOM 元素引用
     */
    cacheElements() {
        // 状态栏
        this.elements.hairBar = document.getElementById('hair-bar');
        this.elements.hairValue = document.getElementById('hair-value');
        this.elements.bodyBar = document.getElementById('body-bar');
        this.elements.bodyValue = document.getElementById('body-value');
        this.elements.gpaBar = document.getElementById('gpa-bar');
        this.elements.gpaValue = document.getElementById('gpa-value');
        this.elements.happinessBar = document.getElementById('happiness-bar');
        this.elements.happinessValue = document.getElementById('happiness-value');
        this.elements.networkBar = document.getElementById('network-bar');
        this.elements.networkValue = document.getElementById('network-value');
        this.elements.moneyValue = document.getElementById('money-value');

        // 时间面板
        this.elements.weekNum = document.getElementById('week-num');
        this.elements.semesterName = document.getElementById('semester-name');
        this.elements.dayItems = document.querySelectorAll('.day-item');

        // 周开始
        this.elements.weekStart = document.getElementById('week-start');
        this.elements.weekStartTitle = document.getElementById('week-start-title');
        this.elements.weekStartSubtitle = document.getElementById('week-start-subtitle');
        this.elements.weekStartBtn = document.querySelector('.week-start-btn');

        // 执行阶段
        this.elements.executionPhase = document.getElementById('execution-phase');
        this.elements.waitingPrompt = document.getElementById('waiting-prompt');

        // 事件卡片
        this.elements.eventCardWrapper = document.getElementById('event-card-wrapper');
        this.elements.eventCardContent = document.getElementById('event-card-content');

        // 结果卡片
        this.elements.resultCardWrapper = document.getElementById('result-card-wrapper');
        this.elements.resultCardContent = document.getElementById('result-card-content');

        // 周总结
        this.elements.weekSummary = document.getElementById('week-summary');
        this.elements.summaryContent = document.getElementById('summary-content');

        // 游戏结束/胜利
        this.elements.gameOver = document.getElementById('game-over');
        this.elements.gameOverIcon = document.getElementById('game-over-icon');
        this.elements.gameOverSubtitle = document.getElementById('game-over-subtitle');
        this.elements.gameOverMessage = document.getElementById('game-over-message');
        this.elements.victory = document.getElementById('victory');
        this.elements.victoryMessage = document.getElementById('victory-message');

        // 屏幕切换
        this.elements.startScreen = document.getElementById('start-screen');
        this.elements.gameContainer = document.getElementById('game-container');
    }

    /**
     * 绑定事件监听
     */
    bindEvents() {
        // 周开始按钮
        if (this.elements.weekStartBtn) {
            this.elements.weekStartBtn.addEventListener('click', () => {
                if (this.onWeekStart) this.onWeekStart();
            });
        }

        // 重启按钮
        document.querySelectorAll('.restart-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (this.onRestart) this.onRestart();
            });
        });
    }

    /**
     * 初始化开始屏幕粒子效果 (yb功能)
     */
    initStartScreenParticles() {
        const pc = document.getElementById('title-particles');
        if (pc) {
            for (let i = 0; i < 20; i++) {
                const p = document.createElement('div');
                p.className = 'particle';
                p.style.left = Math.random() * 100 + '%';
                p.style.animationDelay = Math.random() * 5 + 's';
                p.style.animationDuration = (6 + Math.random() * 6) + 's';
                p.style.background = Math.random() > 0.5 ?
                    'rgba(0, 212, 255, 0.4)' : 'rgba(168, 85, 247, 0.4)';
                pc.appendChild(p);
            }
        }
    }

    /**
     * 更新状态栏
     */
    updateStats(stats) {
        if (this.elements.hairBar) {
            this.elements.hairBar.style.width = stats.hair + '%';
            this.elements.hairValue.textContent = Math.round(stats.hair) + '%';
        }
        if (this.elements.bodyBar) {
            this.elements.bodyBar.style.width = stats.body + '%';
            this.elements.bodyValue.textContent = Math.round(stats.body) + '%';
        }
        if (this.elements.gpaBar) {
            this.elements.gpaBar.style.width = (stats.gpa / 5) * 100 + '%';
            this.elements.gpaValue.textContent = stats.gpa.toFixed(2);
        }
        if (this.elements.happinessBar) {
            this.elements.happinessBar.style.width = stats.happiness + '%';
            this.elements.happinessValue.textContent = Math.round(stats.happiness) + '%';
        }
        if (this.elements.networkBar) {
            this.elements.networkBar.style.width = stats.network + '%';
            this.elements.networkValue.textContent = Math.round(stats.network) + '%';
        }
        if (this.elements.moneyValue) {
            this.elements.moneyValue.textContent = Math.round(stats.money);
        }
    }

    /**
     * 更新时间面板
     */
    updateTime(week, semesterName) {
        if (this.elements.weekNum) {
            this.elements.weekNum.textContent = '第' + week + '周';
        }
        if (this.elements.semesterName) {
            this.elements.semesterName.textContent = semesterName;
        }
    }

    /**
     * 更新周进度（天数指示器）
     */
    updateDayProgress(currentDay) {
        this.elements.dayItems.forEach((el, i) => {
            el.classList.remove('current', 'completed');
            if (i < currentDay) {
                el.classList.add('completed');
            } else if (i === currentDay) {
                el.classList.add('current');
            }
        });
    }

    /**
     * 显示开始游戏屏幕
     */
    showStartScreen() {
        this.elements.startScreen.classList.remove('hidden');
        this.elements.gameContainer.classList.remove('active');
    }

    /**
     * 隐藏开始屏幕，显示游戏
     */
    hideStartScreen() {
        this.elements.startScreen.classList.add('hidden');
        this.elements.gameContainer.classList.add('active');
    }

    /**
     * 显示周开始界面
     */
    showWeekStart(week, semesterName) {
        if (this.elements.weekStartTitle) {
            this.elements.weekStartTitle.textContent = '第' + week + '周';
        }
        if (this.elements.weekStartSubtitle) {
            this.elements.weekStartSubtitle.textContent = semesterName + '学期';
        }
        this.elements.weekStart.classList.add('active');
        this.elements.executionPhase.classList.remove('active');
    }

    /**
     * 隐藏周开始，进入执行阶段
     */
    hideWeekStart() {
        this.elements.weekStart.classList.remove('active');
        this.elements.executionPhase.classList.add('active');
    }

    /**
     * 显示等待提示
     */
    showWaitingPrompt() {
        if (this.elements.waitingPrompt) {
            this.elements.waitingPrompt.style.display = 'block';
        }
        this.hideEventCard();
        this.hideResultCard();
    }

    /**
     * 隐藏等待提示
     */
    hideWaitingPrompt() {
        if (this.elements.waitingPrompt) {
            this.elements.waitingPrompt.style.display = 'none';
        }
    }

    /**
     * 显示事件卡片
     * 注意：选项不显示具体数值，只显示 hint
     */
    showEventCard(event) {
        this.hideWaitingPrompt();
        this.hideResultCard();

        const tags = event.scene?.tags?.map(t =>
            `<span class="event-tag">#${t}</span>`
        ).join('') || '';

        // 选项只显示文本和提示，不显示 effects 数值
        const choices = event.choices.map((choice, index) =>
            `<button class="choice-btn" data-choice-index="${index}">
                <div class="choice-text">${choice.text}</div>
                <div class="choice-hint">${choice.hint || ''}</div>
            </button>`
        ).join('');

        this.elements.eventCardContent.innerHTML = `
            <div class="event-header">
                <span class="event-icon">${event.location?.icon || '📌'}</span>
                <span class="event-title">${event.title}</span>
            </div>
            <div class="event-scene">${event.scene?.text || ''}</div>
            <div class="event-tags">${tags}</div>
            <div class="event-choices">${choices}</div>
        `;

        // 绑定选项点击事件
        this.elements.eventCardContent.querySelectorAll('.choice-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.choiceIndex);
                if (this.onChoiceSelect) {
                    this.onChoiceSelect(index);
                }
            });
        });

        this.elements.eventCardWrapper.classList.add('show');
        this.isEventVisible = true;
    }

    /**
     * 隐藏事件卡片
     */
    hideEventCard() {
        if (this.elements.eventCardWrapper) {
            this.elements.eventCardWrapper.classList.remove('show');
        }
        this.isEventVisible = false;
    }

    /**
     * 显示结果卡片
     * 显示描述文本 + 数值变化动画
     */
    showResultCard(result, eventTitle) {
        this.hideEventCard();

        // 构建效果显示
        const effectsHtml = [];
        for (const stat in (result.effects || {})) {
            const value = result.effects[stat];
            if (value !== 0) {
                const isPositive = value > 0;
                const displayValue = stat === 'gpa' ? value.toFixed(1) : Math.round(value);
                const suffix = ['hair', 'body', 'happiness', 'network'].includes(stat) ? '%' : '';
                effectsHtml.push(`
                    <div class="effect-item ${isPositive ? 'positive' : 'negative'}">
                        ${this.statIcons[stat] || ''} ${isPositive ? '+' : ''}${displayValue}${suffix}
                    </div>
                `);
            }
        }

        this.elements.resultCardContent.innerHTML = `
            <div class="result-title">
                <span class="icon">✨</span>
                <span>${eventTitle || '结果'}</span>
            </div>
            <div class="result-text">"${result.text}"</div>
            <div class="result-effects">${effectsHtml.join('')}</div>
            <button class="result-continue-btn">继续</button>
        `;

        // 绑定继续按钮
        this.elements.resultCardContent.querySelector('.result-continue-btn')
            .addEventListener('click', () => {
                if (this.onResultContinue) {
                    this.onResultContinue();
                }
            });

        this.elements.resultCardWrapper.classList.add('show');
        this.isResultVisible = true;
    }

    /**
     * 隐藏结果卡片
     */
    hideResultCard() {
        if (this.elements.resultCardWrapper) {
            this.elements.resultCardWrapper.classList.remove('show');
        }
        this.isResultVisible = false;
    }

    /**
     * 显示浮动数字动画
     */
    showFloatNumber(stat, value) {
        const floatEl = document.createElement('div');
        floatEl.className = 'float-number ' + (value > 0 ? 'positive' : 'negative');

        const suffix = ['hair', 'body', 'happiness', 'network'].includes(stat) ? '%' : '';
        const displayValue = stat === 'gpa' ? value.toFixed(1) : Math.round(value);

        floatEl.textContent = `${this.statIcons[stat] || ''} ${value > 0 ? '+' : ''}${displayValue}${suffix}`;
        floatEl.style.left = (50 + (Math.random() - 0.5) * 30) + '%';
        floatEl.style.top = '140px';

        document.body.appendChild(floatEl);
        setTimeout(() => floatEl.remove(), 1500);
    }

    /**
     * 显示周总结
     */
    showWeekSummary(week, stats, weekStatChanges) {
        let statsHtml = '';
        for (const stat in this.statIcons) {
            const change = weekStatChanges[stat] || 0;
            let currentValue;
            if (stat === 'gpa') {
                currentValue = stats.gpa.toFixed(2);
            } else if (stat === 'money') {
                currentValue = Math.round(stats.money);
            } else {
                currentValue = Math.round(stats[stat]) + '%';
            }

            const changeText = change !== 0
                ? (change > 0 ? '+' : '') + (stat === 'gpa' ? change.toFixed(1) : Math.round(change))
                : '-';
            const changeClass = change > 0 ? 'positive' : change < 0 ? 'negative' : '';

            statsHtml += `
                <div class="summary-stat">
                    <div class="icon">${this.statIcons[stat]}</div>
                    <div class="value">${currentValue}</div>
                    <div class="change ${changeClass}">${changeText}</div>
                </div>
            `;
        }

        this.elements.summaryContent.innerHTML = `
            <div class="summary-title">第${week}周结束</div>
            <div class="summary-stats">${statsHtml}</div>
            <button class="next-week-btn">进入下一周</button>
        `;

        // 绑定下周按钮
        this.elements.summaryContent.querySelector('.next-week-btn')
            .addEventListener('click', () => {
                if (this.onNextWeek) {
                    this.onNextWeek();
                }
            });

        this.elements.weekSummary.classList.add('show');
    }

    /**
     * 隐藏周总结
     */
    hideWeekSummary() {
        this.elements.weekSummary.classList.remove('show');
    }

    /**
     * 显示游戏结束
     */
    showGameOver(icon, subtitle, message) {
        this.elements.gameOverIcon.textContent = icon;
        this.elements.gameOverSubtitle.textContent = subtitle;
        this.elements.gameOverMessage.textContent = message;
        this.elements.gameOver.classList.add('show');
    }

    /**
     * 隐藏游戏结束
     */
    hideGameOver() {
        this.elements.gameOver.classList.remove('show');
    }

    /**
     * 显示胜利
     */
    showVictory(stats) {
        this.elements.victoryMessage.innerHTML = `
            你成功在浙大生存了四年并顺利毕业！<br><br>
            最终绩点: ${stats.gpa.toFixed(2)}<br>
            剩余发量: ${Math.round(stats.hair)}%<br>
            存款余额: ${Math.round(stats.money)}元<br><br>
            这是一个罕见的成就！
        `;
        this.elements.victory.classList.add('show');
    }

    /**
     * 隐藏胜利
     */
    hideVictory() {
        this.elements.victory.classList.remove('show');
    }

    /**
     * 重置所有界面
     */
    reset() {
        this.hideEventCard();
        this.hideResultCard();
        this.hideWeekSummary();
        this.hideGameOver();
        this.hideVictory();
        this.elements.weekStart.classList.remove('active');
        this.elements.executionPhase.classList.remove('active');
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIManager;
}
