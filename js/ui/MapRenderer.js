/**
 * ZJU Simulator - 地图渲染器
 *
 * 负责小地图初始化、GTA 风格标记、地点点击事件
 */

class MapRenderer {
    constructor() {
        // Leaflet 地图实例
        this.map = null;

        // 地图容器 ID
        this.containerId = 'mini-map';

        // 校区边界数据
        this.campusBoundary = null;

        // OSM 数据
        this.osmData = null;

        // 重要地点标记数据（从 map/locations.json 加载）
        this.locations = [];

        // 地点点击回调
        this.onLocationClick = null;

        // 标记图层
        this.markers = [];

        // 大地图模式
        this.isExpanded = false;

        // 大地图切换回调
        this.onExpandToggle = null;
    }

    /**
     * 初始化地图
     */
    async init() {
        const container = document.getElementById(this.containerId);
        if (!container) {
            console.error('[MapRenderer] 找不到地图容器');
            return false;
        }

        // 如果已有地图实例，先销毁
        if (this.map) {
            this.map.remove();
        }

        // 创建 Leaflet 地图
        // 紫金港校区中心约 [30.306, 120.075]
        // 小地图模式：禁用缩放和拖拽
        this.map = L.map(container, {
            center: [30.306, 120.075],
            zoom: 14,
            zoomControl: false,
            dragging: false,
            scrollWheelZoom: false,
            doubleClickZoom: false,
            touchZoom: false,
            boxZoom: false,
            keyboard: false
        });

        // 绑定地图模式切换按钮
        const mapModeBtn = document.getElementById('map-mode-btn');
        if (mapModeBtn) {
            mapModeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleMapMode();
            });
        }

        // 使用 OpenStreetMap 标准底图
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>',
            maxZoom: 19
        }).addTo(this.map);

        // 加载校区边界
        await this.loadCampusBoundary();

        // 添加校区遮罩和边界线
        this.renderCampusMask();

        // 加载 OSM 数据叠加
        await this.loadOSMData();

        // 加载转换后的 shp 数据（优先级更高）
        await this.loadConvertedData();

        // 加载地点数据
        await this.loadLocations();

        // 添加地点标记
        this.addLocationMarkers();

        console.log('[MapRenderer] 初始化完成');
        return true;
    }

    /**
     * 加载地点数据
     */
    async loadLocations() {
        try {
            const res = await fetch('map/locations.json');
            const data = await res.json();
            this.locations = data.locations || [];
            console.log(`[MapRenderer] 加载地点数据成功，共 ${this.locations.length} 个地点`);
        } catch (e) {
            console.warn('[MapRenderer] 地点数据加载失败，使用默认地点', e);
            // 备用地点数据
            this.locations = [
                { id: 'library', name: '图书馆', coords: [30.3078, 120.0838], icon: '📚', type: 'study' },
                { id: 'canteen', name: '大食堂', coords: [30.3058, 120.0795], icon: '🍜', type: 'food' },
                { id: 'dorm', name: '学生宿舍', coords: [30.2995, 120.0780], icon: '🏠', type: 'dorm' },
                { id: 'east', name: '东教学区', coords: [30.3095, 120.0865], icon: '🏫', type: 'class' },
                { id: 'west', name: '西教学区', coords: [30.3088, 120.0745], icon: '📖', type: 'class' },
                { id: 'lab', name: '实验楼', coords: [30.3105, 120.0855], icon: '🔬', type: 'lab' },
                { id: 'gym', name: '体育馆', coords: [30.3020, 120.0715], icon: '🏃', type: 'sports' },
                { id: 'lake', name: '启真湖', coords: [30.3045, 120.0760], icon: '🌊', type: 'relax' }
            ];
        }
    }

    /**
     * 加载校区边界 GeoJSON
     */
    async loadCampusBoundary() {
        try {
            const res = await fetch('map/zijingang_boundary.geojson');
            const geojson = await res.json();
            const coords = geojson.features[0].geometry.coordinates[0];
            // GeoJSON 是 [lon, lat]，Leaflet 需要 [lat, lon]
            this.campusBoundary = coords.map(c => [c[1], c[0]]);
            console.log('[MapRenderer] 加载校区边界成功，共 ' + this.campusBoundary.length + ' 个点');
        } catch (e) {
            console.warn('[MapRenderer] GeoJSON 加载失败，使用备用边界', e);
            // 备用边界（简化）
            this.campusBoundary = [
                [30.3131, 120.0834], [30.3125, 120.0772], [30.3107, 120.0719],
                [30.3066, 120.0629], [30.3033, 120.0638], [30.2988, 120.0655],
                [30.2970, 120.0754], [30.2969, 120.0808], [30.2980, 120.0860],
                [30.3071, 120.0873], [30.3078, 120.0871]
            ];
        }
    }

    /**
     * 渲染校区遮罩和边界线
     */
    renderCampusMask() {
        if (!this.campusBoundary) return;

        // 校区外遮罩 - 浅色覆盖（浅灰/白雾）
        const worldBounds = [[90, -180], [90, 180], [-90, 180], [-90, -180]];
        L.polygon([worldBounds, this.campusBoundary], {
            fillColor: '#f0f0f5',
            fillOpacity: 0.9,
            stroke: false
        }).addTo(this.map);

        // 校区边界线 - 深蓝色实线
        L.polyline([...this.campusBoundary, this.campusBoundary[0]], {
            color: '#1a5490',
            weight: 3,
            opacity: 0.7
        }).addTo(this.map);

        // 不自动调整视图，保持初始设置的 center 和 zoom
    }

    /**
     * 加载 OSM 数据叠加
     */
    async loadOSMData() {
        try {
            const res = await fetch('map/campus_data.json');
            this.osmData = await res.json();
            this.renderOSMData();
        } catch (e) {
            console.log('[MapRenderer] OSM 数据加载失败，跳过', e);
        }
    }

    /**
     * 渲染 OSM 数据
     */
    renderOSMData() {
        if (!this.osmData) return;

        const data = this.osmData;

        // 校园区域填充 - 淡绿色
        if (data.campus_boundary && data.campus_boundary.length > 0) {
            L.polygon(data.campus_boundary, {
                color: '#90c090',
                weight: 1,
                fillColor: '#d0f0d0',
                fillOpacity: 0.4
            }).addTo(this.map);
        }

        // 道路 - 白色/浅灰色
        if (data.roads) {
            data.roads.forEach(r => {
                if (r.coords && r.coords.length >= 2) {
                    const weight = r.type === 'primary' ? 6 : r.type === 'secondary' ? 4 : 2;
                    const color = r.type === 'primary' ? '#ffffff' : '#e8e8e8';
                    L.polyline(r.coords, {
                        color: color,
                        weight: weight,
                        opacity: 1
                    }).addTo(this.map);
                }
            });
        }

        // 水体 - 亮蓝色（启真湖配色）
        if (data.water) {
            data.water.forEach(w => {
                if (w.coords && w.coords.length >= 3) {
                    L.polygon(w.coords, {
                        color: '#4a90c0',
                        weight: 1,
                        fillColor: '#a0d0f0',
                        fillOpacity: 0.7
                    }).addTo(this.map);
                }
            });
        }

        // 休闲区/运动场 - 浅色
        if (data.leisure) {
            data.leisure.forEach(l => {
                if (l.coords && l.coords.length >= 3) {
                    const isTrack = ['running', 'track', 'athletics'].includes(l.sport);
                    const isPitch = ['soccer', 'football', 'basketball', 'tennis'].includes(l.sport);
                    const fillColor = isTrack ? '#f0d0a0' : isPitch ? '#b0e0b0' : '#d0e0d0';
                    const strokeColor = isTrack ? '#c0a070' : '#80c080';
                    L.polygon(l.coords, {
                        color: strokeColor,
                        weight: 1,
                        fillColor: fillColor,
                        fillOpacity: 0.6
                    }).addTo(this.map);
                }
            });
        }

        // 建筑物 - 浅灰/白色
        if (data.buildings) {
            data.buildings.forEach(b => {
                if (b.coords && b.coords.length >= 3) {
                    L.polygon(b.coords, {
                        color: '#909090',
                        weight: 1,
                        fillColor: '#d8d8d8',
                        fillOpacity: 0.85
                    }).addTo(this.map);
                }
            });
        }
    }

    /**
     * 加载转换后的 shp 数据（整合版）
     */
    async loadConvertedData() {
        try {
            const res = await fetch('map/zju_campus_complete.json');
            if (!res.ok) {
                console.log('[MapRenderer] 整合数据文件未找到');
                return;
            }

            const data = await res.json();
            console.log('[MapRenderer] 加载整合数据成功');

            // 按图层顺序渲染（从底层到顶层）
            if (data.layers.grass && data.layers.grass.features.length > 0) {
                this.renderGrass(data.layers.grass);
                console.log(`[MapRenderer] 草地: ${data.layers.grass.count} 个`);
            }

            if (data.layers.water && data.layers.water.features.length > 0) {
                this.renderWater(data.layers.water);
                console.log(`[MapRenderer] 水体: ${data.layers.water.count} 个`);
            }

            if (data.layers.sports && data.layers.sports.features.length > 0) {
                this.renderSports(data.layers.sports);
                console.log(`[MapRenderer] 运动场地: ${data.layers.sports.count} 个`);
            }

            if (data.layers.zones && data.layers.zones.features.length > 0) {
                this.renderZones(data.layers.zones);
                console.log(`[MapRenderer] 功能区: ${data.layers.zones.count} 个`);
            }

            if (data.layers.buildings && data.layers.buildings.features.length > 0) {
                this.renderBuildings(data.layers.buildings);
                console.log(`[MapRenderer] 建筑物: ${data.layers.buildings.count} 个`);
            }

            if (data.layers.roads && data.layers.roads.features.length > 0) {
                this.renderRoadsUnified(data.layers.roads);
                console.log(`[MapRenderer] 道路: ${data.layers.roads.count} 条`);
            }

            console.log('[MapRenderer] 所有图层渲染完成');
        } catch (e) {
            console.log('[MapRenderer] 转换数据加载失败', e);
        }
    }

    /**
     * 渲染草地
     */
    renderGrass(geojson) {
        L.geoJSON(geojson, {
            style: {
                color: '#80c080',
                weight: 0.5,
                fillColor: '#b0e0b0',
                fillOpacity: 0.5
            }
        }).addTo(this.map);
    }

    /**
     * 渲染水体
     */
    renderWater(geojson) {
        L.geoJSON(geojson, {
            style: {
                color: '#4a90c0',
                weight: 1,
                fillColor: '#a0d0f0',
                fillOpacity: 0.7
            }
        }).addTo(this.map);
    }

    /**
     * 渲染运动场地
     */
    renderSports(geojson) {
        L.geoJSON(geojson, {
            style: feature => {
                // 根据属性判断类型
                const props = feature.properties || {};
                const name = (props.name || '').toLowerCase();
                const isTrack = name.includes('track') || name.includes('跑道');
                const isPitch = name.includes('场') || name.includes('court');

                return {
                    color: isTrack ? '#c0a070' : '#80c080',
                    weight: 1,
                    fillColor: isTrack ? '#f0d0a0' : '#b0e0b0',
                    fillOpacity: 0.6
                };
            }
        }).addTo(this.map);
    }

    /**
     * 渲染功能区域
     */
    renderZones(geojson) {
        L.geoJSON(geojson, {
            style: {
                color: '#a0a0a0',
                weight: 0.5,
                fillColor: '#e0e0e0',
                fillOpacity: 0.3
            }
        }).addTo(this.map);
    }

    /**
     * 渲染建筑物
     */
    renderBuildings(geojson) {
        L.geoJSON(geojson, {
            style: {
                color: '#909090',
                weight: 1,
                fillColor: '#d8d8d8',
                fillOpacity: 0.85
            },
            onEachFeature: (feature, layer) => {
                // 如果有建筑物名称，添加 tooltip
                const props = feature.properties || {};
                const name = props.name || props.NAME || props.名称;
                if (name) {
                    layer.bindTooltip(name, {
                        permanent: false,
                        direction: 'center'
                    });
                }
            }
        }).addTo(this.map);
    }

    /**
     * 渲染统一的道路数据（从整合文件）
     */
    renderRoadsUnified(geojson) {
        L.geoJSON(geojson, {
            style: feature => {
                // 根据道路属性决定样式
                const props = feature.properties || {};
                const highway = props.highway || props.fclass || '';
                const name = (props.name || '').toLowerCase();

                // 主干道
                if (highway.includes('primary') || highway.includes('trunk') || name.includes('大道')) {
                    return { color: '#ffffff', weight: 6, opacity: 1 };
                }
                // 次干道
                if (highway.includes('secondary') || highway.includes('tertiary')) {
                    return { color: '#f8f8f8', weight: 4, opacity: 1 };
                }
                // 步行道
                if (highway.includes('footway') || highway.includes('path') || highway.includes('pedestrian')) {
                    return { color: '#e8e8e8', weight: 2, opacity: 0.8, dashArray: '4, 2' };
                }
                // 默认样式
                return { color: '#f0f0f0', weight: 3, opacity: 0.9 };
            }
        }).addTo(this.map);
    }

    /**
     * 添加 GTA 风格地点标记
     */
    addLocationMarkers() {
        this.markers = [];

        this.locations.forEach(loc => {
            const marker = L.marker(loc.coords, {
                icon: L.divIcon({
                    className: 'location-marker-wrapper',
                    html: `<div class="location-marker" data-id="${loc.id}" data-type="${loc.type}">${loc.icon}</div>`,
                    iconSize: [28, 28],
                    iconAnchor: [14, 14]
                })
            }).addTo(this.map);

            marker.bindTooltip(loc.name, {
                permanent: false,
                direction: 'top',
                offset: [0, -14]
            });

            // 点击事件
            marker.on('click', () => {
                if (this.onLocationClick) {
                    this.onLocationClick(loc);
                }
            });

            this.markers.push({ marker, location: loc });
        });
    }

    /**
     * 高亮指定地点
     */
    highlightLocation(locationId) {
        this.markers.forEach(({ marker, location }) => {
            const el = marker.getElement();
            if (el) {
                const markerDiv = el.querySelector('.location-marker');
                if (markerDiv) {
                    if (location.id === locationId) {
                        markerDiv.style.transform = 'scale(1.3)';
                        markerDiv.style.boxShadow = '0 0 25px rgba(243, 255, 8, 1)';
                    } else {
                        markerDiv.style.transform = '';
                        markerDiv.style.boxShadow = '';
                    }
                }
            }
        });
    }

    /**
     * 清除高亮
     */
    clearHighlight() {
        this.markers.forEach(({ marker }) => {
            const el = marker.getElement();
            if (el) {
                const markerDiv = el.querySelector('.location-marker');
                if (markerDiv) {
                    markerDiv.style.transform = '';
                    markerDiv.style.boxShadow = '';
                }
            }
        });
    }

    /**
     * 刷新地图尺寸（容器大小改变后调用）
     */
    invalidateSize() {
        if (this.map) {
            this.map.invalidateSize();
        }
    }

    /**
     * 获取地点数据
     */
    getLocation(locationId) {
        return this.locations.find(loc => loc.id === locationId);
    }

    /**
     * 获取所有地点
     */
    getAllLocations() {
        return this.locations;
    }

    /**
     * 切换地图模式（小地图 <-> 大地图布局）
     */
    toggleMapMode() {
        this.isExpanded = !this.isExpanded;

        if (this.isExpanded) {
            // 进入地图模式
            document.body.classList.add('map-mode');
            // 启用地图交互
            this.map.dragging.enable();
            this.map.scrollWheelZoom.enable();
            this.map.doubleClickZoom.enable();
            this.map.touchZoom.enable();
            // 调整视图
            this.map.setView([30.306, 120.075], 15);
        } else {
            // 退出地图模式
            document.body.classList.remove('map-mode');
            // 禁用地图交互
            this.map.dragging.disable();
            this.map.scrollWheelZoom.disable();
            this.map.doubleClickZoom.disable();
            this.map.touchZoom.disable();
            // 重置视图
            this.map.setView([30.306, 120.075], 14);
        }

        // 刷新地图尺寸
        setTimeout(() => this.map.invalidateSize(), 100);

        // 触发回调
        if (this.onExpandToggle) {
            this.onExpandToggle(this.isExpanded);
        }

        console.log(`[MapRenderer] 地图模式: ${this.isExpanded ? '大地图' : '小地图'}`);
    }

    /**
     * 获取当前是否为地图模式
     */
    isMapMode() {
        return this.isExpanded;
    }

    /**
     * 销毁地图
     */
    destroy() {
        if (this.map) {
            this.map.remove();
            this.map = null;
        }
        this.markers = [];
        this.isExpanded = false;
    }
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MapRenderer;
}
