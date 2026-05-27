/**
 * ZJU Simulator - 时间系统
 *
 * 管理游戏时间、学期周期、特殊时间节点
 */

class TimeSystem {
    constructor() {
        // 时间状态
        this.year = 2024;
        this.month = 9;
        this.week = 1;           // 学期内周数 (1-20)
        this.totalWeeks = 0;     // 总周数
        this.dayOfWeek = 1;      // 周几 (1-7)
        this.timeOfDay = 'morning'; // morning/afternoon/evening/night

        // 学期状态
        this.semester = 'fall';  // fall/spring
        this.grade = 1;          // 1-4年级
        this.isVacation = false;

        // 日历配置
        this.calendar = null;

        // 时间节点回调
        this.hooks = {
            onWeekChange: [],      // 每周变化
            onMonthChange: [],     // 每月变化
            onSemesterEnd: [],     // 学期结束
            onSpecialWeek: [],     // 特殊周（期中/期末/军训）
            onVacationStart: [],   // 假期开始
            onVacationEnd: [],     // 假期结束
            onGraduate: []         // 毕业
        };
    }

    /**
     * 初始化日历配置
     */
    async load() {
        try {
            const response = await fetch('data/schedules/calendar.json');
            this.calendar = await response.json();

            // 应用初始设置
            if (this.calendar.gameSettings) {
                this.year = this.calendar.gameSettings.startYear || 2024;
                this.month = this.calendar.gameSettings.startMonth || 9;
            }

            console.log('[TimeSystem] 日历加载完成');
            return true;
        } catch (err) {
            console.warn('[TimeSystem] 日历加载失败，使用默认配置');
            return false;
        }
    }

    /**
     * 推进时间（一个时间段）
     * 每天4个时间段：上午、下午、晚上、深夜
     */
    advanceTimeSlot() {
        const slots = ['morning', 'afternoon', 'evening', 'night'];
        const currentIndex = slots.indexOf(this.timeOfDay);

        if (currentIndex < slots.length - 1) {
            this.timeOfDay = slots[currentIndex + 1];
        } else {
            // 进入新的一天
            this.timeOfDay = 'morning';
            this.advanceDay();
        }
    }

    /**
     * 推进时间（一天）
     */
    advanceDay() {
        this.dayOfWeek++;

        if (this.dayOfWeek > 7) {
            this.dayOfWeek = 1;
            this.advanceWeek();
        }
    }

    /**
     * 推进时间（一周）
     */
    advanceWeek() {
        this.week++;
        this.totalWeeks++;

        // 触发周变化钩子
        this.emit('onWeekChange', this.getState());

        // 检查特殊周
        this.checkSpecialWeeks();

        // 检查学期结束
        this.checkSemesterEnd();

        // 更新月份
        this.updateMonth();
    }

    /**
     * 更新月份
     */
    updateMonth() {
        const oldMonth = this.month;

        // 简化的月份推进（每4周约1个月）
        if (this.week % 4 === 0) {
            this.month++;
            if (this.month > 12) {
                this.month = 1;
                this.year++;
            }

            if (this.month !== oldMonth) {
                this.emit('onMonthChange', this.getState());
            }
        }
    }

    /**
     * 检查特殊周
     */
    checkSpecialWeeks() {
        const specialWeeks = this.calendar?.academicYear?.[`${this.semester}Semester`]?.specialWeeks;
        if (!specialWeeks) return;

        // 军训周（大一秋季）
        if (specialWeeks.military && this.grade === 1 && this.semester === 'fall') {
            if (specialWeeks.military.weeks.includes(this.week)) {
                this.emit('onSpecialWeek', { type: 'military', ...this.getState() });
            }
        }

        // 期中周
        if (specialWeeks.midterm?.weeks.includes(this.week)) {
            this.emit('onSpecialWeek', { type: 'midterm', ...this.getState() });
        }

        // 期末周
        if (specialWeeks.final?.weeks.includes(this.week)) {
            this.emit('onSpecialWeek', { type: 'final', ...this.getState() });
        }
    }

    /**
     * 检查学期结束
     */
    checkSemesterEnd() {
        const semesterConfig = this.calendar?.academicYear?.[`${this.semester}Semester`];
        const maxWeek = semesterConfig?.specialWeeks?.final?.weeks?.slice(-1)[0] || 20;

        if (this.week > maxWeek) {
            this.emit('onSemesterEnd', this.getState());
            this.startVacation();
        }
    }

    /**
     * 开始假期
     */
    startVacation() {
        this.isVacation = true;
        this.emit('onVacationStart', this.getState());
    }

    /**
     * 结束假期，进入新学期
     */
    endVacation() {
        this.isVacation = false;
        this.week = 1;

        // 切换学期
        if (this.semester === 'fall') {
            this.semester = 'spring';
        } else {
            this.semester = 'fall';
            this.grade++;

            // 检查毕业
            if (this.grade > 4) {
                this.emit('onGraduate', this.getState());
                return;
            }
        }

        this.emit('onVacationEnd', this.getState());
    }

    /**
     * 获取当前时间状态
     */
    getState() {
        return {
            year: this.year,
            month: this.month,
            week: this.week,
            totalWeeks: this.totalWeeks,
            dayOfWeek: this.dayOfWeek,
            timeOfDay: this.timeOfDay,
            semester: this.semester,
            grade: this.grade,
            isVacation: this.isVacation,
            gradeName: this.getGradeName(),
            semesterName: this.getSemesterName(),
            isExamWeek: this.isExamWeek(),
            isMidtermWeek: this.isMidtermWeek()
        };
    }

    /**
     * 获取年级名称
     */
    getGradeName() {
        const names = ['', '大一', '大二', '大三', '大四'];
        return names[this.grade] || '大四';
    }

    /**
     * 获取学期名称
     */
    getSemesterName() {
        const gradeNames = this.calendar?.gradeNames;
        if (gradeNames && gradeNames[this.grade]) {
            return gradeNames[this.grade][this.semester === 'fall' ? 'fall' : 'spring'];
        }
        return `${this.getGradeName()}·${this.semester === 'fall' ? '秋' : '春'}`;
    }

    /**
     * 是否是期末周
     */
    isExamWeek() {
        const finals = this.calendar?.academicYear?.[`${this.semester}Semester`]?.specialWeeks?.final?.weeks;
        return finals ? finals.includes(this.week) : (this.week >= 18);
    }

    /**
     * 是否是期中周
     */
    isMidtermWeek() {
        const midterms = this.calendar?.academicYear?.[`${this.semester}Semester`]?.specialWeeks?.midterm?.weeks;
        return midterms ? midterms.includes(this.week) : (this.week >= 8 && this.week <= 9);
    }

    /**
     * 获取当月事件标签
     */
    getMonthlyEvents() {
        return this.calendar?.monthlyEvents?.[this.month] || [];
    }

    /**
     * 获取当日事件概率配置
     */
    getDailyEventConfig() {
        const dayNames = ['', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        const dayName = dayNames[this.dayOfWeek];
        return this.calendar?.weeklyEventProbability?.[dayName] || { base: 0.5, bias: [] };
    }

    /**
     * 注册钩子
     */
    on(hookName, callback) {
        if (this.hooks[hookName]) {
            this.hooks[hookName].push(callback);
        }
    }

    /**
     * 触发钩子
     */
    emit(hookName, data) {
        if (this.hooks[hookName]) {
            this.hooks[hookName].forEach(cb => cb(data));
        }
    }

    /**
     * 重置（新游戏）
     */
    reset() {
        this.year = this.calendar?.gameSettings?.startYear || 2024;
        this.month = this.calendar?.gameSettings?.startMonth || 9;
        this.week = 1;
        this.totalWeeks = 0;
        this.dayOfWeek = 1;
        this.timeOfDay = 'morning';
        this.semester = 'fall';
        this.grade = 1;
        this.isVacation = false;
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TimeSystem;
}
