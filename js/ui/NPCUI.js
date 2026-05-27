/**
 * ZJU Simulator - NPC UI
 * Handles NPC encounter display and interaction
 */

/**
 * Show NPC encounter modal
 * @param {Object} npc - NPC object
 */
function showNPCEncounter(npc) {
    if (!npc) return;

    console.log('[UI] 显示NPC遭遇:', npc.name);
    gameState.currentNPC = npc;

    const modal = document.getElementById('npc-encounter-modal');
    const cardContent = document.getElementById('npc-card-content');

    const affinity = npcSystem.getAffinity(npc.id);
    const affinityLevel = npcSystem.getAffinityLevel(affinity);
    const affinityPercent = Math.max(0, Math.min(100, ((affinity + 100) / 200) * 100));

    // Get all interactions (including locked ones)
    const interactions = npcSystem.getAllInteractions(npc.id, gameState);
    console.log('[UI] NPC互动选项:', interactions);

    // Build interaction buttons
    const interactionsHTML = interactions.map(interaction => {
        const lockedClass = interaction.locked ? 'locked' : '';
        const lockIcon = interaction.locked ? '🔒 ' : '';
        return `
            <button class="interaction-btn ${lockedClass}"
                    data-interaction-id="${interaction.id}"
                    data-locked="${interaction.locked}">
                <div class="interaction-header">
                    <span class="interaction-icon">${interaction.icon}</span>
                    <span class="interaction-name">${lockIcon}${interaction.name}</span>
                </div>
                ${interaction.lockReason ? `<div class="interaction-hint">${interaction.lockReason}</div>` : ''}
            </button>
        `;
    }).join('');

    // Affinity level class
    const affinityLevelClass = affinityLevel === '亲密' ? 'close' :
                               affinityLevel === '友好' ? 'friendly' :
                               affinityLevel === '中立' ? 'neutral' : 'hostile';

    cardContent.innerHTML = `
        <div class="npc-header">
            <span class="npc-avatar">${npc.avatar}</span>
            <div class="npc-info">
                <h3>${npc.name}</h3>
                <p>${npc.description}</p>
            </div>
        </div>
        <div class="affinity-bar-container">
            <div class="affinity-label-row">
                <span>好感度</span>
                <span class="affinity-level ${affinityLevelClass}">${affinityLevel} (${affinity})</span>
            </div>
            <div class="affinity-bar">
                <div class="affinity-fill" style="width: ${affinityPercent}%"></div>
            </div>
        </div>
        <div class="npc-interactions">
            ${interactionsHTML}
        </div>
        <button class="skip-npc-btn" onclick="skipNPCEncounter()">❌ 跳过此遭遇</button>
    `;

    // Bind interaction button events - only for unlocked buttons
    cardContent.querySelectorAll('.interaction-btn').forEach(btn => {
        const isLocked = btn.dataset.locked === 'true';
        if (!isLocked) {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                const interactionId = this.dataset.interactionId;
                console.log('[UI] 点击互动按钮:', interactionId);
                executeNPCInteraction(npc.id, interactionId);
            });
            console.log('[UI] 绑定互动按钮:', btn.dataset.interactionId);
        } else {
            console.log('[UI] 跳过锁定按钮:', btn.dataset.interactionId);
        }
    });

    modal.classList.add('active');
}

/**
 * Execute NPC interaction
 * @param {string} npcId - NPC ID
 * @param {string} interactionId - Interaction ID
 */
function executeNPCInteraction(npcId, interactionId) {
    console.log('[UI] 执行NPC互动:', npcId, interactionId);
    const result = npcSystem.executeInteraction(npcId, interactionId, gameState);

    if (!result) {
        console.error('[UI] 互动执行失败');
        return;
    }

    console.log('[UI] 互动结果:', result);

    // Apply effects using existing applyEffect function
    if (result.outcome.effects) {
        for (const stat in result.outcome.effects) {
            const value = result.outcome.effects[stat];
            if (value !== 0) {
                applyEffect(stat, value);
            }
        }
    }

    // Sync affinity to gameState
    gameState.npcAffinities[npcId] = npcSystem.getAffinity(npcId);
    gameState.npcFlags = { ...npcSystem.flags };

    // Show result
    showNPCInteractionResult(result);
}

/**
 * Show NPC interaction result
 * @param {Object} result - Interaction result
 */
function showNPCInteractionResult(result) {
    const modal = document.getElementById('npc-encounter-modal');
    modal.classList.remove('active');

    const ct = document.getElementById('result-card-content');
    const effectsHTML = [];

    // Process stat effects
    for (const stat in (result.outcome.effects || {})) {
        const value = result.outcome.effects[stat];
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
        }
    }

    // Add affinity change
    const affinityChange = result.outcome.affinityChange || 0;
    if (affinityChange !== 0) {
        const isPositive = affinityChange > 0;
        effectsHTML.push(
            '<div class="effect-item ' + (isPositive ? 'positive' : 'negative') + '">' +
            '💕 ' + (isPositive ? '+' : '') + affinityChange + ' 好感度</div>'
        );
    }

    ct.innerHTML = `
        <div class="result-text">"${result.outcome.text}"</div>
        <div class="result-effects">${effectsHTML.join('')}</div>
        <button class="result-continue-btn" onclick="closeNPCResult()">继续</button>
    `;

    document.getElementById('result-card-wrapper').classList.add('show');
    updateUI();
}

/**
 * Close NPC result modal
 */
function closeNPCResult() {
    document.getElementById('result-card-wrapper').classList.remove('show');
    gameState.currentNPC = null;
    showNextEvent();
}

/**
 * Skip NPC encounter
 */
function skipNPCEncounter() {
    console.log('[UI] 跳过NPC遭遇');
    const modal = document.getElementById('npc-encounter-modal');
    modal.classList.remove('active');
    gameState.currentNPC = null;
    showNextEvent();
}
