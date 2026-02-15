/* Word Guess — 5 letters, 7 rows, one word per day */

const ROWS = 7, COLS = 5;

const WORDLIST = [
  'about','after','again','alone','along','among','apple','apply','arena','arrow','aside','atoms','audio','avoid','baker','bases','basic','batch','beach','beans','bears','beats','began','begin','being','below','bench','bills','birds','black','blade','blank','blast','block','blood','board','bonds','bones','books','boxes','brain','brand','bread','break','breed','bridge','brief','bring','broad','broke','brown','build','built','burst','buyer','cabin','cable','cache','calls','calm','camel','candy','canon','carry','catch','cause','chain','chair','charm','chart','cheap','check','chest','chief','child','china','chord','civic','claim','class','clean','clear','click','climb','clock','close','cloth','cloud','coach','coast','codes','color','combo','comes','could','count','court','cover','crack','craft','crash','crazy','cream','crime','cross','crowd','crown','curve','cycle','daily','dance','dated','deals','death','delay','delta','dense','depth','dirty','doubt','dozen','draft','drama','drawn','dream','dress','drill','drink','drive','drove','eager','early','earth','eight','elite','empty','enemy','enjoy','enter','entry','equal','error','event','every','exact','exist','extra','faith','false','fancy','fault','favor','field','fifth','fifty','fight','final','first','fixed','flash','fleet','floor','fluid','focus','force','forms','forth','forty','forum','found','frame','fresh','front','fruit','fully','funny','glass','globe','glory','grace','grade','grain','grand','grant','grass','great','green','gross','group','grown','guard','guess','guest','guide','habit','hands','happy','heart','heavy','hello','hobby','honey','honor','horse','hotel','house','human','ideal','image','index','inner','input','issue','items','japan','joint','judge','juice','known','label','large','laser','later','laugh','layer','learn','least','leave','legal','level','light','limit','local','logic','loose','lucky','lunch','lying','magic','major','maker','march','match','maybe','media','metal','meter','midst','might','minor','minus','mixed','model','money','month','moral','motor','mount','mouse','mouth','movie','music','naked','nasty','naval','needs','never','newly','night','noise','north','novel','nurse','occur','ocean','offer','often','order','other','ought','outer','owner','paint','panel','paper','party','peace','phase','phone','photo','piano','piece','pilot','pitch','place','plain','plane','plant','plate','plays','point','pound','power','press','price','pride','prime','print','prior','prize','proof','proud','pulse','punch','quick','quiet','quite','quote','radio','raise','range','rapid','ratio','reach','ready','refer','right','rival','river','robot','roman','rough','round','route','royal','rural','scale','scene','scope','score','sense','serve','seven','shall','shape','share','sharp','sheet','shelf','shell','shift','shine','shirt','shock','shoot','short','shown','sight','since','skill','sleep','slide','small','smart','smile','smoke','solid','solve','sorry','sound','south','space','spare','speak','speed','spend','spent','split','spoke','sport','staff','stage','stake','stamp','stand','start','state','steam','steel','stick','still','stock','stone','stood','store','storm','story','strip','study','stuff','style','sugar','suite','super','sweet','table','taken','taste','teach','teeth','thank','theme','there','these','thick','thing','think','third','those','three','throw','tight','times','title','today','total','touch','tough','tower','track','trade','train','treat','trend','trial','tribe','trick','tried','truck','truly','trust','truth','twice','under','union','unity','until','upper','urban','usual','valid','value','video','virus','visit','vital','voice','waste','watch','water','wheel','where','which','while','white','whole','whose','woman','women','world','worry','worse','worst','worth','would','wound','write','wrong','wrote','yield','young','yours','youth'
];

// Create a set for fast word lookup
const VALID_WORDS = new Set(WORDLIST.map(w => w.toUpperCase()));

function getDateSeed() {
  const d = new Date();
  const y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
  return '' + y + '-' + String(m + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

function getTodayWord() {
  const seed = getDateSeed();
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = ((h << 5) - h) + seed.charCodeAt(i) | 0;
  const idx = Math.abs(h) % WORDLIST.length;
  return WORDLIST[idx];
}

const els = {
  board: document.getElementById('board'),
  keyboard: document.getElementById('keyboard'),
  status: document.getElementById('status'),
  newGameBtn: document.getElementById('newGameBtn'),
};

let target = '';
let grid = [];       // 7 rows, each row is array of 5 letters (or '')
let feedback = [];  // 7 rows, each row is array of 'correct'|'present'|'absent'|null
let row = 0, col = 0;
let gameOver = false;
let cellEls = [];
let keyButtonsByLetter = new Map();
const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

// Game stats (persisted to localStorage)
let stats = { played: 0, won: 0, streak: 0 };

function loadStats() {
  const saved = localStorage.getItem('wordguess-stats');
  if (saved) {
    try {
      stats = JSON.parse(saved);
    } catch (e) {
      stats = { played: 0, won: 0, streak: 0 };
    }
  }
}

function saveStats() {
  localStorage.setItem('wordguess-stats', JSON.stringify(stats));
}

function setStatus(msg) {
  els.status.textContent = msg;
}

function buildBoard() {
  els.board.innerHTML = '';
  cellEls = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-rowindex', String(r + 1));
      cell.setAttribute('aria-colindex', String(c + 1));
      cellEls.push(cell);
      els.board.appendChild(cell);
    }
  }
}

function buildKeyboard() {
  els.keyboard.innerHTML = '';
  keyButtonsByLetter = new Map();

  KEY_ROWS.forEach((rowLetters, i) => {
    const keyRow = document.createElement('div');
    keyRow.className = 'keyrow';
    if (i === 2) {
      const enter = document.createElement('button');
      enter.type = 'button';
      enter.className = 'key wide';
      enter.textContent = 'Enter';
      enter.dataset.action = 'enter';
      keyRow.appendChild(enter);
    }
    for (const letter of rowLetters) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'key';
      key.textContent = letter;
      key.dataset.key = letter;
      keyButtonsByLetter.set(letter, key);
      keyRow.appendChild(key);
    }
    if (i === 2) {
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'key wide';
      back.textContent = '⌫';
      back.dataset.action = 'backspace';
      keyRow.appendChild(back);
    }
    els.keyboard.appendChild(keyRow);
  });
}

function computeKeyState() {
  const keyState = {}; // letter -> 'correct'|'present'|'absent'

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const fb = feedback[r] && feedback[r][c];
      if (!fb) continue;
      const letter = (grid[r] && grid[r][c] || '').toUpperCase();
      if (!letter) continue;
      if (fb === 'correct' || (fb === 'present' && keyState[letter] !== 'correct'))
        keyState[letter] = fb;
      else if (fb === 'absent' && !keyState[letter])
        keyState[letter] = 'absent';
    }
  }

  return keyState;
}

function updateKeyboardState() {
  const keyState = computeKeyState();
  keyButtonsByLetter.forEach((key, letter) => {
    key.className = 'key' + (keyState[letter] ? ' ' + keyState[letter] : '');
  });
}

function getFeedback(guess, answer) {
  const a = answer.toUpperCase().split('');
  const g = guess.toUpperCase().split('');
  const out = ['absent', 'absent', 'absent', 'absent', 'absent'];

  for (let i = 0; i < 5; i++) {
    if (g[i] === a[i]) {
      out[i] = 'correct';
      a[i] = '';
    }
  }
  for (let i = 0; i < 5; i++) {
    if (out[i] === 'correct') continue;
    const idx = a.indexOf(g[i]);
    if (idx !== -1) {
      out[i] = 'present';
      a[idx] = '';
    }
  }
  return out;
}

function render() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      const el = cellEls[i];
      const letter = grid[r] && grid[r][c] != null ? grid[r][c] : '';
      const fb = feedback[r] && feedback[r][c];
      el.textContent = letter.toUpperCase();
      el.className = 'cell';
      if (letter) el.classList.add('filled');
      if (fb) el.classList.add(fb);
    }
  }
  updateKeyboardState();
}

function commitGuess() {
  const word = grid[row].join('').toLowerCase();
  if (word.length !== COLS) {
    setStatus('Enter 5 letters');
    const start = row * COLS;
    for (let c = 0; c < COLS; c++) cellEls[start + c].classList.add('shake');
    setTimeout(() => {
      for (let c = 0; c < COLS; c++) cellEls[start + c].classList.remove('shake');
    }, 400);
    return;
  }

  if (!VALID_WORDS.has(word.toUpperCase())) {
    setStatus('Not a valid word');
    const start = row * COLS;
    for (let c = 0; c < COLS; c++) cellEls[start + c].classList.add('shake');
    setTimeout(() => {
      for (let c = 0; c < COLS; c++) cellEls[start + c].classList.remove('shake');
    }, 400);
    return;
  }

  const result = getFeedback(word, target);
  feedback[row] = result;

  const start = row * COLS;
  for (let c = 0; c < COLS; c++) {
    setTimeout(() => cellEls[start + c].classList.add(result[c], 'pop'), c * 80);
  }

  if (result.every(r => r === 'correct')) {
    gameOver = true;
    stats.played += 1;
    stats.won += 1;
    stats.streak += 1;
    saveStats();
    setTimeout(() => setStatus('You got it! 🎉'), 600);
    return;
  }

  row++;
  col = 0;
  if (row >= ROWS) {
    gameOver = true;
    stats.played += 1;
    stats.streak = 0;
    saveStats();
    setTimeout(() => setStatus('The word was: ' + target.toUpperCase()), 600);
    return;
  }
  setStatus('');
  render();
}

function backspace() {
  if (gameOver) return;
  if (col > 0) {
    col--;
    grid[row][col] = '';
    render();
    setStatus('');
  }
}

function typeLetter(letter) {
  if (gameOver) return;
  letter = letter.toUpperCase();
  if (col < COLS) {
    if (!grid[row]) grid[row] = ['', '', '', '', ''];
    grid[row][col] = letter;
    col++;
    render();
    setStatus('');
  }
}

function initGame() {
  target = getTodayWord();
  grid = Array(ROWS).fill(null).map(() => Array(COLS).fill(''));
  feedback = [];
  row = 0;
  col = 0;
  gameOver = false;
  setStatus('Guess the 5-letter word. Same word all day.');
  render();
}

function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    commitGuess();
    return;
  }
  if (e.key === 'Backspace') {
    e.preventDefault();
    backspace();
    return;
  }
  if (e.key.length === 1 && /[A-Za-z]/.test(e.key)) {
    e.preventDefault();
    typeLetter(e.key);
  }
}

function wireKeyboard() {
  els.keyboard.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const btn = t.closest('button');
    if (!btn) return;
    if (btn.dataset.key) typeLetter(btn.dataset.key);
    if (btn.dataset.action === 'enter') commitGuess();
    if (btn.dataset.action === 'backspace') backspace();
  });
  document.addEventListener('keydown', onKey);
  els.newGameBtn.addEventListener('click', initGame);
}

function init() {
  buildBoard();
  buildKeyboard();
  wireKeyboard();
  loadStats();
  initGame();
}

init();
