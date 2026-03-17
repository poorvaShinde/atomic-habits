// =============================================
// habitKIT — Script
// =============================================

const STORAGE_KEY = 'habitTrackerData';
const MAX_HABITS = 15;

let habits = [];
let selectedMonth = new Date().getMonth();
let selectedYear = new Date().getFullYear();

// ---- Init ----
function init() {
    loadData();
    updateDateInfo();
    renderMonthSelector();
    renderTracker();
    updateStats();
    initNavbarScroll();
}

function loadData() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try { habits = JSON.parse(stored); } catch (e) { habits = []; }
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

// ---- Navbar scroll effect ----
function initNavbarScroll() {
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 10);
    }, { passive: true });
}

// ---- Scroll helper ----
function scrollToTracker() {
    document.getElementById('trackerSection').scrollIntoView({ behavior: 'smooth' });
}

// ---- Date / counts ----
function updateDateInfo() {
    const today = new Date();
    const dateEl = document.getElementById('todayDate');
    if (dateEl) {
        dateEl.textContent = today.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'long',
            day: 'numeric'
        });
    }
    const navPill = document.getElementById('navHabitCount');
    if (navPill) {
        navPill.textContent = habits.length > 0
            ? `${habits.length} / ${MAX_HABITS} habits`
            : '';
        navPill.style.display = habits.length > 0 ? '' : 'none';
    }
}

// ---- Month Selector ----
function renderMonthSelector() {
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const selector = document.getElementById('monthSelector');
    selector.innerHTML = '';

    for (let m = 0; m < 12; m++) {
        const btn = document.createElement('button');
        btn.className = `month-btn${m === selectedMonth && selectedYear === currentYear ? ' active' : ''}`;
        btn.textContent = months[m];
        btn.onclick = () => {
            selectedMonth = m;
            selectedYear = currentYear;
            document.querySelectorAll('.month-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderTracker();
            updateStats();
        };
        selector.appendChild(btn);
    }
}

// ---- Utilities ----
function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

function isHabitCompletedOnDay(habitId, day) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return false;
    return habit.completedDays.includes(dateKey(selectedYear, selectedMonth, day));
}

function dateKey(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function toggleHabitDay(habitId, day) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;
    const key = dateKey(selectedYear, selectedMonth, day);
    const idx = habit.completedDays.indexOf(key);
    if (idx > -1) {
        habit.completedDays.splice(idx, 1);
    } else {
        habit.completedDays.push(key);
    }
    saveData();
    renderTracker();
    updateStats();
}

function getHabitCompletionCount(habitId) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return 0;
    const monthStr = String(selectedMonth + 1).padStart(2, '0');
    return habit.completedDays.filter(d => d.startsWith(`${selectedYear}-${monthStr}`)).length;
}

// ---- Streak (consecutive days any habit was completed) ----
function getTodayStreak() {
    if (habits.length === 0) return 0;
    let streak = 0;
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    while (true) {
        const key = dateKey(d.getFullYear(), d.getMonth(), d.getDate());
        const anyDone = habits.some(h => h.completedDays.includes(key));
        if (!anyDone) break;
        streak++;
        d.setDate(d.getDate() - 1);
    }
    return streak;
}

// ---- Render Tracker ----
function renderTracker() {
    const content = document.getElementById('trackerContent');

    if (habits.length === 0) {
        content.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🌱</div>
                <div class="empty-state-text">No habits yet. Create your first habit to get started!</div>
                <button class="btn btn-primary" onclick="openAddHabitModal()">Add First Habit</button>
            </div>
        `;
        return;
    }

    const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
    let html = '<div class="tracker-grid"><div class="grid-row">';

    // Header row
    html += '<div class="grid-cell header habit-name">Habit</div>';
    for (let day = 1; day <= daysInMonth; day++) {
        html += `<div class="grid-cell header">${day}</div>`;
    }
    html += '<div class="grid-cell header total-header">Total</div>';
    html += '</div>';

    // Habit rows
    habits.forEach(habit => {
        html += '<div class="grid-row">';
        html += `<div class="grid-cell habit-name">
            <span class="habit-name-text" title="${habit.name}">${habit.name}</span>
            <button class="habit-delete" onclick="deleteHabit('${habit.id}')" title="Delete habit">×</button>
        </div>`;

        for (let day = 1; day <= daysInMonth; day++) {
            const completed = isHabitCompletedOnDay(habit.id, day);
            html += `<div class="grid-cell day-cell ${completed ? 'completed' : ''}" onclick="toggleHabitDay('${habit.id}', ${day})" title="Click to mark complete">●</div>`;
        }

        const total = getHabitCompletionCount(habit.id);
        html += `<div class="grid-cell total">${total}</div>`;
        html += '</div>';
    });

    html += '</div>';
    content.innerHTML = html;
}



// ---- Stats ----
function updateStats() {
    document.getElementById('totalHabits').textContent = habits.length;

    const today = new Date();
    const isThisMonth = today.getMonth() === selectedMonth && today.getFullYear() === selectedYear;

    // Today's completion
    if (isThisMonth) {
        const todayStr = dateKey(today.getFullYear(), today.getMonth(), today.getDate());
        const completed = habits.filter(h => h.completedDays.includes(todayStr)).length;
        const pct = habits.length > 0 ? Math.round((completed / habits.length) * 100) : 0;
        document.getElementById('todayCompletion').textContent = pct + '%';
    } else {
        document.getElementById('todayCompletion').textContent = '—';
    }

    // Month completion
    const monthStr = String(selectedMonth + 1).padStart(2, '0');
    let totalDays = 0, completedDays = 0;
    habits.forEach(habit => {
        const days = getDaysInMonth(selectedYear, selectedMonth);
        totalDays += days;
        completedDays += habit.completedDays.filter(d => d.startsWith(`${selectedYear}-${monthStr}`)).length;
    });
    const monthPct = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;
    document.getElementById('monthCompletion').textContent = monthPct + '%';

    // Streak
    const streakEl = document.getElementById('streakCount');
    if (streakEl) streakEl.textContent = getTodayStreak();

    updateDateInfo();
}

// ---- Delete habit ----
function deleteHabit(id) {
    habits = habits.filter(h => h.id !== id);
    saveData();
    updateDateInfo();
    renderTracker();
    updateStats();
}

// ---- Modal ----
function openAddHabitModal() {
    if (habits.length >= MAX_HABITS) {
        alert(`You've reached the maximum of ${MAX_HABITS} habits!`);
        return;
    }
    document.getElementById('addHabitModal').classList.add('active');
    setTimeout(() => document.getElementById('habitNameInput').focus(), 100);
}

function closeAddHabitModal() {
    document.getElementById('addHabitModal').classList.remove('active');
    document.getElementById('habitNameInput').value = '';
    document.getElementById('habitDescInput').value = '';
}

function addHabit() {
    const name = document.getElementById('habitNameInput').value.trim();
    if (!name) {
        document.getElementById('habitNameInput').focus();
        return;
    }
    habits.push({
        id: Date.now().toString(),
        name,
        description: document.getElementById('habitDescInput').value.trim(),
        createdAt: new Date().toISOString(),
        completedDays: []
    });
    saveData();
    closeAddHabitModal();
    updateDateInfo();
    renderMonthSelector();
    renderTracker();
    updateStats();
}

// Close modal on Escape
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAddHabitModal();
});

// Close modal on Enter in name input
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('habitNameInput').addEventListener('keydown', e => {
        if (e.key === 'Enter') addHabit();
    });
});

// ---- Export ----
function exportData() {
    const dataStr = JSON.stringify(habits, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitkit-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// ---- Boot ----
window.addEventListener('DOMContentLoaded', init);
