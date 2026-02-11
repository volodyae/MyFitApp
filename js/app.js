// =============================================
// SMART FITNESS COACH - ГЛАВНАЯ ЛОГИКА
// =============================================

// =============================================
// ИНИЦИАЛИЗАЦИЯ И ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ
// =============================================

let appData = {
    profile: { ...userProfile },
    weightHistory: [],
    workoutHistory: [],
    dailyData: [],
    achievements: [],
    notifications: [],
    currentStreak: 0
};

let weightChart = null;

// =============================================
// ЗАГРУЗКА ДАННЫХ ИЗ LOCALSTORAGE
// =============================================

function loadData() {
    const savedData = localStorage.getItem('smartFitnessData');
    if (savedData) {
        try {
            const parsed = JSON.parse(savedData);
            appData = { ...appData, ...parsed };
            
            // Проверка и обновление текущего веса
            if (appData.weightHistory.length > 0) {
                const latestWeight = appData.weightHistory[appData.weightHistory.length - 1];
                appData.profile.currentWeight = latestWeight.weight;
            }
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
        }
    } else {
        // Первый запуск - добавляем начальный вес
        addWeightEntry(new Date().toISOString().split('T')[0], userProfile.currentWeight);
    }
}

// =============================================
// СОХРАНЕНИЕ ДАННЫХ В LOCALSTORAGE
// =============================================

function saveData() {
    try {
        localStorage.setItem('smartFitnessData', JSON.stringify(appData));
    } catch (error) {
        console.error('Ошибка сохранения данных:', error);
        showNotification('Ошибка сохранения данных', 'error');
    }
}

// =============================================
// НАВИГАЦИЯ
// =============================================

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page');
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const pageName = item.dataset.page;
            
            // Удаляем активный класс со всех элементов
            navItems.forEach(nav => nav.classList.remove('active'));
            pages.forEach(page => page.classList.remove('active'));
            
            // Добавляем активный класс
            item.classList.add('active');
            document.getElementById(pageName + 'Page').classList.add('active');
            
            // Обновляем заголовок
            const titles = {
                'dashboard': 'Панель управления',
                'profile': 'Мой профиль',
                'workout': 'Программа тренировок',
                'progress': 'Прогресс и аналитика',
                'nutrition': 'План питания',
                'shoulder': 'Здоровье плеча'
            };
            document.getElementById('pageTitle').textContent = titles[pageName] || 'Smart Fitness Coach';
            
            // Обновляем контент при переходе на страницу
            if (pageName === 'dashboard') {
                updateDashboard();
            } else if (pageName === 'workout') {
                renderWorkoutPlan();
            } else if (pageName === 'progress') {
                updateProgressPage();
            } else if (pageName === 'profile') {
                updateProfilePage();
            }
            
            // Закрываем сайдбар на мобильных
            if (window.innerWidth <= 768) {
                closeSidebar();
            }
        });
    });
    
    // Мобильное меню
    const menuBtn = document.getElementById('menuBtn');
    const closeSidebarBtn = document.getElementById('closeSidebar');
    const mobileOverlay = document.getElementById('mobileOverlay');
    
    menuBtn.addEventListener('click', openSidebar);
    closeSidebarBtn.addEventListener('click', closeSidebar);
    mobileOverlay.addEventListener('click', closeSidebar);
}

function openSidebar() {
    document.getElementById('sidebar').classList.add('active');
    document.getElementById('mobileOverlay').classList.add('active');
}

function closeSidebar() {
    document.getElementById('sidebar').classList.remove('active');
    document.getElementById('mobileOverlay').classList.remove('active');
}

// =============================================
// ОБНОВЛЕНИЕ ГЛАВНОЙ ПАНЕЛИ
// =============================================

function updateDashboard() {
    updateCurrentDate();
    updateWelcomeStats();
    updateGoalProgress();
    updateWeightChart();
    updateTodayWorkout();
    updateAchievements();
    updateQuickStats();
    updateMotivationalQuote();
}

function updateCurrentDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = now.toLocaleDateString('ru-RU', options);
    document.getElementById('currentDate').textContent = dateStr;
}

function updateWelcomeStats() {
    const currentWeight = appData.profile.currentWeight;
    document.getElementById('currentWeight').textContent = currentWeight.toFixed(1);
    document.getElementById('workoutStreak').textContent = appData.currentStreak;
}

function updateGoalProgress() {
    const currentWeight = appData.profile.currentWeight;
    const targetWeight = appData.profile.targetWeight;
    const startWeight = userProfile.currentWeight; // 92 кг
    
    const totalToLose = startWeight - targetWeight; // 17 кг
    const lostWeight = startWeight - currentWeight;
    const remainingWeight = currentWeight - targetWeight;
    
    const progressPercent = Math.min((lostWeight / totalToLose) * 100, 100);
    
    document.getElementById('dashCurrentWeight').textContent = currentWeight.toFixed(1) + ' кг';
    document.getElementById('goalProgress').style.width = progressPercent + '%';
    document.getElementById('lostWeight').textContent = lostWeight.toFixed(1) + ' кг потеряно';
    document.getElementById('remainingWeight').textContent = Math.max(remainingWeight, 0).toFixed(1) + ' кг осталось';
}

function updateWeightChart() {
    const canvas = document.getElementById('weightChart');
    const ctx = canvas.getContext('2d');
    
    // Получаем период
    const period = document.getElementById('chartPeriod').value;
    let data = [...appData.weightHistory];
    
    // Фильтруем данные по периоду
    if (period !== 'all') {
        const daysAgo = parseInt(period);
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysAgo);
        data = data.filter(entry => new Date(entry.date) >= cutoffDate);
    }
    
    // Если нет данных, создаем начальную точку
    if (data.length === 0) {
        data = [{
            date: new Date().toISOString().split('T')[0],
            weight: userProfile.currentWeight
        }];
    }
    
    // Подготовка данных для графика
    const labels = data.map(entry => {
        const date = new Date(entry.date);
        return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    });
    
    const weights = data.map(entry => entry.weight);
    const targetLine = new Array(data.length).fill(appData.profile.targetWeight);
    
    // Уничтожаем старый график
    if (weightChart) {
        weightChart.destroy();
    }
    
    // Создаем новый график
    weightChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Вес',
                    data: weights,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 5,
                    pointHoverRadius: 7
                },
                {
                    label: 'Цель (75 кг)',
                    data: targetLine,
                    borderColor: '#10b981',
                    borderWidth: 2,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + context.parsed.y.toFixed(1) + ' кг';
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    min: Math.floor(Math.min(...weights, appData.profile.targetWeight) - 2),
                    max: Math.ceil(Math.max(...weights) + 2),
                    ticks: {
                        callback: function(value) {
                            return value + ' кг';
                        }
                    }
                }
            }
        }
    });
}

function updateTodayWorkout() {
    const today = new Date().getDay(); // 0 = воскресенье, 1 = понедельник и т.д.
    
    // Переводим в наш формат (1 = понедельник)
    const dayMap = {
        1: 1, // Понедельник - День 1
        3: 2, // Среда - День 2
        5: 3, // Пятница - День 3
        6: 4, // Суббота - День 4
        0: 4  // Воскресенье - День 4 (альтернатива)
    };
    
    const workoutDay = dayMap[today];
    
    if (workoutDay) {
        const workout = workoutProgram.find(w => w.day === workoutDay);
        document.getElementById('todayWorkoutBadge').textContent = workout.name;
        document.getElementById('todayWorkoutBadge').style.display = 'inline-block';
        document.getElementById('todayWorkoutDescription').textContent = workout.description + ' (' + workout.duration + ')';
        
        // Проверяем, выполнена ли тренировка сегодня
        const todayDate = new Date().toISOString().split('T')[0];
        const completedToday = appData.workoutHistory.some(w => w.date === todayDate && w.day === workoutDay);
        
        if (completedToday) {
            document.getElementById('startWorkoutBtn').style.display = 'none';
            document.getElementById('completeWorkoutBtn').style.display = 'none';
            document.getElementById('todayWorkoutDescription').textContent = '✅ Тренировка выполнена! Отличная работа!';
        } else {
            document.getElementById('startWorkoutBtn').style.display = 'block';
            document.getElementById('completeWorkoutBtn').style.display = 'none';
        }
    } else {
        document.getElementById('todayWorkoutBadge').textContent = 'День отдыха';
        document.getElementById('todayWorkoutBadge').style.display = 'inline-block';
        document.getElementById('todayWorkoutDescription').textContent = 'Сегодня отдых - восстановление так же важно, как и тренировка!';
        document.getElementById('startWorkoutBtn').style.display = 'none';
        document.getElementById('completeWorkoutBtn').style.display = 'none';
    }
}

function updateAchievements() {
    const grid = document.getElementById('achievementsGrid');
    grid.innerHTML = '';
    
    achievements.forEach(achievement => {
        const isUnlocked = checkAchievement(achievement);
        const div = document.createElement('div');
        div.className = 'achievement' + (isUnlocked ? ' unlocked' : '');
        div.innerHTML = `
            <i class="fas ${achievement.icon}"></i>
            <span class="achievement-name">${achievement.name}</span>
        `;
        div.title = achievement.description;
        grid.appendChild(div);
    });
}

function checkAchievement(achievement) {
    switch (achievement.type) {
        case 'streak':
            return appData.currentStreak >= achievement.requirement;
        case 'weight_loss':
            const lostWeight = userProfile.currentWeight - appData.profile.currentWeight;
            return lostWeight >= achievement.requirement;
        case 'total_workouts':
            return appData.workoutHistory.length >= achievement.requirement;
        case 'goal_weight':
            return appData.profile.currentWeight <= achievement.requirement;
        default:
            return false;
    }
}

function updateQuickStats() {
    const todayDate = new Date().toISOString().split('T')[0];
    const todayData = appData.dailyData.find(d => d.date === todayDate) || {};
    
    document.getElementById('totalWorkouts').textContent = appData.workoutHistory.length;
    document.getElementById('todayWater').textContent = todayData.water || 0;
    document.getElementById('todayCalories').textContent = todayData.calories || 0;
    document.getElementById('todaySleep').textContent = todayData.sleep || 0;
}

function updateMotivationalQuote() {
    const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];
    document.getElementById('motivationText').textContent = randomQuote;
}

// =============================================
// ПРОГРАММА ТРЕНИРОВОК
// =============================================

function renderWorkoutPlan() {
    const container = document.getElementById('workoutPlan');
    container.innerHTML = '';
    
    workoutProgram.forEach(workout => {
        const workoutDiv = document.createElement('div');
        workoutDiv.className = 'workout-day';
        
        let exercisesHTML = '';
        workout.exercises.forEach(exercise => {
            let exerciseClass = 'exercise-item';
            if (exercise.warning) exerciseClass += ' warning';
            if (exercise.recommended) exerciseClass += ' recommended';
            
            exercisesHTML += `
                <div class="${exerciseClass}" onclick="showExerciseModal('${workout.day}', '${exercise.name}')">
                    <div class="exercise-name">
                        ${exercise.warning ? '⚠️ ' : ''}
                        ${exercise.recommended ? '✅ ' : ''}
                        ${exercise.name}
                    </div>
                    <div class="exercise-sets">${exercise.sets}</div>
                    <div class="exercise-description">${exercise.description}</div>
                </div>
            `;
        });
        
        workoutDiv.innerHTML = `
            <div class="workout-day-header" onclick="toggleWorkoutDay(${workout.day})">
                <div class="workout-day-title">
                    <div class="day-number">${workout.day}</div>
                    <div class="day-info">
                        <h3>${workout.name}</h3>
                        <p class="day-duration">${workout.duration}</p>
                    </div>
                </div>
                <i class="fas fa-chevron-down toggle-icon"></i>
            </div>
            <div class="workout-day-body">
                <div class="warmup-section">
                    <h4><i class="fas fa-fire"></i> Разминка:</h4>
                    <p>${workout.warmup}</p>
                </div>
                <div class="exercises-list">
                    ${exercisesHTML}
                </div>
                <div class="cardio-section">
                    <h4><i class="fas fa-running"></i> Кардио:</h4>
                    <p>${workout.cardio}</p>
                </div>
                <div class="cooldown-section">
                    <h4><i class="fas fa-spa"></i> Заминка:</h4>
                    <p>${workout.cooldown}</p>
                    ${workout.specialNote ? '<p class="special-note">' + workout.specialNote + '</p>' : ''}
                </div>
                <button class="btn-success btn-large workout-complete-btn" onclick="completeWorkout(${workout.day})">
                    <i class="fas fa-check"></i> Отметить выполненной
                </button>
            </div>
        `;
        
        container.appendChild(workoutDiv);
    });
}

function toggleWorkoutDay(day) {
    const workoutDays = document.querySelectorAll('.workout-day');
    workoutDays[day - 1].classList.toggle('expanded');
}

function showExerciseModal(day, exerciseName) {
    const workout = workoutProgram.find(w => w.day == day);
    const exercise = workout.exercises.find(e => e.name === exerciseName);
    
    document.getElementById('modalExerciseName').textContent = exercise.name;
    document.getElementById('modalExerciseContent').innerHTML = `
        <p><strong>Подходы и повторения:</strong> ${exercise.sets}</p>
        <p><strong>Описание:</strong> ${exercise.description}</p>
        ${exercise.tips ? '<p><strong>Советы:</strong> ' + exercise.tips + '</p>' : ''}
        ${exercise.warning ? '<p class="warning-text">⚠️ Будьте осторожны с весом! При дискомфорте - остановитесь.</p>' : ''}
        ${exercise.recommended ? '<p class="success-text">✅ Рекомендовано для здоровья плеч!</p>' : ''}
    `;
    
    document.getElementById('exerciseModal').classList.add('active');
}

function closeExerciseModal() {
    document.getElementById('exerciseModal').classList.remove('active');
}

function completeWorkout(day) {
    const todayDate = new Date().toISOString().split('T')[0];
    
    // Проверяем, не выполнена ли уже
    const alreadyCompleted = appData.workoutHistory.some(w => w.date === todayDate && w.day === day);
    if (alreadyCompleted) {
        showNotification('Эта тренировка уже отмечена как выполненная!', 'info');
        return;
    }
    
    // Добавляем в историю
    appData.workoutHistory.push({
        date: todayDate,
        day: day,
        completed: true
    });
    
    // Обновляем серию
    updateStreak();
    
    // Сохраняем
    saveData();
    
    // Показываем уведомление
    showNotification('🎉 Отличная работа! Тренировка выполнена!', 'success');
    
    // Обновляем интерфейс
    updateDashboard();
}

// =============================================
// БЫСТРОЕ ДОБАВЛЕНИЕ ВЕСА
// =============================================

document.getElementById('quickWeightBtn').addEventListener('click', () => {
    const input = document.getElementById('quickWeightInput');
    const weight = parseFloat(input.value);
    
    if (weight && weight > 0 && weight < 200) {
        const todayDate = new Date().toISOString().split('T')[0];
        addWeightEntry(todayDate, weight);
        input.value = '';
        updateDashboard();
        showNotification('Вес записан!', 'success');
    } else {
        showNotification('Введите корректный вес', 'error');
    }
});

// =============================================
// УПРАВЛЕНИЕ ВЕСОМ
// =============================================

function addWeightEntry(date, weight) {
    // Проверяем, есть ли уже запись на эту дату
    const existingIndex = appData.weightHistory.findIndex(entry => entry.date === date);
    
    if (existingIndex >= 0) {
        // Обновляем существующую запись
        appData.weightHistory[existingIndex].weight = weight;
    } else {
        // Добавляем новую запись
        appData.weightHistory.push({ date, weight });
    }
    
    // Сортируем по дате
    appData.weightHistory.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    // Обновляем текущий вес
    appData.profile.currentWeight = weight;
    
    // Сохраняем
    saveData();
}

// =============================================
// СТРАНИЦА ПРОГРЕССА
// =============================================

function updateProgressPage() {
    updateWeightTrackingForm();
    updateWeightHistory();
    updateDailyTrackingForm();
    updateWorkoutHistoryStats();
    updateAnalytics();
}

function updateWeightTrackingForm() {
    // Устанавливаем сегодняшнюю дату
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('weightDate').value = today;
    document.getElementById('weightDate').max = today;
}

function updateWeightHistory() {
    const list = document.getElementById('weightList');
    
    if (appData.weightHistory.length === 0) {
        list.innerHTML = '<p class="no-data">Нет записей</p>';
        return;
    }
    
    // Показываем последние 10 записей
    const recentEntries = [...appData.weightHistory].reverse().slice(0, 10);
    
    list.innerHTML = recentEntries.map(entry => {
        const date = new Date(entry.date);
        const dateStr = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
        
        return `
            <div class="weight-entry">
                <span class="weight-date">${dateStr}</span>
                <span class="weight-value">${entry.weight.toFixed(1)} кг</span>
            </div>
        `;
    }).join('');
}

function updateDailyTrackingForm() {
    const todayDate = new Date().toISOString().split('T')[0];
    const todayData = appData.dailyData.find(d => d.date === todayDate);
    
    if (todayData) {
        document.getElementById('waterCount').textContent = todayData.water || 0;
        document.getElementById('caloriesInput').value = todayData.calories || '';
        document.getElementById('sleepInput').value = todayData.sleep || '';
        document.getElementById('notesInput').value = todayData.notes || '';
    } else {
        document.getElementById('waterCount').textContent = '0';
        document.getElementById('caloriesInput').value = '';
        document.getElementById('sleepInput').value = '';
        document.getElementById('notesInput').value = '';
    }
}

function updateWorkoutHistoryStats() {
    const total = appData.workoutHistory.length;
    
    // Подсчет тренировок за эту неделю
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const thisWeek = appData.workoutHistory.filter(w => new Date(w.date) >= weekAgo).length;
    
    // Подсчет тренировок за этот месяц
    const monthAgo = new Date();
    monthAgo.setDate(monthAgo.getDate() - 30);
    const thisMonth = appData.workoutHistory.filter(w => new Date(w.date) >= monthAgo).length;
    
    document.getElementById('totalWorkoutsCount').textContent = total;
    document.getElementById('thisWeekWorkouts').textContent = thisWeek;
    document.getElementById('thisMonthWorkouts').textContent = thisMonth;
}

function updateAnalytics() {
    // Средняя потеря веса в неделю
    if (appData.weightHistory.length >= 2) {
        const firstEntry = appData.weightHistory[0];
        const lastEntry = appData.weightHistory[appData.weightHistory.length - 1];
        const daysDiff = (new Date(lastEntry.date) - new Date(firstEntry.date)) / (1000 * 60 * 60 * 24);
        const weightDiff = firstEntry.weight - lastEntry.weight;
        const weeksCount = daysDiff / 7;
        const avgWeeklyLoss = weeksCount > 0 ? (weightDiff / weeksCount).toFixed(2) : 0;
        
        document.getElementById('avgWeeklyLoss').textContent = avgWeeklyLoss + ' кг';
        
        // Прогноз достижения цели
        if (avgWeeklyLoss > 0) {
            const remainingWeight = appData.profile.currentWeight - appData.profile.targetWeight;
            const weeksToGoal = Math.ceil(remainingWeight / avgWeeklyLoss);
            const goalDate = new Date();
            goalDate.setDate(goalDate.getDate() + (weeksToGoal * 7));
            const goalDateStr = goalDate.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
            
            document.getElementById('goalForecast').textContent = goalDateStr;
        } else {
            document.getElementById('goalForecast').textContent = 'Недостаточно данных';
        }
    } else {
        document.getElementById('avgWeeklyLoss').textContent = '0 кг';
        document.getElementById('goalForecast').textContent = 'Недостаточно данных';
    }
    
    // Средние калории
    const recentDays = appData.dailyData.slice(-7);
    if (recentDays.length > 0) {
        const avgCalories = Math.round(
            recentDays.reduce((sum, day) => sum + (day.calories || 0), 0) / recentDays.length
        );
        document.getElementById('avgCalories').textContent = avgCalories + ' ккал';
    } else {
        document.getElementById('avgCalories').textContent = '0 ккал';
    }
    
    // Процент выполнения тренировок
    const daysActive = (new Date() - new Date(appData.weightHistory[0]?.date || new Date())) / (1000 * 60 * 60 * 24);
    const expectedWorkouts = Math.floor(daysActive / 7) * 4; // 4 тренировки в неделю
    const completionRate = expectedWorkouts > 0 ? Math.round((appData.workoutHistory.length / expectedWorkouts) * 100) : 0;
    
    document.getElementById('workoutCompletion').textContent = Math.min(completionRate, 100) + '%';
}

// =============================================
// ОБРАБОТЧИКИ СОБЫТИЙ ПРОГРЕССА
// =============================================

document.getElementById('addWeightBtn').addEventListener('click', () => {
    const date = document.getElementById('weightDate').value;
    const weight = parseFloat(document.getElementById('weightValue').value);
    
    if (!date || !weight || weight <= 0 || weight >= 200) {
        showNotification('Введите корректные данные', 'error');
        return;
    }
    
    addWeightEntry(date, weight);
    updateProgressPage();
    updateDashboard();
    showNotification('Вес записан!', 'success');
    
    document.getElementById('weightValue').value = '';
});

document.getElementById('waterPlus').addEventListener('click', () => {
    updateDailyWater(1);
});

document.getElementById('waterMinus').addEventListener('click', () => {
    updateDailyWater(-1);
});

function updateDailyWater(change) {
    const todayDate = new Date().toISOString().split('T')[0];
    let todayData = appData.dailyData.find(d => d.date === todayDate);
    
    if (!todayData) {
        todayData = { date: todayDate, water: 0, calories: 0, sleep: 0, notes: '' };
        appData.dailyData.push(todayData);
    }
    
    todayData.water = Math.max(0, Math.min(20, (todayData.water || 0) + change));
    
    document.getElementById('waterCount').textContent = todayData.water;
    saveData();
    updateQuickStats();
}

document.getElementById('saveDailyDataBtn').addEventListener('click', () => {
    const todayDate = new Date().toISOString().split('T')[0];
    let todayData = appData.dailyData.find(d => d.date === todayDate);
    
    if (!todayData) {
        todayData = { date: todayDate };
        appData.dailyData.push(todayData);
    }
    
    todayData.water = parseInt(document.getElementById('waterCount').textContent) || 0;
    todayData.calories = parseInt(document.getElementById('caloriesInput').value) || 0;
    todayData.sleep = parseFloat(document.getElementById('sleepInput').value) || 0;
    todayData.notes = document.getElementById('notesInput').value || '';
    
    saveData();
    updateQuickStats();
    updateAnalytics();
    showNotification('Данные сохранены!', 'success');
});

// =============================================
// СТРАНИЦА ПРОФИЛЯ
// =============================================

function updateProfilePage() {
    document.getElementById('profileCurrentWeight').textContent = appData.profile.currentWeight.toFixed(1) + ' кг';
    
    // BMI
    const height = appData.profile.height / 100; // в метрах
    const bmi = appData.profile.currentWeight / (height * height);
    document.getElementById('currentBMI').textContent = bmi.toFixed(1);
    
    let bmiStatus = '';
    let bmiPosition = 0;
    
    if (bmi < 18.5) {
        bmiStatus = 'Недостаточный вес';
        bmiPosition = ((bmi / 18.5) * 25);
    } else if (bmi < 25) {
        bmiStatus = 'Норма';
        bmiPosition = 25 + (((bmi - 18.5) / (25 - 18.5)) * 25);
    } else if (bmi < 30) {
        bmiStatus = 'Избыточный вес';
        bmiPosition = 50 + (((bmi - 25) / (30 - 25)) * 25);
    } else {
        bmiStatus = 'Ожирение';
        bmiPosition = Math.min(75 + (((bmi - 30) / 10) * 25), 100);
    }
    
    document.getElementById('bmiStatus').textContent = bmiStatus;
    document.getElementById('bmiMarker').style.left = bmiPosition + '%';
}

// =============================================
// СЕРИЯ ТРЕНИРОВОК (STREAK)
// =============================================

function updateStreak() {
    if (appData.workoutHistory.length === 0) {
        appData.currentStreak = 0;
        return;
    }
    
    // Сортируем по дате (новые первыми)
    const sorted = [...appData.workoutHistory].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    // Проверяем последовательность дней
    for (let i = 0; i < sorted.length; i++) {
        const workoutDate = new Date(sorted[i].date);
        workoutDate.setHours(0, 0, 0, 0);
        
        const daysDiff = Math.floor((currentDate - workoutDate) / (1000 * 60 * 60 * 24));
        
        if (daysDiff === streak) {
            streak++;
        } else if (daysDiff > streak) {
            break;
        }
    }
    
    appData.currentStreak = streak;
}

// =============================================
// УВЕДОМЛЕНИЯ
// =============================================

function showNotification(message, type = 'info') {
    const notification = {
        id: Date.now(),
        message: message,
        type: type,
        timestamp: new Date().toISOString()
    };
    
    appData.notifications.unshift(notification);
    
    // Ограничиваем до 50 уведомлений
    if (appData.notifications.length > 50) {
        appData.notifications = appData.notifications.slice(0, 50);
    }
    
    updateNotificationBadge();
    saveData();
    
    // Показываем toast
    showToast(message, type);
}

function updateNotificationBadge() {
    const badge = document.getElementById('notificationBadge');
    const count = appData.notifications.length;
    badge.textContent = Math.min(count, 99);
    badge.style.display = count > 0 ? 'block' : 'none';
}

function showToast(message, type) {
    // Создаем toast элемент
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#2563eb'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 12px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Добавляем CSS для анимации toast
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// =============================================
// ПАНЕЛЬ УВЕДОМЛЕНИЙ
// =============================================

document.getElementById('notificationBtn').addEventListener('click', () => {
    const panel = document.getElementById('notificationPanel');
    panel.classList.toggle('active');
    updateNotificationList();
});

function updateNotificationList() {
    const list = document.getElementById('notificationList');
    
    if (appData.notifications.length === 0) {
        list.innerHTML = '<p class="no-notifications">Нет новых уведомлений</p>';
        return;
    }
    
    list.innerHTML = appData.notifications.map(notif => {
        const date = new Date(notif.timestamp);
        const timeStr = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        const dateStr = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
        
        return `
            <div class="notification-item">
                <div class="notification-content">
                    <p>${notif.message}</p>
                    <span class="notification-time">${dateStr} в ${timeStr}</span>
                </div>
            </div>
        `;
    }).join('');
}

document.getElementById('clearNotifications').addEventListener('click', () => {
    appData.notifications = [];
    updateNotificationBadge();
    updateNotificationList();
    saveData();
});

// =============================================
// МОДАЛЬНОЕ ОКНО
// =============================================

document.getElementById('closeModal').addEventListener('click', closeExerciseModal);
document.getElementById('exerciseModal').addEventListener('click', (e) => {
    if (e.target.id === 'exerciseModal') {
        closeExerciseModal();
    }
});

// =============================================
// ОБРАБОТЧИКИ КНОПОК ТРЕНИРОВОК
// =============================================

document.getElementById('startWorkoutBtn').addEventListener('click', () => {
    // Переходим на страницу тренировок
    document.querySelector('[data-page="workout"]').click();
    
    // Раскрываем сегодняшнюю тренировку
    const today = new Date().getDay();
    const dayMap = { 1: 1, 3: 2, 5: 3, 6: 4, 0: 4 };
    const workoutDay = dayMap[today];
    
    if (workoutDay) {
        setTimeout(() => {
            const workoutDays = document.querySelectorAll('.workout-day');
            workoutDays[workoutDay - 1].classList.add('expanded');
            workoutDays[workoutDay - 1].scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
    }
});

document.getElementById('completeWorkoutBtn').addEventListener('click', () => {
    const today = new Date().getDay();
    const dayMap = { 1: 1, 3: 2, 5: 3, 6: 4, 0: 4 };
    const workoutDay = dayMap[today];
    
    if (workoutDay) {
        completeWorkout(workoutDay);
    }
});

// =============================================
// ПЕРИОД ГРАФИКА
// =============================================

document.getElementById('chartPeriod').addEventListener('change', () => {
    updateWeightChart();
});

// =============================================
// ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ
// =============================================

function init() {
    loadData();
    initNavigation();
    updateDashboard();
    updateStreak();
    updateNotificationBadge();
    
    // Приветственное сообщение при первом запуске
    if (appData.workoutHistory.length === 0) {
        showNotification('Добро пожаловать в Smart Fitness Coach! Начните свой путь к цели прямо сейчас! 💪', 'success');
    }
}

// Запуск при загрузке страницы
document.addEventListener('DOMContentLoaded', init);