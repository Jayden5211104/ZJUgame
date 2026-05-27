/**
 * ZJU Simulator - Location Data
 * Campus boundary and location markers
 */

// Campus boundary coordinates (approximate polygon)
const campusBoundary = [
    [30.3180, 120.0680], [30.3185, 120.0750], [30.3175, 120.0820],
    [30.3160, 120.0880], [30.3140, 120.0930], [30.3100, 120.0960],
    [30.3050, 120.0970], [30.3000, 120.0950], [30.2960, 120.0900],
    [30.2950, 120.0840], [30.2960, 120.0770], [30.2980, 120.0710],
    [30.3020, 120.0670], [30.3070, 120.0650], [30.3120, 120.0655],
    [30.3160, 120.0670]
];

// Important location markers
const locations = [
    { id: 'library', name: '图书馆', coords: [30.3085, 120.0875], icon: '📚' },
    { id: 'canteen', name: '大食堂', coords: [30.3075, 120.0850], icon: '🍜' },
    { id: 'dorm', name: '学生宿舍', coords: [30.3045, 120.0870], icon: '🏠' },
    { id: 'east', name: '东教学区', coords: [30.3095, 120.0890], icon: '🏫' },
    { id: 'west', name: '西教学区', coords: [30.3100, 120.0820], icon: '📖' },
    { id: 'lab', name: '实验楼', coords: [30.3088, 120.0905], icon: '🔬' },
    { id: 'gym', name: '体育馆', coords: [30.3060, 120.0830], icon: '🏃' },
    { id: 'lake', name: '启真湖', coords: [30.3070, 120.0780], icon: '🌊' }
];

// Map center coordinates
const mapCenter = [30.3070, 120.0810];
const mapZoom = 15;

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { campusBoundary, locations, mapCenter, mapZoom };
}
