/**
 * 学期目标系统
 * 管理学期目标的选择、进度跟踪和奖励发放
 */
class SemesterGoalSystem {
    constructor() {
        this.goals = [];
        this.currentGoal = null;
        this.goalProgress = {};
        this.completedGoals = [];
        this.loaded = false;
    }

    /**
     * 加载学期目标数据
     */
    async load() {
        try {
            const response = await fetch('data/semester_goals.json');
            const data = await response.json();
            this.goals = data.goals;
            this.loaded = true;
            console.log(`[SemesterGoalSystem] 加载了 ${this.goals.length} 个学期目标`);
            return true;
        } catch (error) {
            console.error('[SemesterGoalSystem] 加载失败:', error);
            return false;
        }
    }

    /**
     * 选择学期目标
     * @param {string} goalId - 目标ID
     */
    selectGoal(goalId) {
        const goal = this.goals.find(g => g.id === goalId);
        if (!goal) {
            console.error(`[SemesterGoalSystem] 未找到目标: ${goalId}`);
            return false;
        }

        this.currentGoal = goal;
        this.goalProgress = {
            goalId: goalId,
            startWeek: 0,
            initialStats: {}
        };

        console.log(`[SemesterGoalSystem] 选择目标: ${goal.name}`);
        return true;
    }

    /**
     * 获取当前目标
     */
    getCurrentGoal() {
        return this.currentGoal;
    }

    /**
     * 获取事件概率修正
     * @returns {Object} 事件类别到概率修正的映射
     */
    getEventModifiers() {
        if (!this.currentGoal) return {};
        return this.currentGoal.eventModifiers || {};
    }

    /**
     * 获取NPC好感度加成
     * @returns {Object} NPC ID到好感度加成的映射
     */
    getNPCAffinityBonus() {
        if (!this.currentGoal) return {};
        return this.currentGoal.npcAffinityBonus || {};
    }

    /**
     * 检查目标完成度
     * @param {Object} currentStats - 当前属性值
     * @returns {Object} { completed: boolean, completionRate: number, metRequirements: Object }
     */
    checkCompletion(currentStats) {
        if (!this.currentGoal) {
            return { completed: false, completionRate: 0, metRequirements: {} };
        }

        const requirements = this.currentGoal.requirements;
        const metRequirements = {};
        let totalRequirements = 0;
        let metCount = 0;

        for (const stat in requirements) {
            totalRequirements++;
            const required = requirements[stat];
            const current = currentStats[stat] || 0;
            const met = current >= required;
            
            metRequirements[stat] = {
                required: required,
                current: current,
                met: met,
                percentage: Math.min(100, (current / required) * 100)
            };

            if (met) metCount++;
        }

        const completionRate = totalRequirements > 0 ? metCount / totalRequirements : 0;
        const completed = completionRate >= 1.0;

        return {
            completed,
            completionRate,
            metRequirements
        };
    }

    /**
     * 计算并发放奖励
     * @param {Object} currentStats - 当前属性值
     * @returns {Object} { rewards: Object, isPartial: boolean, message: string }
     */
    calculateRewards(currentStats) {
        if (!this.currentGoal) {
            return { rewards: {}, isPartial: false, message: '没有选择目标' };
        }

        const completion = this.checkCompletion(currentStats);
        let rewards = {};
        let isPartial = false;
        let message = '';

        if (completion.completed) {
            // 完全完成,发放全部奖励
            rewards = { ...this.currentGoal.rewards };
            message = `🎉 完成目标「${this.currentGoal.name}」!`;
            this.completedGoals.push({
                goalId: this.currentGoal.id,
                completionRate: 1.0
            });
        } else if (this.currentGoal.partialRewards && 
                   completion.completionRate >= this.currentGoal.partialRewards.threshold) {
            // 部分完成,发放部分奖励
            rewards = { ...this.currentGoal.partialRewards.rewards };
            isPartial = true;
            message = `📊 部分完成目标「${this.currentGoal.name}」(${Math.round(completion.completionRate * 100)}%)`;
            this.completedGoals.push({
                goalId: this.currentGoal.id,
                completionRate: completion.completionRate
            });
        } else {
            // 未达到要求
            message = `😔 未能完成目标「${this.currentGoal.name}」(${Math.round(completion.completionRate * 100)}%)`;
        }

        return {
            rewards,
            isPartial,
            message,
            completion
        };
    }

    /**
     * 重置当前目标(用于新学期)
     */
    resetCurrentGoal() {
        this.currentGoal = null;
        this.goalProgress = {};
    }

    /**
     * 获取目标完成历史
     */
    getCompletedGoals() {
        return this.completedGoals;
    }

    /**
     * 检查目标是否解锁
     * @param {Object} goal - 目标对象
     * @param {Object} currentStats - 当前属性值
     * @returns {Object} { unlocked: boolean, missingRequirements: Array }
     */
    isGoalUnlocked(goal, currentStats) {
        if (!goal.unlockRequirements || Object.keys(goal.unlockRequirements).length === 0) {
            return { unlocked: true, missingRequirements: [] };
        }

        const missingRequirements = [];
        for (const stat in goal.unlockRequirements) {
            const required = goal.unlockRequirements[stat];
            const current = currentStats[stat] || 0;
            if (current < required) {
                missingRequirements.push({
                    stat,
                    required,
                    current
                });
            }
        }

        return {
            unlocked: missingRequirements.length === 0,
            missingRequirements
        };
    }

    /**
     * 获取所有可用目标
     */
    getAllGoals() {
        return this.goals;
    }

    /**
     * 重置系统(用于重新开始游戏)
     */
    reset() {
        this.currentGoal = null;
        this.goalProgress = {};
        this.completedGoals = [];
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SemesterGoalSystem;
}
