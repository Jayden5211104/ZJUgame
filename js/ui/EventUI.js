/**
 * ZJU Simulator - Event UI
 * Handles event display, choice selection, and result display
 */

/**
 * Get event image based on tags and category
 * @param {Object} ev - Event object
 * @returns {string|null} Image path or null
 */
function getEventImage(ev) {
    const tags = ev.scene?.tags || [];

    if (tags.includes('学渣粽') || ev.title.includes('粽')) {
        return 'pictures/event_food_zongzi_1769999554440.png';
    }
    if (tags.includes('大鸡腿') || tags.includes('食堂') || ev.category === 'food') {
        return 'pictures/event_food_canteen_1769999329611.png';
    }
    if (tags.includes('考试周') || tags.includes('学习') || ev.category === 'study') {
        return 'pictures/event_study_books_1769999603563.png';
    }

    return null;
}

/**
 * Show an event modal
 * @param {Object} ev - Event object
 */
function showEvent(ev) {
    gameState.currentEvent = ev;

    const ct = document.getElementById('event-card-content');
    const tags = ev.scene?.tags?.map(t => '<span class="event-tag">#' + t + '</span>').join('') || '';

    const choices = ev.choices.map((c, i) =>
        '<button class="choice-btn" onclick="selectChoice(' + i + ')">' +
        '<div class="choice-text">' + c.text + '</div>' +
        '<div class="choice-hint">' + (c.hint || '') + '</div>' +
        '</button>'
    ).join('');

    const eventImg = getEventImage(ev);
    const imgHTML = eventImg ? `<img src="${eventImg}" class="event-thumbnail" alt="${ev.title}">` : '';

    ct.innerHTML = `
        ${imgHTML}
        <div class="event-header">
            <span class="event-icon">${ev.location?.icon || '📌'}</span>
            <span class="event-title">${ev.title}</span>
        </div>
        <div class="event-scene">${ev.scene?.text || ''}</div>
        <div class="event-tags">${tags}</div>
        <div class="event-choices">${choices}</div>
    `;

    document.getElementById('event-card-wrapper').classList.add('show');
}

/**
 * Handle choice selection
 * @param {number} index - Choice index
 */
function selectChoice(index) {
    const result = gameState.currentEvent.choices[index].result;
    document.getElementById('event-card-wrapper').classList.remove('show');
    showResult(result);
}

/**
 * Show result modal
 * @param {Object} result - Result object with text and effects
 */
function showResult(result) {
    const ct = document.getElementById('result-card-content');
    const effectsHTML = [];

    for (const stat in (result.effects || {})) {
        const value = result.effects[stat];
        if (value !== 0) {
            const isPositive = value > 0;
            const displayValue = stat === 'gpa' ? value.toFixed(1) : Math.round(value);
            const suffix = ['hair', 'body', 'happiness', 'network'].includes(stat) ? '%' : '';

            effectsHTML.push(
                '<div class="effect-item ' + (isPositive ? 'positive' : 'negative') + '">' +
                (statIcons[stat] || '') + ' ' +
                (isPositive ? '+' : '') + displayValue + suffix +
                '</div>'
            );

            applyEffect(stat, value);
        }
    }

    ct.innerHTML = `
        <div class="result-text">"${result.text}"</div>
        <div class="result-effects">${effectsHTML.join('')}</div>
        <button class="result-continue-btn" onclick="closeResult()">继续</button>
    `;

    document.getElementById('result-card-wrapper').classList.add('show');
    updateUI();
    checkGameOver();
}

/**
 * Apply effect to game state
 * @param {string} stat - Stat name
 * @param {number} value - Change value
 */
function applyEffect(stat, value) {
    gameState.weekStatChanges[stat] = (gameState.weekStatChanges[stat] || 0) + value;

    if (stat === 'hair') {
        gameState.hair = Math.max(0, Math.min(100, gameState.hair + value));
    } else if (stat === 'body') {
        gameState.body = Math.max(0, Math.min(100, gameState.body + value));
    } else if (stat === 'gpa') {
        gameState.gpa = Math.max(0, Math.min(5, gameState.gpa + value));
    } else if (stat === 'happiness') {
        gameState.happiness = Math.max(0, Math.min(100, gameState.happiness + value));
    } else if (stat === 'network') {
        gameState.network = Math.max(0, Math.min(100, gameState.network + value));
    } else if (stat === 'money') {
        gameState.money = Math.max(0, gameState.money + value);
    }

    // Show float number via UIManager
    if (window.app?.uiManager) {
        window.app.uiManager.showFloatNumber(stat, value);
    }
}

/**
 * Close result modal and continue
 */
function closeResult() {
    document.getElementById('result-card-wrapper').classList.remove('show');
    nextDay();
}
