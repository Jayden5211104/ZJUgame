/**
 * ThemeManager - 主题管理器
 * 支持玻璃拟态和像素艺术两种风格
 */
class ThemeManager {
    constructor() {
        this.themes = ['glass', 'pixel'];
        this.currentTheme = this.loadTheme();
        this.listeners = [];
    }

    /**
     * 初始化主题系统
     */
    init() {
        console.log('[ThemeManager] 初始化主题系统');

        // 应用当前主题
        this.applyTheme(this.currentTheme);

        // 创建主题切换器 UI
        this.createThemeSwitcher();

        return this;
    }

    /**
     * 从 localStorage 加载主题
     */
    loadTheme() {
        const saved = localStorage.getItem('zju-simulator-theme');
        return this.themes.includes(saved) ? saved : 'glass'; // 默认玻璃拟态
    }

    /**
     * 保存主题到 localStorage
     */
    saveTheme(theme) {
        localStorage.setItem('zju-simulator-theme', theme);
    }

    /**
     * 应用主题
     */
    applyTheme(theme) {
        if (!this.themes.includes(theme)) {
            console.warn(`[ThemeManager] 未知主题: ${theme}`);
            return;
        }

        console.log(`[ThemeManager] 切换主题: ${theme}`);

        // 设置 data-theme 属性
        document.documentElement.setAttribute('data-theme', theme);
        document.body.setAttribute('data-theme', theme);

        this.currentTheme = theme;
        this.saveTheme(theme);

        // 通知监听器
        this.listeners.forEach(callback => callback(theme));

        // 更新切换器 UI
        this.updateSwitcherUI();
    }

    /**
     * 切换到下一个主题
     */
    toggleTheme() {
        const currentIndex = this.themes.indexOf(this.currentTheme);
        const nextIndex = (currentIndex + 1) % this.themes.length;
        const nextTheme = this.themes[nextIndex];

        this.applyTheme(nextTheme);
    }

    /**
     * 监听主题变化
     */
    onChange(callback) {
        this.listeners.push(callback);
    }

    /**
     * 获取当前主题
     */
    getTheme() {
        return this.currentTheme;
    }

    /**
     * 创建主题切换器 UI
     */
    createThemeSwitcher() {
        const switcher = document.createElement('div');
        switcher.id = 'theme-switcher';
        switcher.className = 'theme-switcher';
        switcher.innerHTML = `
            <button class="theme-btn" id="theme-btn" title="切换主题 (G)">
                <span class="theme-icon" id="theme-icon">🎨</span>
                <span class="theme-name" id="theme-name">玻璃拟态</span>
            </button>
        `;

        document.body.appendChild(switcher);

        // 绑定点击事件
        const btn = document.getElementById('theme-btn');
        btn.addEventListener('click', () => this.toggleTheme());

        // 绑定键盘快捷键 (G键)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'g' || e.key === 'G') {
                // 如果正在输入，不触发
                if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                    return;
                }
                this.toggleTheme();
            }
        });

        this.updateSwitcherUI();
    }

    /**
     * 更新切换器 UI 显示
     */
    updateSwitcherUI() {
        const icon = document.getElementById('theme-icon');
        const name = document.getElementById('theme-name');

        if (!icon || !name) return;

        const themeInfo = {
            glass: { icon: '💎', name: '玻璃拟态' },
            pixel: { icon: '🎮', name: '像素艺术' }
        };

        const info = themeInfo[this.currentTheme];
        if (info) {
            icon.textContent = info.icon;
            name.textContent = info.name;
        }
    }
}
