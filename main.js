// 参考にしたサイト -> https://zenn.dev/ojk/books/intro-to-javascript/viewer/js-todolist
'use strict';

const storage = localStorage;

const todayBtn = document.getElementById('today-button');

const addButtonElm = document.getElementById('add-button');
const deleteButtonElm = document.getElementById('delete-button');
const doneButtonElm = document.getElementById('done-button');

const filterTodoElm = document.getElementById('filter-todo');
const filterDoneElm = document.getElementById('filter-done');
const skipConfirmElm = document.getElementById('skip-delete-confirm');
let isSortedByDeadLine = false;
const sortDeadLineElm = document.getElementById('sort-deadline');

const todoListELm = document.getElementById('todo-list');

// todoをストレージに保存するためのオブジェクト
let list = [];

// 現在のフィルター状態
let currentFilter = 'todo';

// カレンダー用変数
let displayDate = new Date();

document.addEventListener('DOMContentLoaded', () => {
    // ストレージデータの読み込み
    const json = storage.todoList;
    // ストレージデータがない場合は何もしない
    if (json == undefined) {
        return
    }

    // JSONをオブジェクトの配列に変換して配列listに代入
    list = JSON.parse(json);

    const deadlineElm = document.getElementById('deadline');
    const todayStr = new Date().toISOString().split('T')[0]; // yyyy-mm-dd形式で取得
    // ↑ぶっちゃけ何が起こってるのかあやふやなのでいったんおまじないってことで…あとで調べる…
    deadlineElm.setAttribute('min', todayStr); // min属性により今日より前を選択不可に

    // 月移動ボタン
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');

    // 前の月へ
    prevMonthBtn.addEventListener('click', () => {
        // 現在の表示月から-1
        displayDate.setMonth(displayDate.getMonth() - 1);
        updateCalendar();
    });

    // 次の月へ
    nextMonthBtn.addEventListener('click', () => {
        // 現在の表示月に+1
        displayDate.setMonth(displayDate.getMonth() + 1);
        updateCalendar();
    });

    // 削除確認設定の読み込み
    const skipSetting = storage.getItem('skipDeleteConfirm');
    if (skipSetting === 'true') {
        skipConfirmElm.checked = true;
    }

    refreshTable();
    updateCalendar();
});

// カレンダーのヘッダー(年月)を更新する関数
const updateCalendar = () => {
    const year = displayDate.getFullYear();
    const month = String(displayDate.getMonth()+1).padStart(2, '0');

    // カレンダーのタイトルを書き換え
    const headerElm = document.querySelector('#calendar-header h3');
    headerElm.textContent = `${year}/${month}`;

    createCalendarGrid();
};

const createCalendarGrid = () => {
    const calendarBody = document.getElementById('calendar-body');
    calendarBody.innerHTML = '';

    // 見出しで曜日を表示
    const weekDays = ['日', '月', '火', '水', '木', '金', '土'];
    weekDays.forEach(day => {
        const dayElm = document.createElement('div');
        dayElm.className = 'calendar-weekday';
        dayElm.textContent = day;
        calendarBody.appendChild(dayElm);
    });

    // 今月の1日と末日を取得
    const year = displayDate.getFullYear();
    const month = displayDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const firstDayOfWeek = firstDay.getDay(); // 0(日)～6(土

    // もし1日が日曜日なら7マス、それ以外なら曜日の数だけ前月分を表示
    const prevDaysNeeded = (firstDayOfWeek === 0) ? 7 : firstDayOfWeek;
    const prevLastDayDate = new Date(year, month, 0).getDate();

    // 前月分の日付を埋める
    for (let i = prevDaysNeeded - 1; i >= 0; i--) {
        const date = prevLastDayDate -i;
        const d = new Date(year, month-1, date);
        createDayElement(d, 'calendar-day other-month');
    }

    // 今月分の日付を埋める
    const lastDay = new Date(year, month+1, 0); // 3つ目の引数を0にすることで、前月の最終日に
    const lastDayDate = lastDay.getDate(); // 28～31のどれか
    for (let date = 1; date <= lastDayDate; date++) {
        const d = new Date(year, month, date);
        createDayElement(d, 'calendar-day');
    }

    // 次月分の日付を埋める
    // 曜日見出し以外の「.calendar-day」の数を数える
    const currentCells = calendarBody.querySelectorAll('.calendar-day').length;
    const totalNeeded = 42;
    for (let date = 1; date <= (totalNeeded - currentCells); date++) {
        const d = new Date(year, month+1, date);
        createDayElement(d, 'calendar-day other-month')
    }
};

// 日付要素を作る関数
const createDayElement = (targetDate, className) => {
    const calendarBody = document.getElementById('calendar-body');
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth();
    const date = targetDate.getDate();

    const dateElm = document.createElement('div');
    dateElm.className = className;

    // 日付の数字を入れる(後ほどタスクが入るのでspanで包む)
    const dateNum = document.createElement('span');
    dateNum.className = 'date-number';
    dateNum.textContent = date;
    dateElm.appendChild(dateNum);

    // --- ここからタスク表示 ---

    // この日の日付をyyyy-mm-dd形式の文字列にする
    const dateStr = `${year}-${String(month+1).padStart(2, '0')}-${String(date).padStart(2, '0')}`;

    // 日付クリックイベント
    dateElm.addEventListener('click', () => {
        const deadlineElm = document.getElementById('deadline');
        deadlineElm.value = dateStr; // 締切入力欄に日付を入れる
        // ユーザーに分かりやすくするため、タイトルの入力欄にフォーカスを当てる
        document.getElementById('title').focus();
    });

    // この日が締め切りのタスクをlistから探す
    const todosForThisDay = list.filter(item => item.deadline === dateStr)

    // タスクがあれば表示する
    todosForThisDay.forEach(todo => {
        const todoDiv = document.createElement('div');
        todoDiv.className = 'calendar-todo-dot';
        todoDiv.textContent = todo.title;

        // 完了済みならクラスを付ける
        if (todo.done) {
            todoDiv.classList.add('is-done');
        }

        // カレンダー上のタスクをクリックして完了/未完了を切り替え
        todoDiv.addEventListener('click', (e) => {
            e.stopPropagation(); // 日付側の「日付セット」イベントが動かないように止める
            // ↑これがないと、カレンダー上でtodoをクリックしたときにタスク入力欄の日付も入力されてしまう

            todo.done = !todo.done;
            storage.todoList = JSON.stringify(list);

            refreshTable();
            createCalendarGrid();
        });

        dateElm.appendChild(todoDiv);
    });

    // --- ここまでタスク表示 ---

    // 今日の日付なら目立たせるためのクラスを付ける
    const today = new Date();
    if (year === today.getFullYear() && month === today.getMonth() && date === today.getDate()) {
        dateElm.classList.add('is-today');
    }
    calendarBody.appendChild(dateElm);
};

const updateTable = (filteredList) => {
    // リストの中身を空に
    todoListELm.innerHTML = '';
    filteredList.forEach(item => addItem(item));
};

const refreshTable = () => {
    let filteredList = list.filter(item => {
        if (currentFilter === 'todo') return !item.done;
        if (currentFilter === 'done') return item.done;
        return true;
    });

    // 並び替えモードON
    if (isSortedByDeadLine) {
        filteredList = filteredList
            .filter(item => item.deadline != "") // 締切がないものを除外
            .sort((a, b) => {
                // 締切日の文字列を比較("yyyy-mm-dd" 形式ならそのまま比較OK)
                return a.deadline < b.deadline ? -1 : 1;
            });
    }

    updateTable(filteredList);
};

// 「追加」ボタンが押されたとき
addButtonElm.addEventListener('click', () => {
    // 入力されたものを取得
    const titleElm = document.getElementById('title');
    const deadlineElm = document.getElementById('deadline');

    // 締切が過去の日付じゃないかチェック
    if (deadlineElm.value) { // そもそも締切が存在する場合のみチェックを行う
        const selectedDate = new Date(deadlineElm.value);
        const today = new Date();

        // 日付のみ比較する(時分秒はリセット)
        selectedDate.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);

        if (selectedDate < today) {
            alert('過去の日付が設定されています。');
            return; // 処理はここで終わり、リストへの追加はされない
        }
    }

    // todo名が空の場合のガード
    if (!titleElm.value.trim()) {
        alert('タスク名を入力してください');
        return;
    }

    // 入力値を一時的に格納するオブジェクト
    const item = {};

    item.title = titleElm.value;
    item.deadline = deadlineElm.value; // 日付。空白可のため、空文字が入る可能性あり
    item.done = false;

    // 最後にフォームを空にする
    titleElm.value = '';
    deadlineElm.value = '';

    addItem(item);

    list.push(item);
    storage.todoList = JSON.stringify(list);

    createCalendarGrid(); // カレンダーを再描画
});

filterTodoElm.addEventListener('click', () => {
    // フィルター状態を切り替え
    currentFilter = 'todo';
    // 取り出した未完了リストだけを画面に表示する
    refreshTable();
});

filterDoneElm.addEventListener('click', () => {
    currentFilter = 'done';
    refreshTable();
});

sortDeadLineElm.addEventListener('click', (e) => {
    e.preventDefault(); // 画面上部へのジャンプを防止
    isSortedByDeadLine = !isSortedByDeadLine;

    sortDeadLineElm.textContent = isSortedByDeadLine ? '並び替え解除' : '締切順に並び替え';

    refreshTable();
});

// チェックボックスが切り替わったときに保存する
skipConfirmElm.addEventListener('change', () => {
    storage.setItem('skipDeleteConfirm', skipConfirmElm.checked);
});


const addItem = (item) => {
    // 外枠
    const li = document.createElement('li');
    li.className = 'todo-card';

    // todo名
    const titleSpan = document.createElement('span');
    titleSpan.className = 'todo-title';
    titleSpan.textContent = item.title;

    // 締切
    const deadlineSpan = document.createElement('span');
    deadlineSpan.className = 'todo-deadline';
    deadlineSpan.textContent = item.deadline ? `締切: ${item.deadline}` : '締切: -';

    // ボタンエリア
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'todo-actions';

    // 完了/戻すボタン
    const doneBtn = document.createElement('button');
    // 現在のフィルター状態に合わせてボタン内のテキストを変更
    doneBtn.textContent = item.done ? '戻す' : '完了';
    // 「完了」ボタンを押したとき
    doneBtn.addEventListener('click', () => {
        item.done = !item.done; // todo -> doneへ　逆も
        storage.todoList = JSON.stringify(list);
        // 現在のフィルター状態に合わせて再描画する
        refreshTable();
        createCalendarGrid();
    });

    // 削除ボタン
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = '削除'

    // 削除ボタンを押したときのやつ
    deleteBtn.addEventListener('click', () => {
        // 「削除時に確認しない」にちぇくが入ってない場合のみconfirmを表示
        if (!skipConfirmElm.checked) {
            const confirmed = confirm(`「${item.title}」を削除してもよろしですか？`);
            if (!confirmed) {
                return; // キャンセルされたら何もしない
            }
        }

        const index = list.indexOf(item); // 配列のインデックスを取得
        if (index > -1) { // 要素が存在しているなら
            list.splice(index, 1); // listのindex番目から1つだけ要素を削除する
        }
        // ローカルストレージを更新
        storage.todoList = JSON.stringify(list);
        // 再描画
        refreshTable();
        createCalendarGrid();
    });

    actionsDiv.appendChild(doneBtn);
    actionsDiv.appendChild(deleteBtn);
    li.appendChild(titleSpan);
    li.appendChild(deadlineSpan);
    li.appendChild(actionsDiv);

    todoListELm.appendChild(li);
}

todayBtn.addEventListener('click', () => {
    displayDate = new Date(); // 基準日を今に戻す
    updateCalendar();
})