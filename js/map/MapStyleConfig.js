/**
 * 地图样式配置 - 基于 big 项目配色方案
 * 用于 OSM 数据的分层渲染
 */

const MapStyleConfig = {
    // 图层渲染顺序（从下到上）
    layerOrder: ['background', 'landuse', 'water', 'grass', 'buildings', 'roads', 'labels'],

    // 背景色
    background: '#E8F0E8',

    // 各图层样式
    styles: {
        // 水体 - 深蓝
        water: {
            fillColor: '#1E90FF',
            fillOpacity: 1,
            color: '#1E90FF',
            weight: 0
        },

        // 建筑 - 浅灰
        building: {
            fillColor: '#E8E8E8',
            fillOpacity: 0.9,
            color: '#CCCCCC',
            weight: 1
        },

        // 绿地/草地
        grass: {
            fillColor: '#B8E8B8',
            fillOpacity: 0.8,
            color: '#A8D8A8',
            weight: 0
        },

        // 公园/休闲区
        leisure: {
            fillColor: '#A8D8A8',
            fillOpacity: 0.7,
            color: '#98C898',
            weight: 0
        },

        // 运动场地
        pitch: {
            fillColor: '#B0D890',
            fillOpacity: 0.8,
            color: '#90C870',
            weight: 1
        },

        // 树木/森林
        wood: {
            fillColor: '#90C090',
            fillOpacity: 0.6,
            color: '#80B080',
            weight: 0
        },

        // 主干道
        highway_primary: {
            color: '#FFFFFF',
            weight: 6,
            opacity: 1
        },

        // 次要道路
        highway_secondary: {
            color: '#FFFFFF',
            weight: 4,
            opacity: 1
        },

        // 支路
        highway_tertiary: {
            color: '#FFFFFF',
            weight: 3,
            opacity: 0.9
        },

        // 人行道/小路
        highway_footway: {
            color: '#F0F0F0',
            weight: 2,
            opacity: 0.7,
            dashArray: '4, 4'
        },

        // 自行车道
        highway_cycleway: {
            color: '#E8E8FF',
            weight: 2,
            opacity: 0.8
        },

        // 服务道路
        highway_service: {
            color: '#F8F8F8',
            weight: 2,
            opacity: 0.8
        },

        // 校区边界
        boundary: {
            color: '#00FFFF',
            weight: 2,
            opacity: 0.8,
            dashArray: '10, 8',
            fill: false
        }
    },

    // 交互元素配色（打卡系统）
    interactive: {
        completed: '#27B089',    // 已完成 - 绿
        pending: '#D95C5C',      // 未完成 - 红
        active: '#39B1F0',       // 激活 - 蓝
        highlight: '#FFD700'     // 高亮 - 金
    },

    // 根据 OSM 标签获取样式
    getStyle(feature) {
        const tags = feature.properties || {};

        // 水体
        if (tags.natural === 'water' || tags.water) {
            return this.styles.water;
        }

        // 建筑
        if (tags.building) {
            return this.styles.building;
        }

        // 绿地
        if (tags.landuse === 'grass' || tags.natural === 'grassland') {
            return this.styles.grass;
        }

        // 森林/树木
        if (tags.natural === 'wood' || tags.landuse === 'forest') {
            return this.styles.wood;
        }

        // 休闲区
        if (tags.leisure === 'park' || tags.leisure === 'garden') {
            return this.styles.leisure;
        }

        // 运动场
        if (tags.leisure === 'pitch' || tags.leisure === 'sports_centre') {
            return this.styles.pitch;
        }

        // 道路
        if (tags.highway) {
            switch (tags.highway) {
                case 'primary':
                case 'trunk':
                    return this.styles.highway_primary;
                case 'secondary':
                    return this.styles.highway_secondary;
                case 'tertiary':
                case 'residential':
                    return this.styles.highway_tertiary;
                case 'footway':
                case 'path':
                case 'pedestrian':
                    return this.styles.highway_footway;
                case 'cycleway':
                    return this.styles.highway_cycleway;
                case 'service':
                    return this.styles.highway_service;
                default:
                    return this.styles.highway_tertiary;
            }
        }

        // 默认
        return { fillColor: '#D0D0D0', fillOpacity: 0.5, weight: 1, color: '#B0B0B0' };
    }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MapStyleConfig;
}
