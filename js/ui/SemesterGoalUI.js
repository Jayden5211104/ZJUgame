/**
 * ZJU Simulator - Semester Goal UI
 * Handles semester goal selection and custom goal creation
 */

/**
 * Show semester goal selection modal
 */
function showSemesterGoalSelection() {
    if (!semesterGoalSystem || !semesterGoalSystem.loaded) {
        console.error('[UI] 学期目标系统未加载');
        beginWeek();
        return;
    }

    const modal = document.getElementById('semester-goal-modal');
    const goalsGrid = document.getElementById('goals-grid');
    const confirmBtn = document.getElementById('confirm-goal-btn');
    const semesterInfo = document.getElementById('goal-semester-info');

    // Update semester info
    semesterInfo.textContent = getSemesterName() + '学期';

    // Render goal options
    goalsGrid.innerHTML = '';
    let selectedGoalId = null;

    semesterGoalSystem.getAllGoals().forEach(goal => {
        const goalDiv = document.createElement('div');
        goalDiv.className = 'goal-option';
        goalDiv.dataset.goalId = goal.id;

        // Check if goal is unlocked
        const unlockStatus = semesterGoalSystem.isGoalUnlocked(goal, gameState);
        const isLocked = !unlockStatus.unlocked;

        if (isLocked) {
            goalDiv.classList.add('locked');
        }

        // Build unlock requirements display
        let unlockHTML = '';
        if (isLocked && unlockStatus.missingRequirements.length > 0) {
            const missing = unlockStatus.missingRequirements.map(req =>
                `${statNames[req.stat] || req.stat} ≥ ${req.required} (当前: ${Math.round(req.current)})`
            ).join(', ');
            unlockHTML = `<div class="unlock-requirements">🔒 解锁条件: ${missing}</div>`;
        }

        // Build rewards display
        const rewardsHTML = Object.entries(goal.rewards)
            .map(([stat, value]) => {
                const sign = value > 0 ? '+' : '';
                return `<span class="reward">${sign}${value} ${statNames[stat] || stat}</span>`;
            }).join('');

        // Build requirements display
        const reqHTML = Object.entries(goal.requirements)
            .map(([stat, value]) => {
                return `${statNames[stat] || stat} ≥ ${value}`;
            }).join(', ');

        goalDiv.innerHTML = `
            <div class="goal-icon">${goal.icon}</div>
            <h3>${goal.name}</h3>
            <p class="goal-desc">${goal.description}</p>
            ${unlockHTML}
            <div class="goal-requirements">目标: ${reqHTML}</div>
            <div class="goal-rewards">${rewardsHTML}</div>
            <div class="difficulty">${'⭐'.repeat(goal.difficulty)}</div>
            <p class="goal-hint">${goal.hint}</p>
        `;

        if (!isLocked) {
            goalDiv.addEventListener('click', () => {
                document.querySelectorAll('.goal-option').forEach(el => el.classList.remove('selected'));
                goalDiv.classList.add('selected');
                selectedGoalId = goal.id;
                confirmBtn.disabled = false;
            });
        }

        goalsGrid.appendChild(goalDiv);
    });

    // Add custom goal option
    const customGoalDiv = document.createElement('div');
    customGoalDiv.className = 'goal-option custom-goal-option';
    customGoalDiv.innerHTML = `
        <div class="goal-icon">✨</div>
        <h3>自定义目标</h3>
        <p class="goal-desc">创建你自己的学期目标</p>
        <div class="goal-hint">点击创建个性化目标</div>
    `;
    customGoalDiv.addEventListener('click', () => {
        modal.classList.remove('active');
        showCustomGoalCreator();
    });
    goalsGrid.appendChild(customGoalDiv);

    // Confirm button handler
    confirmBtn.onclick = () => {
        if (selectedGoalId) {
            semesterGoalSystem.selectGoal(selectedGoalId);
            gameState.currentSemesterGoal = selectedGoalId;
            gameState.semesterGoalSelected = true;
            modal.classList.remove('active');
            console.log(`[UI] 选择学期目标: ${selectedGoalId}`);
            beginWeek();
        }
    };

    modal.classList.add('active');
}

/**
 * Show custom goal creator modal
 */
function showCustomGoalCreator() {
    const modal = document.getElementById('custom-goal-modal');

    // Reset form
    document.getElementById('custom-goal-name').value = '';
    document.getElementById('custom-goal-desc').value = '';
    document.getElementById('req-gpa').value = 3.5;
    document.getElementById('req-body').value = 60;
    document.getElementById('req-happiness').value = 60;
    document.getElementById('req-network').value = 60;
    document.getElementById('req-money').value = 2000;
    document.getElementById('req-hair').value = 60;

    modal.classList.add('active');
}

/**
 * Cancel custom goal creation
 */
function cancelCustomGoal() {
    document.getElementById('custom-goal-modal').classList.remove('active');
    showSemesterGoalSelection();
}

/**
 * Confirm custom goal creation
 */
function confirmCustomGoal() {
    const name = document.getElementById('custom-goal-name').value.trim();
    const desc = document.getElementById('custom-goal-desc').value.trim();

    if (!name) {
        alert('请输入目标名称!');
        return;
    }

    // Collect requirements
    const requirements = {};
    const gpa = parseFloat(document.getElementById('req-gpa').value);
    const body = parseInt(document.getElementById('req-body').value);
    const happiness = parseInt(document.getElementById('req-happiness').value);
    const network = parseInt(document.getElementById('req-network').value);
    const money = parseInt(document.getElementById('req-money').value);
    const hair = parseInt(document.getElementById('req-hair').value);

    if (gpa > 0) requirements.gpa = gpa;
    if (body > 0) requirements.body = body;
    if (happiness > 0) requirements.happiness = happiness;
    if (network > 0) requirements.network = network;
    if (money > 0) requirements.money = money;
    if (hair > 0) requirements.hair = hair;

    // Create custom goal object
    const customGoal = {
        id: 'custom_goal',
        name: name,
        icon: '✨',
        description: desc || '自定义目标',
        difficulty: 3,
        requirements: requirements,
        rewards: {},
        partialRewards: null,
        eventModifiers: {},
        npcAffinityBonus: {},
        hint: '这是你的个性化目标'
    };

    // Add custom goal to system
    semesterGoalSystem.selectGoal('custom_goal');
    semesterGoalSystem.currentGoal = customGoal;
    gameState.currentSemesterGoal = 'custom_goal';
    gameState.semesterGoalSelected = true;

    document.getElementById('custom-goal-modal').classList.remove('active');
    console.log('[UI] 创建自定义目标:', customGoal);
    beginWeek();
}
