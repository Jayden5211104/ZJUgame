/**
 * ZJU Simulator - Constants
 * Image mappings, stat icons, and other constants
 */

// Image mapping for location icons
const imageMap = {
    'library': 'pictures/icon_library_pixel_1769996923742.png',
    'canteen': 'pictures/icon_canteen_pixel_1769997083253.png',
    'dorm': 'pictures/icon_dorm_pixel_1769997299328.png',
    'east': 'pictures/icon_building_pixel_1769997361024.png',
    'west': 'pictures/icon_building_pixel_1769997361024.png',
    'lab': 'pictures/icon_lab_pixel_1769999057114.png',
    'gym': 'pictures/icon_gym_pixel_1769998950738.png',
    'lake': 'pictures/icon_lake_pixel_1769997591764.png'
};

// Stat icons mapping
const statIcons = {
    hair: '💇',
    body: '💪',
    gpa: '📊',
    happiness: '😊',
    network: '👥',
    money: '💰'
};

// Stat names in Chinese
const statNames = {
    gpa: 'GPA',
    network: '人脉',
    body: '体力',
    happiness: '快乐',
    money: '金钱',
    hair: '发量'
};

// Day names
const dayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { imageMap, statIcons, statNames, dayNames };
}
