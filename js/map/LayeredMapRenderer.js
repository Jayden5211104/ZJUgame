/**
 * 分层地图渲染器
 * 加载 GeoJSON 图层并按 big 项目配色方案渲染
 */

class LayeredMapRenderer {
    constructor(map) {
        this.map = map;
        this.layers = {};
        this.layerGroups = {};
        this.loaded = false;

        // 图层渲染顺序（从下到上）
        this.layerOrder = [
            'water',
            'grass',
            'wood',
            'leisure',
            'pitch',
            'other_areas',
            'buildings',
            'roads_service',
            'roads_footway',
            'roads_residential',
            'roads_secondary',
            'roads_primary'
        ];

        // 样式配置（基于 big 项目配色）
        this.styles = {
            water: {
                fillColor: '#1E90FF',
                fillOpacity: 1,
                color: '#1E90FF',
                weight: 0
            },
            buildings: {
                fillColor: '#E8E8E8',
                fillOpacity: 0.9,
                color: '#CCCCCC',
                weight: 1
            },
            grass: {
                fillColor: '#B8E8B8',
                fillOpacity: 0.8,
                color: '#A8D8A8',
                weight: 0
            },
            wood: {
                fillColor: '#90C090',
                fillOpacity: 0.7,
                color: '#80B080',
                weight: 0
            },
            leisure: {
                fillColor: '#A8D8A8',
                fillOpacity: 0.7,
                color: '#98C898',
                weight: 0
            },
            pitch: {
                fillColor: '#B0D890',
                fillOpacity: 0.85,
                color: '#90C870',
                weight: 1
            },
            other_areas: {
                fillColor: '#D8D8D8',
                fillOpacity: 0.4,
                color: '#C0C0C0',
                weight: 0
            },
            roads_primary: {
                color: '#FFFFFF',
                weight: 5,
                opacity: 1
            },
            roads_secondary: {
                color: '#FFFFFF',
                weight: 4,
                opacity: 1
            },
            roads_residential: {
                color: '#FFFFFF',
                weight: 3,
                opacity: 0.9
            },
            roads_footway: {
                color: '#F0F0F0',
                weight: 1.5,
                opacity: 0.7,
                dashArray: '3, 3'
            },
            roads_service: {
                color: '#F8F8F8',
                weight: 2,
                opacity: 0.8
            }
        };
    }

    /**
     * 加载所有图层
     */
    async load() {
        console.log('[LayeredMap] 开始加载图层...');

        try {
            // 加载图层索引
            const indexRes = await fetch('map/layers_index.json');
            const index = await indexRes.json();

            // 按顺序加载各图层
            for (const layerName of this.layerOrder) {
                if (index.layers[layerName]) {
                    await this.loadLayer(layerName, index.layers[layerName].file);
                }
            }

            this.loaded = true;
            console.log('[LayeredMap] 所有图层加载完成');
            return true;

        } catch (e) {
            console.error('[LayeredMap] 加载失败:', e);
            return false;
        }
    }

    /**
     * 加载单个图层
     */
    async loadLayer(name, filePath) {
        try {
            const res = await fetch(filePath);
            const geojson = await res.json();

            this.layers[name] = geojson;

            // 创建 Leaflet 图层
            const style = this.styles[name] || this.styles.other_areas;
            const layer = L.geoJSON(geojson, {
                style: () => style,
                onEachFeature: (feature, layer) => {
                    // 可选：添加交互
                    if (feature.properties && feature.properties.name) {
                        layer.bindTooltip(feature.properties.name, {
                            permanent: false,
                            direction: 'center',
                            className: 'map-label'
                        });
                    }
                }
            });

            this.layerGroups[name] = layer;
            console.log(`[LayeredMap] ${name}: ${geojson.features.length} 个要素`);

        } catch (e) {
            console.warn(`[LayeredMap] 加载 ${name} 失败:`, e);
        }
    }

    /**
     * 将所有图层添加到地图
     */
    addToMap() {
        if (!this.loaded) {
            console.warn('[LayeredMap] 图层尚未加载');
            return;
        }

        // 按顺序添加
        for (const name of this.layerOrder) {
            if (this.layerGroups[name]) {
                this.layerGroups[name].addTo(this.map);
            }
        }

        console.log('[LayeredMap] 已添加到地图');
    }

    /**
     * 从地图移除所有图层
     */
    removeFromMap() {
        for (const name in this.layerGroups) {
            if (this.layerGroups[name]) {
                this.map.removeLayer(this.layerGroups[name]);
            }
        }
    }

    /**
     * 切换图层可见性
     */
    toggleLayer(name, visible) {
        if (this.layerGroups[name]) {
            if (visible) {
                this.layerGroups[name].addTo(this.map);
            } else {
                this.map.removeLayer(this.layerGroups[name]);
            }
        }
    }

    /**
     * 获取图层统计
     */
    getStats() {
        const stats = {};
        for (const name in this.layers) {
            stats[name] = this.layers[name].features.length;
        }
        return stats;
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LayeredMapRenderer;
}
