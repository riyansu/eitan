// ==========================================
// 1. 基本データ管理 & シャッフル
// ==========================================
let currentCards = [];
let currentCardIndex = 0;

function getLocalStorageData() {
    const data = localStorage.getItem('wordDataset');
    return data ? JSON.parse(data) : [];
}

function shuffleArray(array) {
    const clone = [...array];
    for (let i = clone.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [clone[i], clone[j]] = [clone[j], clone[i]];
    }
    return clone;
}

window.onload = function() {
    window.scrollTo(0, 0);
    displaySavedData();
    updateRangeSelectors();
};
if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; }

// ==========================================
// 2. モード（タブ）切り替え
// ==========================================
function switchMode(mode) {
    document.getElementById('manage-section').style.display = 'none';
    document.getElementById('flashcard-section').style.display = 'none';
    document.getElementById('test-section').style.display = 'none';
    document.getElementById('tab-manage').classList.remove('active');
    document.getElementById('tab-card').classList.remove('active');
    document.getElementById('tab-test').classList.remove('active');
    window.scrollTo(0, 0);

    if (mode === 'manage') {
        document.getElementById('manage-section').style.display = 'block';
        document.getElementById('tab-manage').classList.add('active');
        displaySavedData();
    } else if (mode === 'card') {
        document.getElementById('flashcard-section').style.display = 'block';
        document.getElementById('tab-card').classList.add('active');
        initCards();
    } else if (mode === 'test') {
        document.getElementById('test-section').style.display = 'block';
        document.getElementById('tab-test').classList.add('active');
        initTest();
    }
}

// ==========================================
// 3. データ管理（保存・表示・削除・範囲自動生成）
// ==========================================
function convertAndSave() {
    const input = document.getElementById('inputText').value.trim();
    if (!input) return alert('テキストを入力してください。');

    let lines = input.split('\n').map(line => line.trim()).filter(line => line && !line.includes("品詞：意味") && !line.includes("フレーズ"));
    const newItems = [];
    let currentBlock = null;

    lines.forEach(line => {
        if (/^\d+$/.test(line)) {
            if (currentBlock) newItems.push(currentBlock);
            currentBlock = { id: parseInt(line, 10), rawLines: [] };
        } else if (currentBlock) {
            currentBlock.rawLines.push(line);
        }
    });
    if (currentBlock) newItems.push(currentBlock);
    if (newItems.length === 0) return alert('有効な単語データが見つかりませんでした。');

    // コピペされた最小IDと最大IDから自動でグループ（区切り）を作成
    const ids = newItems.map(b => b.id);
    const groupName = `${Math.min(...ids)}-${Math.max(...ids)}`;

    let currentDataset = getLocalStorageData();
    newItems.forEach(block => {
        const raw = block.rawLines;
        if (raw.length < 3) return;
        
        const word = raw[0]; // 修正：1行目を純粋な単語文字列として取得
        const sentence = raw[raw.length - 1];
        const typeMeanLines = raw.slice(1, raw.length - 2);
        
        let types = [], means = [];
        typeMeanLines.forEach(tmLine => {
            const colonIdx = tmLine.indexOf('：');
            if (colonIdx !== -1) {
                types.push(tmLine.substring(0, colonIdx).trim());
                means.push(tmLine.substring(colonIdx + 1).trim());
            } else { means.push(tmLine.trim()); }
        });

        let blankWord = word;
        const cleanSentence = sentence.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?']/g, " ").replace(/\s{2,}/g, " ");
        const wordsInSentence = cleanSentence.split(' ');
        const foundWord = wordsInSentence.find(w => w.toLowerCase().startsWith(word.toLowerCase().substring(0, Math.min(4, word.length))));
        if (foundWord) blankWord = foundWord;

        const newItem = { id: block.id, word: word, type: types.join('/'), mean: means.join('、'), sentence: sentence, blankWord: blankWord, group: groupName };
        const idx = currentDataset.findIndex(item => item.id === newItem.id);
        if (idx !== -1) currentDataset[idx] = newItem; else currentDataset.push(newItem);
    });

    currentDataset.sort((a, b) => a.id - b.id);
    localStorage.setItem('wordDataset', JSON.stringify(currentDataset));
    displaySavedData();
    updateRangeSelectors(); // プルダウンを自動更新
    document.getElementById('inputText').value = "";
    alert(`データを「区切り: ${groupName}」として保存しました！`);
}

function updateRangeSelectors() {
    const dataset = getLocalStorageData();
    const globalSelect = document.getElementById('global-range-select');
    if (!globalSelect) return;

    const lastValue = globalSelect.value;
    const groups = [];
    dataset.forEach(item => { if (item.group && !groups.includes(item.group)) groups.push(item.group); });
    groups.sort((a, b) => parseInt(a) - parseInt(b));

    let optionsHtml = '<option value="all">すべての単語（全件データ）</option>';
    groups.forEach(g => { optionsHtml += `<option value="${g}">${g}</option>`; });
    globalSelect.innerHTML = optionsHtml;
    globalSelect.value = groups.includes(lastValue) ? lastValue : "all";
}

function onGlobalRangeChange() { /* データ管理画面内での切り替え時は何もしない（タブ移動時に読み込む） */ }

function displaySavedData() {
    const dataset = getLocalStorageData();
    document.getElementById('wordCount').innerText = dataset.length;
    const tbody = document.getElementById('datasetTableBody');
    tbody.innerHTML = "";
    dataset.forEach(item => {
        tbody.innerHTML += `<tr><td>${item.id}</td><td><b>${item.word}</b></td><td>${item.type}</td><td>${item.mean}</td><td>${item.sentence}</td><td><code>${item.blankWord}</code></td></tr>`;
    });

    const outputText = document.getElementById('outputText');
    if (dataset.length === 0) { outputText.value = ""; return; }
    let resultStr = "const wordDataset = [\n";
    dataset.forEach((item, index) => {
        resultStr += `    { id: ${item.id}, word: "${item.word}", type: "${item.type}", mean: "${item.mean}", sentence: "${item.sentence}", blankWord: "${item.blankWord}" }${index === dataset.length - 1 ? "" : ","}\n`;
    });
    outputText.value = resultStr + "];";
}

function clearAllData() {
    if (confirm('すべてのデータを削除しますか？')) { localStorage.removeItem('wordDataset'); displaySavedData(); updateRangeSelectors(); }
}
function copyResult() {
    const outputText = document.getElementById('outputText');
    if (!outputText.value) return alert('データがありません。');
    outputText.select(); document.execCommand('copy'); alert('コピーしました！');
}

// ==========================================
// 4. 単語カード機能
// ==========================================
function initCards() {
    let dataset = getLocalStorageData();
    const selectEl = document.getElementById('global-range-select');
    if (selectEl && selectEl.value !== 'all') { dataset = dataset.filter(item => item.group === selectEl.value); }

    if (dataset.length === 0) {
        document.getElementById('card-available-area').style.display = 'none';
        document.getElementById('card-error-area').style.display = 'block';
        return;
    }
    document.getElementById('card-available-area').style.display = 'block';
    document.getElementById('card-error-area').style.display = 'none';
    document.getElementById('total-card-count').innerText = dataset.length;
    currentCards = [...dataset];
    currentCardIndex = 0;
    updateCardDisplay();
}

function updateCardDisplay() {
    const card = currentCards[currentCardIndex];
    document.getElementById('card-inner').classList.remove('flipped');
    document.getElementById('card-front').innerHTML = `<div>${card.word}</div><div style="font-size:1rem; color:#6c757d; margin-top:10px;">[${card.type}]</div>`;
    document.getElementById('card-back').innerHTML = `<div>${card.mean}</div><div style="font-size:0.95rem; color:#6c757d; margin-top:15px; font-style:italic;">${card.sentence}</div>`;
    document.getElementById('card-indicator').innerText = `${currentCardIndex + 1} / ${currentCards.length}`;
}

function flipCard() { document.getElementById('card-inner').classList.toggle('flipped'); }
function nextCard() { if (currentCards.length) { currentCardIndex = (currentCardIndex + 1) % currentCards.length; updateCardDisplay(); } }
function prevCard() { if (currentCards.length) { currentCardIndex = (currentCardIndex - 1 + currentCards.length) % currentCards.length; updateCardDisplay(); } }
function shuffleCards() { if (currentCards.length) { currentCards = shuffleArray(currentCards); currentCardIndex = 0; updateCardDisplay(); alert('シャッフルしました！'); } }

// ==========================================
// 5. テスト生成機能
// ==========================================
function initTest() {
    let dataset = getLocalStorageData();
    const selectEl = document.getElementById('global-range-select');
    if (selectEl && selectEl.value !== 'all') { 
        dataset = dataset.filter(item => item.group === selectEl.value); 
    }

    if (dataset.length < 20) {
        document.getElementById('test-available-area').style.display = 'none';
        document.getElementById('test-error-area').style.display = 'block';
        return;
    }
    document.getElementById('test-available-area').style.display = 'block';
    document.getElementById('test-error-area').style.display = 'none';
    document.getElementById('section1').innerHTML = '';
    document.getElementById('section2').innerHTML = '';
    document.getElementById('section3').innerHTML = '';
    document.getElementById('section4').innerHTML = '';
    document.getElementById('result').style.display = 'none';

    const testWords = shuffleArray(dataset).slice(0, 20);
    generateSec1(testWords.slice(0, 5), getLocalStorageData());
    generateSec2(testWords.slice(5, 10), getLocalStorageData());
    generateSec3(testWords.slice(10, 15));
    generateSec4(testWords.slice(15, 20));
}

function resetTestWithConfirm() {
    if (confirm('新しい問題を作成しますか？')) {
        initTest();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

function generateSec1(words, dataset) {
    words.forEach((item, i) => {
        const qIdx = i + 1;
        const dums = shuffleArray(dataset.filter(d => d.id !== item.id)).slice(0, 3).map(d => d.word);
        const choices = shuffleArray([item.word, ...dums]);
        let html = `<div class="question-item" id="q-box-${qIdx}"><div class="question-text">問${qIdx}. 【意味】 ${item.mean}</div><div class="options-grid">`;
        choices.forEach(c => { html += `<label class="option-label"><input type="radio" name="q${qIdx}" value="${c}" data-correct="${c === item.word}">${c}</label>`; });
        document.getElementById('section1').innerHTML += html + `</div></div>`;
    });
}

function generateSec2(words, dataset) {
    words.forEach((item, i) => {
        const qIdx = i + 6;
        const blankStr = item.sentence.replace(new RegExp(`\\b${item.blankWord}\\b`, 'i'), "_______");
        const dums = shuffleArray(dataset.filter(d => d.id !== item.id)).slice(0, 3).map(d => d.word);
        const choices = shuffleArray([item.word, ...dums]);
        let html = `<div class="question-item" id="q-box-${qIdx}"><div class="question-text">問${qIdx}. ${blankStr}</div><div class="options-grid">`;
        choices.forEach(c => { html += `<label class="option-label"><input type="radio" name="q${qIdx}" value="${c}" data-correct="${c === item.word}">${c}</label>`; });
        document.getElementById('section2').innerHTML += html + `</div></div>`;
    });
}

function generateSec3(words) {
    words.forEach((item, i) => {
        const qIdx = i + 11;
        const blankStr = item.sentence.replace(new RegExp(`\\b${item.blankWord}\\b`, 'i'), "_______");
        document.getElementById('section3').innerHTML += `<div class="question-item" id="q-box-${qIdx}"><div class="question-text">問${qIdx}. ${item.mean}</div><div style="font-style:italic;color:#555;margin-bottom:8px;">${blankStr}</div><div class="text-input-wrapper"><span>頭文字: <b style="color:#007bff;">${item.blankWord.charAt(0).toLowerCase()}</b></span><input type="text" name="q${qIdx}" data-answer="${item.blankWord.toLowerCase()}" placeholder="入力..."></div></div>`;
    });
}

function generateSec4(words) {
    const shufEng = shuffleArray(words);
    const lbls = ['A', 'B', 'C', 'D', 'E'];
    const map = shufEng.map((item, idx) => ({ label: lbls[idx], word: item.word, id: item.id }));
    
    let optHtml = `<div style="background:#f8f9fa;padding:12px;border-radius:6px;margin-bottom:15px;border:1px solid #eee;display:flex;gap:15px;flex-wrap:wrap;">`;
    map.forEach(m => { optHtml += `<span><b>[${m.label}]</b> ${m.word}</span>`; });
    document.getElementById('section4').innerHTML += optHtml + `</div>`;

    words.forEach((item, i) => {
        const qIdx = i + 16;
        const corrLbl = map.find(m => m.id === item.id).label;
        document.getElementById('section4').innerHTML += `<div class="question-item" id="q-box-${qIdx}"><div class="question-text">問${qIdx}. ${item.mean}</div><div class="select-wrapper"><select name="q${qIdx}" data-correct-label="${corrLbl}"><option value="">-- 選択 --</option><option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option><option value="E">E</option></select></div></div>`;
    });
}

// ==========================================
// 6. 採点処理
// ==========================================
function gradeTest() {
    let score = 0;
    document.querySelectorAll('.feedback-badge, .explanation').forEach(el => el.remove());

    for (let i = 1; i <= 10; i++) {
        const radios = document.getElementsByName(`q${i}`);
        let sel = null, corr = null;
        radios.forEach(r => { if (r.checked) sel = r; if (r.getAttribute('data-correct') === 'true') corr = r; });
        const box = document.getElementById(`q-box-${i}`);
        if (!box) continue;
        if (sel && sel.getAttribute('data-correct') === 'true') {
            score += 5; sel.parentElement.insertAdjacentHTML('beforeend', '<span class="feedback-badge" style="color:#28a745;font-weight:bold;margin-left:10px;">〇 正解</span>');
        } else {
            if (sel) sel.parentElement.insertAdjacentHTML('beforeend', '<span class="feedback-badge" style="color:#dc3545;font-weight:bold;margin-left:10px;">× 不正解</span>');
            box.insertAdjacentHTML('beforeend', `<div class="explanation" style="font-size:0.85rem;color:#28a745;margin-top:5px;">【正解】 ${corr ? corr.value : ''}</div>`);
        }
    }
    for (let i = 11; i <= 15; i++) {
        const field = document.querySelector(`input[name="q${i}"]`); if (!field) continue;
        const ans = field.value.trim().toLowerCase();
        const corr = field.getAttribute('data-answer');
        if (ans === corr) {
            score += 5; field.insertAdjacentHTML('afterend', '<span class="feedback-badge" style="color:#28a745;font-weight:bold;margin-left:10px;">〇 正解</span>');
        } else {
            field.insertAdjacentHTML('afterend', '<span class="feedback-badge" style="color:#dc3545;font-weight:bold;margin-left:10px;">× 不正解</span>');
            document.getElementById(`q-box-${i}`).insertAdjacentHTML('beforeend', `<div class="explanation" style="font-size:0.85rem;color:#dc3545;margin-top:5px;">【正解】 ${corr}</div>`);
        }
    }
    for (let i = 16; i <= 20; i++) {
        const select = document.querySelector(`select[name="q${i}"]`); if (!select) continue;
        const corr = select.getAttribute('data-correct-label');
        if (select.value === corr) {
            score += 5; select.insertAdjacentHTML('afterend', '<span class="feedback-badge" style="color:#28a745;font-weight:bold;margin-left:10px;">〇 正解</span>');
        } else {
            select.insertAdjacentHTML('afterend', '<span class="feedback-badge" style="color:#dc3545;font-weight:bold;margin-left:10px;">× 不正解</span>');
            document.getElementById(`q-box-${i}`).insertAdjacentHTML('beforeend', `<div class="explanation" style="font-size:0.85rem;color:#dc3545;margin-top:5px;">【正解】 ${corr}</div>`);
        }
    }

    const res = document.getElementById('result'); res.style.display = 'block';
    let comment = score === 100 ? '🎉 満点です！' : score >= 80 ? '👍 優秀です！' : score >= 60 ? '📖 合格点！' : '💪 次回頑張りましょう！';
    res.innerHTML = `<div style="font-size:1.4rem;font-weight:700;color:#0056b3;text-align:center;">結果: ${score} / 100点</div><p style="text-align:center;font-weight:bold;margin:0;">${comment}</p>`;
    res.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}