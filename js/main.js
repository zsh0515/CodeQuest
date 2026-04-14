/**
 * 主入口 - CodeQuest
 */

let engine;
let editor;

async function init() {
    const canvas = document.getElementById('game-canvas');
    engine = new GameEngine(canvas);
    editor = document.getElementById('code-editor');

    // 异步加载关卡
    const count = await engine.levelManager.loadAll();
    if (count === 0) {
        addLog('❌ 未找到关卡数据', 'error');
        return;
    }

    // Tab 键支持
    editor.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = editor.selectionStart;
            const end = editor.selectionEnd;
            editor.value = editor.value.substring(0, start) + '    ' + editor.value.substring(end);
            editor.selectionStart = editor.selectionEnd = start + 4;
        }
        // Ctrl+Enter 运行
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            runCode();
        }
    });

    // 构建关卡选择器
    buildLevelSelector();

    // 加载第一关
    loadLevel(0);

    // 启动渲染循环
    engine.start();

    // 更新信息
    setInterval(updateInfo, 100);
}

function buildLevelSelector() {
    const container = document.getElementById('level-selector');
    for (let i = 0; i < engine.levelManager.getTotal(); i++) {
        const btn = document.createElement('button');
        btn.className = 'level-btn';
        btn.textContent = i + 1;
        btn.onclick = () => loadLevel(i);
        container.appendChild(btn);
    }
}

function loadLevel(index) {
    const level = engine.loadLevel(index);
    if (!level) return;

    editor.value = level.starterCode;
    document.getElementById('level-title').textContent = `第 ${level.id} 关：${level.name}`;
    document.getElementById('level-desc').textContent = level.description;
    document.getElementById('info-level').textContent = level.id;

    clearConsole();
    addLog(`📍 第 ${level.id} 关：${level.name}`, '');

    // 更新选择器样式
    document.querySelectorAll('.level-btn').forEach((btn, i) => {
        btn.classList.remove('active', 'completed');
        if (i === index) btn.classList.add('active');
        if (engine.levelManager.isCompleted(i)) btn.classList.add('completed');
    });
}

function runCode() {
    const code = editor.value;
    if (!code.trim()) return;

    clearConsole();
    addLog('▶ 开始执行...', '');
    engine.onSuccess = () => {
        addLog('🎉 通关成功！', 'success');
        updateLevelButtons();
    };

    const result = engine.runCode(code);

    if (result.logs) {
        result.logs.forEach(l => addLog(l, ''));
    }
    if (result.error) {
        addLog(result.error, 'error');
    }

    engine.onSuccess = null;
}

function resetLevel() {
    engine.reset();
    const level = engine.levelManager.currentLevel;
    editor.value = level.starterCode;
    clearConsole();
    addLog('🔄 关卡已重置', '');
}

function showHint() {
    const level = engine.levelManager.currentLevel;
    const box = document.getElementById('hint-box');
    box.textContent = `💡 ${level.hint}`;
    box.classList.add('show');
    setTimeout(() => box.classList.remove('show'), 4000);
}

function clearConsole() {
    document.getElementById('console-output').innerHTML = '';
}

function addLog(msg, cls) {
    const con = document.getElementById('console-output');
    const div = document.createElement('div');
    div.className = 'console-log' + (cls ? ' ' + cls : '');
    div.textContent = msg;
    con.appendChild(div);
    con.scrollTop = con.scrollHeight;
}

function updateInfo() {
    if (!engine.player) return;
    const p = engine.player;
    const dirMap = { right: '→', left: '←', up: '↑', down: '↓' };
    document.getElementById('info-pos').textContent = `(${p.x}, ${p.y})`;
    document.getElementById('info-items').textContent = p.inventory.length ? p.inventory.join(', ') : '无';
    document.getElementById('info-dir').textContent = dirMap[p.dir] || p.dir;
}

function updateLevelButtons() {
    document.querySelectorAll('.level-btn').forEach((btn, i) => {
        if (engine.levelManager.isCompleted(i)) btn.classList.add('completed');
    });
}

// 启动
window.addEventListener('DOMContentLoaded', init);
