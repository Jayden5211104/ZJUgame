/**
 * 结局系统
 * 管理特殊结局的判定和展示
 */
class EndingSystem {
    constructor() {
        this.endings = [];
        this.loaded = false;
    }

    /**
     * 加载结局数据
     */
    async load() {
        try {
            const response = await fetch('data/special_endings.json');
            const data = await response.json();
            this.endings = data.endings;
            this.loaded = true;
            console.log(`[EndingSystem] 加载了 ${this.endings.length} 个特殊结局`);
            return true;
        } catch (error) {
            console.error('[EndingSystem] 加载失败:', error);
            return false;
        }
    }

    /**
     * 检查玩家是否满足某个结局的条件
     * @param {Object} ending - 结局配置
     * @param {Object} stats - 玩家属性
     * @param {Object} npcAffinities - NPC好感度
     * @param {Object} flags - 特殊标记
     * @returns {boolean} 是否满足条件
     */
    checkEndingRequirements(ending, stats, npcAffinities, flags) {
        const requirements = ending.requirements;
        
        // 1. 检查属性要求
        for (const stat in requirements) {
            if (stat === 'flags' || stat === 'npcAffinity') continue;
            
            if (stats[stat] < requirements[stat]) {
                return false;
            }
        }
        
        // 2. 检查flag要求
        if (requirements.flags) {
            for (const flagName of requirements.flags) {
                if (!flags[flagName]) {
                    return false;
                }
            }
        }
        
        // 3. 检查NPC好感度要求
        if (requirements.npcAffinity) {
            for (const npcId in requirements.npcAffinity) {
                const requiredAffinity = requirements.npcAffinity[npcId];
                const currentAffinity = npcAffinities[npcId] || 0;
                
                if (currentAffinity < requiredAffinity) {
                    return false;
                }
            }
        }
        
        return true;
    }

    /**
     * 检查并返回所有符合条件的结局
     * @param {Object} stats - 玩家属性
     * @param {Object} npcAffinities - NPC好感度
     * @param {Object} flags - 特殊标记
     * @returns {Array} 符合条件的结局列表
     */
    checkEnding(stats, npcAffinities, flags) {
        const eligibleEndings = [];
        
        for (const ending of this.endings) {
            if (this.checkEndingRequirements(ending, stats, npcAffinities, flags)) {
                eligibleEndings.push(ending);
            }
        }
        
        console.log(`[EndingSystem] 符合条件的结局数: ${eligibleEndings.length}`);
        return eligibleEndings;
    }

    /**
     * 从符合条件的结局中选择优先级最高的
     * @param {Array} eligibleEndings - 符合条件的结局列表
     * @returns {Object|null} 最佳结局
     */
    getBestEnding(eligibleEndings) {
        if (eligibleEndings.length === 0) return null;
        
        // 按优先级排序(优先级高的在前)
        const sorted = [...eligibleEndings].sort((a, b) => b.priority - a.priority);
        
        const bestEnding = sorted[0];
        console.log(`[EndingSystem] 选择结局: ${bestEnding.name} (优先级: ${bestEnding.priority})`);
        
        return bestEnding;
    }

    /**
     * 获取玩家的最终结局
     * @param {Object} stats - 玩家属性
     * @param {Object} npcAffinities - NPC好感度
     * @param {Object} flags - 特殊标记
     * @returns {Object} 结局信息
     */
    getFinalEnding(stats, npcAffinities, flags) {
        const eligibleEndings = this.checkEnding(stats, npcAffinities, flags);
        const bestEnding = this.getBestEnding(eligibleEndings);
        
        if (bestEnding) {
            return {
                ending: bestEnding,
                isSpecial: true,
                eligibleCount: eligibleEndings.length
            };
        }
        
        // 如果没有特殊结局,返回默认结局
        const defaultEnding = this.endings.find(e => e.id === 'normal_graduate');
        return {
            ending: defaultEnding || {
                id: 'default',
                name: '顺利毕业',
                icon: '🎓',
                description: '完成学业,顺利毕业',
                endingText: '恭喜你完成了大学学业!'
            },
            isSpecial: false,
            eligibleCount: 0
        };
    }

    /**
     * 获取所有结局(用于结局收集展示)
     * @returns {Array} 所有结局
     */
    getAllEndings() {
        return this.endings;
    }

    /**
     * 检查结局是否已解锁(用于结局收集系统)
     * @param {string} endingId - 结局ID
     * @param {Array} unlockedEndings - 已解锁的结局ID列表
     * @returns {boolean} 是否已解锁
     */
    isEndingUnlocked(endingId, unlockedEndings) {
        return unlockedEndings.includes(endingId);
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EndingSystem;
}
