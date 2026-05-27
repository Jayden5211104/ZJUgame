/**
 * ZJU Simulator - Ending UI
 * Handles special endings, victory, and game over displays
 */

/**
 * Show special ending modal
 * @param {Object} endingData - Ending data object
 */
function showSpecialEnding(endingData) {
    const modal = document.getElementById('special-ending-modal');
    const content = document.getElementById('special-ending-content');

    const ending = endingData.ending;

    // Build stats display
    const statsHTML = `
        <div class="ending-stat-item">
            <div class="label">GPA</div>
            <div class="value">${gameState.gpa.toFixed(2)}</div>
        </div>
        <div class="ending-stat-item">
            <div class="label">人脉</div>
            <div class="value">${gameState.network}</div>
        </div>
        <div class="ending-stat-item">
            <div class="label">快乐</div>
            <div class="value">${gameState.happiness}</div>
        </div>
        <div class="ending-stat-item">
            <div class="label">体力</div>
            <div class="value">${gameState.body}</div>
        </div>
        <div class="ending-stat-item">
            <div class="label">发量</div>
            <div class="value">${gameState.hair}</div>
        </div>
        <div class="ending-stat-item">
            <div class="label">金钱</div>
            <div class="value">¥${gameState.money}</div>
        </div>
    `;

    content.innerHTML = `
        <div class="ending-icon">${ending.icon}</div>
        <div class="ending-name">${ending.name}</div>
        <div class="ending-description">${ending.description}</div>
        <div class="ending-text">${ending.endingText}</div>
        <div class="ending-stats">${statsHTML}</div>
        <button class="restart-btn" onclick="restartGame()">再来一次</button>
    `;

    modal.classList.add('active');

    // Trigger confetti effect
    if (window.confetti && endingData.isSpecial) {
        setTimeout(() => {
            confetti({
                particleCount: 150,
                spread: 120,
                origin: { y: 0.6 }
            });
        }, 500);
    }
}

/**
 * Show victory screen
 */
function showVictory() {
    gameState.isPlaying = false;

    // Trigger confetti animation
    if (window.confetti) {
        const duration = 5 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

        const random = (min, max) => Math.random() * (max - min) + min;

        const interval = setInterval(() => {
            const timeLeft = animationEnd - Date.now();
            if (timeLeft <= 0) return clearInterval(interval);

            const particleCount = 50 * (timeLeft / duration);
            confetti(Object.assign({}, defaults, {
                particleCount,
                origin: { x: random(0.1, 0.3), y: Math.random() - 0.2 }
            }));
            confetti(Object.assign({}, defaults, {
                particleCount,
                origin: { x: random(0.7, 0.9), y: Math.random() - 0.2 }
            }));
        }, 250);
    }

    // Check for special ending
    if (endingSystem && endingSystem.loaded) {
        const endingData = endingSystem.getFinalEnding(
            gameState,
            gameState.npcAffinities,
            gameState.npcFlags
        );

        if (endingData.isSpecial) {
            showSpecialEnding(endingData);
            return;
        }
    }

    // Default victory screen
    document.getElementById('victory-message').innerHTML = `
        你成功在浙大生存了四年并顺利毕业！<br><br>
        最终绩点: ${gameState.gpa.toFixed(2)}<br>
        剩余发量: ${Math.round(gameState.hair)}%<br>
        存款余额: ${Math.round(gameState.money)}元<br><br>
        这是一个罕见的成就！
    `;

    const vic = document.getElementById('victory');
    vic.classList.add('show');

    // Add illustration
    let img = vic.querySelector('.result-illustration');
    if (!img) {
        img = document.createElement('img');
        img.className = 'result-illustration';
        img.src = 'pictures/ui_victory_graduation_1770001066194.png';
        const icon = vic.querySelector('.victory-icon');
        if (icon) icon.parentNode.insertBefore(img, icon.nextSibling);
    }
}

/**
 * Show game over screen
 * @param {string} icon - Icon for the game over reason
 * @param {string} subtitle - Subtitle/reason
 * @param {string} message - Detailed message
 */
function showGameOver(icon, subtitle, message) {
    gameState.isPlaying = false;

    document.getElementById('game-over-icon').textContent = icon;
    document.getElementById('game-over-subtitle').textContent = subtitle;
    document.getElementById('game-over-message').textContent = message;

    const go = document.getElementById('game-over');
    go.classList.add('show');

    // Determine illustration
    let imgUrl = 'pictures/ui_gameover_bald_1770001029454.png';
    if (subtitle.includes('秃')) {
        imgUrl = 'pictures/ui_gameover_bald_1770001029454.png';
    } else if (subtitle.includes('体测') || subtitle.includes('饿')) {
        imgUrl = 'pictures/ui_mascot_tired_1770000995244.png';
    }

    // Add or update illustration
    let img = go.querySelector('.result-illustration');
    if (!img) {
        img = document.createElement('img');
        img.className = 'result-illustration';
        const iconEl = document.getElementById('game-over-icon');
        if (iconEl) iconEl.parentNode.insertBefore(img, iconEl.nextSibling);
    }
    img.src = imgUrl;
}

/**
 * Show week summary with mascot and confetti
 */
function showWeekSummary() {
    // Trigger confetti for GPA increase
    if (gameState.weekStatChanges.gpa > 0 && window.confetti) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }

    // Determine mascot mood
    let mascotImg = 'pictures/ui_mascot_thinking_1770000962810.png';
    const totalChange = Object.values(gameState.weekStatChanges).reduce((a, b) => a + b, 0);

    if (gameState.weekStatChanges.happiness > 5 || totalChange > 10) {
        mascotImg = 'pictures/ui_mascot_happy_1770000929385.png';
    }
    if (gameState.weekStatChanges.happiness < -5 || gameState.weekStatChanges.body < -5) {
        mascotImg = 'pictures/ui_mascot_tired_1770000995244.png';
    }

    // Build summary content
    const ct = document.getElementById('summary-content');
    let statsHTML = '';

    for (const stat in statIcons) {
        const change = gameState.weekStatChanges[stat] || 0;
        const currentValue = stat === 'gpa' ?
            gameState.gpa.toFixed(2) :
            stat === 'money' ?
                Math.round(gameState.money) :
                Math.round(gameState[stat]) + '%';

        const changeText = change !== 0 ?
            (change > 0 ? '+' : '') + (stat === 'gpa' ? change.toFixed(1) : Math.round(change)) :
            '-';

        const changeClass = change > 0 ? 'positive' : change < 0 ? 'negative' : '';

        statsHTML += `
            <div class="summary-stat">
                <div class="icon">${statIcons[stat]}</div>
                <div class="value">${currentValue}</div>
                <div class="change ${changeClass}">${changeText}</div>
            </div>
        `;
    }

    ct.innerHTML = `
        <div class="summary-title">第${gameState.week}周结束</div>
        <img src="${mascotImg}" class="mascot-image" alt="mascot">
        <div class="summary-stats">${statsHTML}</div>
        <button class="next-week-btn" onclick="startNextWeek()">进入下一周</button>
    `;

    document.getElementById('week-summary').classList.add('show');
}
