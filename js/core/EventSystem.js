/**
 * ZJU Simulator - 事件系统
 *
 * 负责加载、筛选、触发事件
 */

class EventSystem {
    constructor() {
        // 所有事件按类别存储
        this.events = {
            study: [],
            food: [],
            social: [],
            life: [],
            cc98: [],
            special: []
        };

        // 事件索引 (id -> event)
        this.eventIndex = new Map();

        // 已触发过的事件（避免重复）
        this.triggeredEvents = new Set();

        // 当前槽位
        this.currentSlot = null;

        // 槽位配置
        this.slotConfig = null;

        // 日历配置
        this.calendar = null;

        // 加载状态
        this.loaded = false;
    }

    /**
     * 加载所有事件数据
     */
    async load() {
        const categories = ['study', 'food', 'social', 'life', 'cc98', 'special'];

        try {
            // 并行加载所有事件文件
            const loadPromises = categories.map(cat =>
                fetch(`data/events/${cat}.json`)
                    .then(r => r.json())
                    .then(data => ({ category: cat, events: data.events || [] }))
                    .catch(err => {
                        console.warn(`加载 ${cat}.json 失败:`, err);
                        return { category: cat, events: [] };
                    })
            );

            // 加载卡牌配置和日历
            const [eventsData, cardsData, calendarData] = await Promise.all([
                Promise.all(loadPromises),
                fetch('data/cards/cards.json').then(r => r.json()).catch(() => null),
                fetch('data/schedules/calendar.json').then(r => r.json()).catch(() => null)
            ]);

            // 存储事件
            eventsData.forEach(({ category, events }) => {
                this.events[category] = events;
                events.forEach(event => {
                    this.eventIndex.set(event.id, event);
                });
            });

            // 存储配置
            if (cardsData) {
                this.slotConfig = cardsData.slotConfig;
            }
            if (calendarData) {
                this.calendar = calendarData;
            }

            this.loaded = true;
            console.log(`[EventSystem] 加载完成，共 ${this.eventIndex.size} 个事件`);

            return true;
        } catch (err) {
            console.error('[EventSystem] 加载失败:', err);
            return false;
        }
    }

    /**
     * 设置当前槽位（影响事件权重）
     * @param {string} slotId - study/social/leisure/health
     */
    setSlot(slotId) {
        this.currentSlot = slotId;
        console.log(`[EventSystem] 当前槽位: ${slotId}`);
    }

    /**
     * 根据条件筛选可触发的事件
     * @param {Object} context - 当前游戏状态
     * @returns {Array} 可触发的事件列表
     */
    getAvailableEvents(context) {
        const { week, semester, timeOfDay, locationType, stats } = context;
        const available = [];

        // 遍历所有类别
        Object.values(this.events).forEach(categoryEvents => {
            categoryEvents.forEach(event => {
                if (this.isEventAvailable(event, context)) {
                    available.push(event);
                }
            });
        });

        return available;
    }

    /**
     * 检查事件是否可触发
     */
    isEventAvailable(event, context) {
        const { week, semester, timeOfDay, locationType, holiday, stats } = context;
        const trigger = event.trigger || {};
        const conditions = trigger.conditions || {};

        // 检查槽位匹配
        if (trigger.slots && trigger.slots.length > 0) {
            if (this.currentSlot && !trigger.slots.includes(this.currentSlot)) {
                // 槽位不匹配，降低概率但不完全排除
                // 这里只做初筛，概率调整在后面
            }
        }

        // 检查周条件
        if (conditions.week) {
            if (conditions.week === 'exam' && !this.isExamWeek(week)) return false;
            if (conditions.week === 'midterm' && !this.isMidtermWeek(week)) return false;
            if (typeof conditions.week === 'number' && week !== conditions.week) return false;
        }

        // 检查学期条件
        if (conditions.semester) {
            if (conditions.semester === 'start' && week > 2) return false;
            if (conditions.semester === 'spring' && semester !== 'spring') return false;
            if (conditions.semester === 'fall' && semester !== 'fall') return false;
        }

        // 检查时间段条件
        if (conditions.timeOfDay && timeOfDay !== conditions.timeOfDay) {
            return false;
        }

        // 检查假期条件
        if (conditions.holiday !== undefined && conditions.holiday !== holiday) {
            return false;
        }

        // 检查是否已触发过（一次性事件）
        if (event.oneTime && this.triggeredEvents.has(event.id)) {
            return false;
        }

        return true;
    }

    /**
     * 根据地点和当前状态触发事件
     * @param {string} locationType - 地点类型
     * @param {Object} context - 游戏状态
     * @returns {Object|null} 触发的事件
     */
    triggerEvent(locationType, context) {
        // 获取可用事件
        const available = this.getAvailableEvents({ ...context, locationType });

        if (available.length === 0) {
            return null;
        }

        // 计算每个事件的权重
        const weighted = available.map(event => {
            let weight = event.trigger?.probability || 0.5;

            // 根据槽位调整权重
            if (this.currentSlot && this.slotConfig?.[this.currentSlot]) {
                const slotWeight = this.slotConfig[this.currentSlot].eventWeight;
                const category = this.getEventCategory(event.id);
                if (slotWeight && slotWeight[category]) {
                    weight *= slotWeight[category];
                }
            }

            // 匹配地点类型的事件权重更高
            if (this.eventMatchesLocation(event, locationType)) {
                weight *= 1.5;
            }

            return { event, weight };
        });

        // 按权重随机选择
        const selected = this.weightedRandom(weighted);

        if (selected) {
            // 记录已触发
            if (selected.oneTime) {
                this.triggeredEvents.add(selected.id);
            }
            return selected;
        }

        return null;
    }

    /**
     * 获取事件类别
     */
    getEventCategory(eventId) {
        for (const [category, events] of Object.entries(this.events)) {
            if (events.some(e => e.id === eventId)) {
                return category;
            }
        }
        return null;
    }

    /**
     * 检查事件是否匹配地点类型
     */
    eventMatchesLocation(event, locationType) {
        const location = event.location?.name?.toLowerCase() || '';

        const locationMap = {
            'study': ['图书馆', '教学区', '实验楼'],
            'food': ['食堂', '堕落街'],
            'class': ['教学区', '实验楼'],
            'sports': ['体育馆', '操场'],
            'dorm': ['宿舍'],
            'relax': ['启真湖', '月牙楼'],
            'activity': ['月牙楼'],
            'lab': ['实验楼']
        };

        const keywords = locationMap[locationType] || [];
        return keywords.some(kw => location.includes(kw));
    }

    /**
     * 权重随机选择
     */
    weightedRandom(items) {
        if (items.length === 0) return null;

        const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
        let random = Math.random() * totalWeight;

        for (const item of items) {
            random -= item.weight;
            if (random <= 0) {
                return item.event;
            }
        }

        return items[items.length - 1].event;
    }

    /**
     * 判断是否是期末周
     */
    isExamWeek(week) {
        return week >= 18 && week <= 20;
    }

    /**
     * 判断是否是期中周
     */
    isMidtermWeek(week) {
        return week >= 8 && week <= 9;
    }

    /**
     * 获取特定事件
     */
    getEvent(eventId) {
        return this.eventIndex.get(eventId);
    }

    /**
     * 获取当前槽位的属性修正
     */
    getSlotModifiers() {
        if (!this.currentSlot || !this.slotConfig) return {};
        return this.slotConfig[this.currentSlot]?.statModifiers || {};
    }

    /**
     * 重置触发记录（新游戏时调用）
     */
    reset() {
        this.triggeredEvents.clear();
        this.currentSlot = null;
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EventSystem;
}
