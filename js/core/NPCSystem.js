/**
 * NPC系统
 * 管理NPC遭遇、好感度、互动等
 */
class NPCSystem {
    constructor() {
        this.npcs = [];
        this.affinities = {}; // npcId -> affinity value
        this.encounterHistory = {}; // npcId -> [week1, week2, ...]
        this.flags = {}; // 特殊标记
        this.lastEncounterWeek = {}; // npcId -> lastWeek
        this.interactionHistory = {}; // npcId -> { interactionId -> count }
        this.loaded = false;
    }

    /**
     * 加载NPC数据
     */
    async load() {
        try {
            const response = await fetch('data/npcs.json');
            const data = await response.json();
            this.npcs = data.npcs;
            
            // 初始化好感度
            this.npcs.forEach(npc => {
                this.affinities[npc.id] = npc.initialAffinity || 0;
                this.encounterHistory[npc.id] = [];
                this.lastEncounterWeek[npc.id] = 0;
                this.interactionHistory[npc.id] = {};
            });
            
            this.loaded = true;
            console.log(`[NPCSystem] 加载了 ${this.npcs.length} 个NPC`);
            return true;
        } catch (error) {
            console.error('[NPCSystem] 加载失败:', error);
            return false;
        }
    }

    /**
     * 检查是否遭遇NPC
     * @param {string} location - 当前地点
     * @param {Object} stats - 玩家属性
     * @param {Object} semesterGoal - 当前学期目标
     * @param {number} currentWeek - 当前周数
     * @returns {Object|null} 遭遇的NPC,如果没有则返回null
     */
    checkEncounter(location, stats, semesterGoal, currentWeek) {
        // 筛选可能遭遇的NPC
        const availableNPCs = this.npcs.filter(npc => {
            const conditions = npc.encounterConditions;
            
            // 1. 检查地点
            if (!conditions.locations.includes(location)) return false;
            
            // 2. 检查周数范围
            if (conditions.weekRange) {
                const [minWeek, maxWeek] = conditions.weekRange;
                if (currentWeek < minWeek || currentWeek > maxWeek) return false;
            }
            
            // 3. 检查属性要求
            if (conditions.statRequirements) {
                for (const stat in conditions.statRequirements) {
                    if (stats[stat] < conditions.statRequirements[stat]) {
                        return false;
                    }
                }
            }
            
            // 4. 检查学期遭遇次数限制
            if (conditions.maxEncountersPerSemester) {
                const semesterEncounters = this.encounterHistory[npc.id] || [];
                if (semesterEncounters.length >= conditions.maxEncountersPerSemester) {
                    return false;
                }
            }
            
            return true;
        });

        if (availableNPCs.length === 0) return null;

        // 计算遭遇概率并随机选择
        for (const npc of availableNPCs) {
            let probability = npc.encounterConditions.baseProbability;
            
            // 学期目标加成
            if (semesterGoal && semesterGoal.npcAffinityBonus) {
                const bonus = semesterGoal.npcAffinityBonus[npc.id];
                if (bonus) {
                    probability += 0.05; // 有加成的NPC遭遇概率+5%
                }
            }
            
            if (Math.random() < probability) {
                // 记录遭遇
                this.encounterHistory[npc.id].push(currentWeek);
                this.lastEncounterWeek[npc.id] = currentWeek;
                
                console.log(`[NPCSystem] 遭遇NPC: ${npc.name} (概率: ${(probability * 100).toFixed(1)}%)`);
                return npc;
            }
        }
        
        return null;
    }

    /**
     * 更新好感度衰减 (已禁用)
     * @param {number} currentWeek - 当前周数
     */
    updateAffinityDecay(currentWeek) {
        // 好感度衰减已禁用,避免初始好感度过低导致无法互动
        /*
        for (const npcId in this.affinities) {
            const npc = this.npcs.find(n => n.id === npcId);
            if (!npc) continue;
            
            const lastWeek = this.lastEncounterWeek[npcId] || 0;
            const weeksSinceLastEncounter = currentWeek - lastWeek;
            
            if (weeksSinceLastEncounter >= npc.affinityDecayInterval) {
                const decayTimes = Math.floor(weeksSinceLastEncounter / npc.affinityDecayInterval);
                const totalDecay = npc.affinityDecayRate * decayTimes;
                
                const oldAffinity = this.affinities[npcId];
                this.affinities[npcId] = Math.max(-100, oldAffinity - totalDecay);
                
                if (totalDecay > 0) {
                    console.log(`[NPCSystem] ${npc.name} 好感度衰减: ${oldAffinity} -> ${this.affinities[npcId]} (-${totalDecay})`);
                }
            }
        }
        */
        console.log('[NPCSystem] 好感度衰减已禁用');
    }

    /**
     * 获取NPC的可用互动选项
     * @param {string} npcId - NPC ID
     * @param {Object} stats - 玩家属性
     * @returns {Array} 可用的互动选项
     */
    getAvailableInteractions(npcId, stats) {
        const npc = this.npcs.find(n => n.id === npcId);
        if (!npc) return [];
        
        const affinity = this.affinities[npcId] || 0;
        
        return npc.interactions.filter(interaction => {
            // 1. 检查好感度要求
            if (affinity < interaction.unlockAffinity) return false;
            
            // 2. 检查属性要求
            if (interaction.statRequirements) {
                for (const stat in interaction.statRequirements) {
                    if (stats[stat] < interaction.statRequirements[stat]) {
                        return false;
                    }
                }
            }
            
            // 3. 检查flag要求
            if (interaction.requiresFlag) {
                if (!this.flags[interaction.requiresFlag]) return false;
            }
            
            // 4. 检查一次性互动
            if (interaction.oneTimeOnly) {
                const history = this.interactionHistory[npcId] || {};
                if (history[interaction.id]) return false;
            }
            
            return true;
        }).map(interaction => ({
            ...interaction,
            locked: false
        }));
    }

    /**
     * 获取NPC的所有互动(包括锁定的)
     * @param {string} npcId - NPC ID
     * @param {Object} stats - 玩家属性
     * @returns {Array} 所有互动选项,标记是否锁定
     */
    getAllInteractions(npcId, stats) {
        const npc = this.npcs.find(n => n.id === npcId);
        if (!npc) return [];
        
        const affinity = this.affinities[npcId] || 0;
        
        return npc.interactions.map(interaction => {
            let locked = false;
            let lockReason = '';
            
            // 检查好感度
            if (affinity < interaction.unlockAffinity) {
                locked = true;
                lockReason = `需要好感度 ≥ ${interaction.unlockAffinity}`;
            }
            
            // 检查属性
            if (interaction.statRequirements) {
                for (const stat in interaction.statRequirements) {
                    if (stats[stat] < interaction.statRequirements[stat]) {
                        locked = true;
                        const statNames = { gpa: 'GPA', network: '人脉', body: '体力', happiness: '快乐', money: '金钱', hair: '发量' };
                        lockReason = `需要${statNames[stat] || stat} ≥ ${interaction.statRequirements[stat]}`;
                        break;
                    }
                }
            }
            
            // 检查flag
            if (interaction.requiresFlag && !this.flags[interaction.requiresFlag]) {
                locked = true;
                lockReason = '需要特定条件';
            }
            
            // 检查一次性
            if (interaction.oneTimeOnly) {
                const history = this.interactionHistory[npcId] || {};
                if (history[interaction.id]) {
                    locked = true;
                    lockReason = '已使用';
                }
            }
            
            return {
                ...interaction,
                locked,
                lockReason
            };
        });
    }

    /**
     * 执行互动
     * @param {string} npcId - NPC ID
     * @param {string} interactionId - 互动ID
     * @param {Object} stats - 玩家属性
     * @returns {Object|null} 互动结果
     */
    executeInteraction(npcId, interactionId, stats) {
        const npc = this.npcs.find(n => n.id === npcId);
        if (!npc) return null;
        
        const interaction = npc.interactions.find(i => i.id === interactionId);
        if (!interaction) return null;
        
        const affinity = this.affinities[npcId] || 0;
        
        // 选择outcome
        const outcome = this.selectOutcome(interaction.outcomes, stats, affinity);
        if (!outcome) return null;
        
        // 应用好感度变化
        if (outcome.affinityChange) {
            this.changeAffinity(npcId, outcome.affinityChange);
        }
        
        // 设置/清除flag
        if (outcome.setFlag) {
            this.flags[outcome.setFlag] = true;
            console.log(`[NPCSystem] 设置flag: ${outcome.setFlag}`);
        }
        if (outcome.clearFlag) {
            delete this.flags[outcome.clearFlag];
            console.log(`[NPCSystem] 清除flag: ${outcome.clearFlag}`);
        }
        
        // 记录互动历史
        if (!this.interactionHistory[npcId]) {
            this.interactionHistory[npcId] = {};
        }
        this.interactionHistory[npcId][interactionId] = 
            (this.interactionHistory[npcId][interactionId] || 0) + 1;
        
        console.log(`[NPCSystem] ${npc.name} - ${interaction.name}: ${outcome.text}`);
        
        return {
            npc,
            interaction,
            outcome,
            newAffinity: this.affinities[npcId]
        };
    }

    /**
     * 选择最佳outcome
     * @private
     */
    selectOutcome(outcomes, stats, affinity) {
        // 按条件严格程度排序(条件多的优先)
        const sorted = [...outcomes].sort((a, b) => {
            const aKeys = Object.keys(a.condition || {}).length;
            const bKeys = Object.keys(b.condition || {}).length;
            return bKeys - aKeys;
        });
        
        for (const outcome of sorted) {
            if (this.checkCondition(outcome.condition, stats, affinity)) {
                // 检查概率
                const probability = outcome.probability !== undefined ? outcome.probability : 1.0;
                if (Math.random() < probability) {
                    return outcome;
                }
            }
        }
        
        return null;
    }

    /**
     * 检查条件是否满足
     * @private
     */
    checkCondition(condition, stats, affinity) {
        if (!condition) return true;
        
        for (const key in condition) {
            if (key === 'affinity') {
                if (affinity < condition.affinity) return false;
            } else if (stats[key] < condition[key]) {
                return false;
            }
        }
        
        return true;
    }

    /**
     * 修改好感度
     * @param {string} npcId - NPC ID
     * @param {number} change - 变化值
     */
    changeAffinity(npcId, change) {
        const oldValue = this.affinities[npcId] || 0;
        this.affinities[npcId] = Math.max(-100, Math.min(100, oldValue + change));
        
        const npc = this.npcs.find(n => n.id === npcId);
        const npcName = npc ? npc.name : npcId;
        
        console.log(`[NPCSystem] ${npcName} 好感度: ${oldValue} -> ${this.affinities[npcId]} (${change > 0 ? '+' : ''}${change})`);
    }

    /**
     * 获取NPC好感度
     * @param {string} npcId - NPC ID
     * @returns {number} 好感度值
     */
    getAffinity(npcId) {
        return this.affinities[npcId] || 0;
    }

    /**
     * 获取好感度等级
     * @param {number} affinity - 好感度值
     * @returns {string} 等级名称
     */
    getAffinityLevel(affinity) {
        if (affinity >= 60) return '亲密';
        if (affinity >= 30) return '友好';
        if (affinity >= 0) return '中立';
        if (affinity >= -50) return '冷淡';
        return '敌对';
    }

    /**
     * 获取NPC信息
     * @param {string} npcId - NPC ID
     * @returns {Object|null} NPC信息
     */
    getNPC(npcId) {
        return this.npcs.find(n => n.id === npcId) || null;
    }

    /**
     * 获取所有NPC
     */
    getAllNPCs() {
        return this.npcs;
    }

    /**
     * 检查是否有特定flag
     * @param {string} flagName - Flag名称
     * @returns {boolean}
     */
    hasFlag(flagName) {
        return !!this.flags[flagName];
    }

    /**
     * 重置学期数据(新学期开始时调用)
     */
    resetSemester() {
        // 清空本学期的遭遇历史
        for (const npcId in this.encounterHistory) {
            this.encounterHistory[npcId] = [];
        }
        console.log('[NPCSystem] 重置学期遭遇历史');
    }

    /**
     * 重置系统(重新开始游戏)
     */
    reset() {
        this.npcs.forEach(npc => {
            this.affinities[npc.id] = npc.initialAffinity || 0;
            this.encounterHistory[npc.id] = [];
            this.lastEncounterWeek[npc.id] = 0;
            this.interactionHistory[npc.id] = {};
        });
        this.flags = {};
        console.log('[NPCSystem] 系统已重置');
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NPCSystem;
}
