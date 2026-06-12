// 配列シャッフル用関数
function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// グローバルデータ保持用
let selectedWords = [];
let q1Data = [], q2Data = [], q3Data = [], q4Data = [];
let cardWords = []; // 単語カード用の配列（全25語保持）
let currentCardIndex = 0;

// 初期化：問題をシャッフルして各セクションへ分配
function initTest() {
    initCard();

    const shuffledMaster = shuffle(wordDataset);
    selectedWords = shuffledMaster.slice(0, 20);

    q1Data = selectedWords.slice(0, 5);
    q2Data = selectedWords.slice(5, 10);
    q3Data = selectedWords.slice(10, 15);
    q4Data = selectedWords.slice(15, 20);

    renderSection1();
    renderSection2();
    renderSection3();
    renderSection4();
}

// 大問1：語彙選択問題
function renderSection1() {
    const container = document.getElementById('section1');
    q1Data.forEach((item, index) => {
        let distractors = wordDataset.filter(w => w.word !== item.word);
        distractors = shuffle(distractors).slice(0, 3);
        let options = shuffle([item, ...distractors]);

        let html = `<div class="question-block" id="q-div-1-${index}">
            <div class="question-text">Q${index + 1}. 【${item.type}】 ${item.mean}</div>
            <div class="options-group">`;
        options.forEach(opt => {
            html += `<label class="option-label">
                <input type="radio" name="q1-${index}" value="${opt.word}"> ${opt.word}
            </label>`;
        });
        html += `</div><div class="feedback" id="fb-1-${index}"></div></div>`;
        container.innerHTML += html;
    });
}

// 大問2：文脈空欄補充問題
function renderSection2() {
    const container = document.getElementById('section2');
    q2Data.forEach((item, index) => {
        let distractors = wordDataset.filter(w => w.word !== item.word);
        distractors = shuffle(distractors).slice(0, 3);
        let options = shuffle([item, ...distractors]);

        let regex = new RegExp(item.blankWord, 'gi');
        let blockSentence = item.sentence.replace(regex, " _______ ");

        let html = `<div class="question-block" id="q-div-2-${index}">
            <div class="question-text">Q${index + 6}. ${blockSentence}</div>
            <div class="options-group">`;
        options.forEach(opt => {
            html += `<label class="option-label">
                <input type="radio" name="q2-${index}" value="${opt.word}"> ${opt.word}
            </label>`;
        });
        html += `</div><div class="feedback" id="fb-2-${index}"></div></div>`;
        container.innerHTML += html;
    });
}

// 大問3：記述式
function renderSection3() {
    const container = document.getElementById('section3');
    q3Data.forEach((item, index) => {
        let regex = new RegExp(item.blankWord, 'gi');
        let blockSentence = item.sentence.replace(regex, `_______`);
        let firstLetter = item.blankWord.charAt(0);

        let html = `<div class="question-block" id="q-div-3-${index}">
            <div class="question-text">Q${index + 11}. ${item.mean}</div>
            <div style="margin-bottom:10px;">${blockSentence}</div>
            <div>頭文字ヒント: <strong>${firstLetter}</strong> から始まる単語</div>
            <div style="margin-top:10px;">
                <input type="text" name="q3-${index}" placeholder="英単語を入力" data-correct="${item.blankWord}">
            </div>
            <div class="feedback" id="fb-3-${index}"></div>
        </div>`;
        container.innerHTML += html;
    });
}

// 大問4：マッチング問題
function renderSection4() {
    const container = document.getElementById('section4');
    
    let leftSide = shuffle(q4Data);
    let rightSide = shuffle(q4Data);
    const labels = ['A', 'B', 'C', 'D', 'E'];

    let choicesHtml = `<div class="matching-choices">`;
    rightSide.forEach((item, idx) => {
        choicesHtml += `<span>( ${labels[idx]} ) ${item.word}</span>`;
    });
    choicesHtml += `</div>`;
    container.innerHTML += choicesHtml;

    let tableHtml = `<table class="matching-table">
        <tr><th>問題</th><th>日本語の意味</th><th>対応する英語の記号を選択</th></tr>`;
    
    leftSide.forEach((item, index) => {
        let correctLabel = labels[rightSide.findIndex(r => r.word === item.word)];

        tableHtml += `<tr id="q-div-4-${index}">
            <td>Q${index + 16}</td>
            <td>【${item.type}】${item.mean}</td>
            <td>
                <select name="q4-${index}" data-correct="${correctLabel}">
                    <option value="">--選択してください--</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                    <option value="E">E</option>
                </select>
                <div class="feedback" id="fb-4-${index}"></div>
                <div class="explanation" id="exp-4-${index}" style="display:none;">正解: (${correctLabel}) ${item.word}</div>
            </td>
        </tr>`;
    });
    tableHtml += `</table>`;
    container.innerHTML += tableHtml;
}

// 採点システム
function gradeTest() {
    let score = 0;

    // 大問1 採点
    q1Data.forEach((item, index) => {
        const radios = document.getElementsByName(`q1-${index}`);
        let selected = "";
        radios.forEach(r => { if(r.checked) selected = r.value; });
        
        const fb = document.getElementById(`fb-1-${index}`);
        if(selected === item.word) {
            score += 5;
            fb.innerHTML = "◯ 正解！";
            fb.className = "feedback correct";
        } else {
            fb.innerHTML = `× 不正解 (正解: ${item.word} - 【${item.type}】${item.mean})`;
            fb.className = "feedback incorrect";
        }
    });

    // 大問2 採点
    q2Data.forEach((item, index) => {
        const radios = document.getElementsByName(`q2-${index}`);
        let selected = "";
        radios.forEach(r => { if(r.checked) selected = r.value; });

        const fb = document.getElementById(`fb-2-${index}`);
        if(selected === item.word) {
            score += 5;
            fb.innerHTML = "◯ 正解！";
            fb.className = "feedback correct";
        } else {
            fb.innerHTML = `× 不正解 (正解: ${item.word} - 【${item.type}】${item.mean})`;
            fb.className = "feedback incorrect";
        }
    });

    // 大問3 採点
    q3Data.forEach((item, index) => {
        const input = document.querySelector(`input[name="q3-${index}"]`);
        let userAns = input.value.trim().toLowerCase();
        let correctAns = input.getAttribute('data-correct').toLowerCase();

        const fb = document.getElementById(`fb-3-${index}`);
        if(userAns === correctAns) {
            score += 5;
            fb.innerHTML = "◯ 正解！";
            fb.className = "feedback correct";
        } else {
            fb.innerHTML = `× 不正解 (正解: ${input.getAttribute('data-correct')} - 【${item.type}】${item.mean})`;
            fb.className = "feedback incorrect";
        }
    });

    // 大問4 採点
    q4Data.forEach((item, index) => {
        const select = document.querySelector(`select[name="q4-${index}"]`);
        let userAns = select.value;
        let correctAns = select.getAttribute('data-correct');

        const fb = document.getElementById(`fb-4-${index}`);
        const exp = document.getElementById(`exp-4-${index}`);
        exp.style.display = "block";

        if(userAns === correctAns) {
            score += 5;
            fb.innerHTML = "◯ 正解！";
            fb.className = "feedback correct";
        } else {
            fb.innerHTML = `× 不正解`;
            fb.className = "feedback incorrect";
        }
    });

    // 総合結果の表示
    const resultDiv = document.getElementById('result');
    resultDiv.style.display = "block";
    
    let evalMessage = "";
    if (score === 100) evalMessage = "素晴らしい！満点です！🎉";
    else if (score >= 80) evalMessage = "合格ペースです！その調子！👍";
    else if (score >= 60) evalMessage = "まずまずです。間違えた単語を復習しましょう！📚";
    else evalMessage = "もう一度データセットを見直して再挑戦してみましょう！💪";

    resultDiv.innerHTML = `
        <div class="score-display">あなたの得点: ${score} / 100 点</div>
        <p style="text-align:center; font-weight:bold; font-size:1.2rem;">${evalMessage}</p>
    `;
    
    // スムーズスクロールで結果画面へ移動
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

// 単語カード機能の初期化
function initCard() {
    // 25語すべてをカード用配列にコピー（最初はID順）
    cardWords = [...wordDataset];
    currentCardIndex = 0;
    renderCard();
}

// カードの表示更新
function renderCard() {
    const cardInner = document.getElementById('card-inner');
    // 次のカードへ行くときは一度表面（英語）に戻す
    cardInner.classList.remove('flipped');

    const item = cardWords[currentCardIndex];
    
    // 表面（英語）の書き換え
    document.getElementById('card-front').innerHTML = `
        <div>${item.word}</div>
        <div style="font-size: 1rem; color: #a0aec0; font-weight: normal; margin-top: 5px;">【${item.type}】</div>
    `;
    
    // 裏面（日本語・例文）の書き換え
    document.getElementById('card-back').innerHTML = `
        <div class="card-mean">${item.mean}</div>
        <div class="card-sentence">${item.sentence}</div>
    `;
    
    // インジケーター（枚数表示）の更新
    document.getElementById('card-indicator').innerText = `${currentCardIndex + 1} / ${cardWords.length}`;
}

// カードをクリックしたときに裏返す
function flipCard() {
    const cardInner = document.getElementById('card-inner');
    cardInner.classList.toggle('flipped');
}

// 次のカードへ
function nextCard() {
    if (currentCardIndex < cardWords.length - 1) {
        currentCardIndex++;
        renderCard();
    } else {
        alert("これが最後の単語です！最初に戻ります。");
        currentCardIndex = 0;
        renderCard();
    }
}

// 前のカードへ
function prevCard() {
    if (currentCardIndex > 0) {
        currentCardIndex--;
        renderCard();
    }
}

// カードだけをシャッフルする
function shuffleCards() {
    cardWords = shuffle(wordDataset);
    currentCardIndex = 0;
    renderCard();
}

// モード切り替え（単語カード ⇔ テスト）
function switchMode(mode) {
    const cardSection = document.getElementById('flashcard-section');
    const testSection = document.getElementById('test-section');
    const tabCard = document.getElementById('tab-card');
    const tabTest = document.getElementById('tab-test');

    if (mode === 'card') {
        cardSection.style.display = 'block';
        testSection.style.display = 'none';
        tabCard.classList.add('active');
        tabTest.classList.remove('active');
    } else if (mode === 'test') {
        cardSection.style.display = 'none';
        testSection.style.display = 'block';
        tabCard.classList.remove('active');
        tabTest.classList.add('active');
        
        // テスト画面に切り替えたタイミングで、問題を新しくランダム生成し直す
        document.getElementById('section1').innerHTML = '';
        document.getElementById('section2').innerHTML = '';
        document.getElementById('section3').innerHTML = '';
        document.getElementById('section4').innerHTML = '';
        document.getElementById('result').style.display = 'none';
        initTest();
    }
    // 切り替え時に最上部へスクロール
    window.scrollTo(0, 0);
}


// ページ読み込み時に実行
window.onload = function() {
    // ページを強制的に最上部へスクロール
    window.scrollTo(0, 0);
    // テストの初期化処理を実行
    initTest();
};

if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}
