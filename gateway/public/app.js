// Веб-клиент: вся работа с системой идёт через единый GraphQL-эндпоинт gateway
const $ = (id) => document.getElementById(id);
let token = localStorage.getItem('token');
let user = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATUS = { ACTIVE: 'На руках', OVERDUE: 'Просрочена', RETURNED: 'Возвращена' };
const date = (s) => new Date(s).toLocaleDateString('ru-RU');

function show(text, kind) {
  const m = $('msg');
  m.textContent = text;
  m.className = 'msg ' + kind;
  setTimeout(() => (m.className = 'msg'), 5000);
}

async function gql(query, variables) {
  const res = await fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors) throw new Error(body.errors[0].message);
  return body.data;
}

async function guarded(fn) {
  try { await fn(); } catch (e) { show(e.message, 'err'); }
}

function setSession(payload) {
  token = payload ? payload.token : null;
  user = payload ? payload.user : null;
  if (token) localStorage.setItem('token', token); else localStorage.removeItem('token');
  render();
}

// ---------- Обложки книг ----------
// Порядок: 1) свой файл covers/<Название>.jpg  2) Open Library (если есть интернет)  3) типографская обложка
const PALETTE = [['#7a2e1f', '#b5533c'], ['#1f5558', '#3a8a8f'], ['#4b3c78', '#7a68b0'], ['#8a5f12', '#c9942b'], ['#2f5a2c', '#5a8f55'], ['#7d3550', '#b8627f'], ['#1f467f', '#3f77c2']];
const hash = (t) => [...String(t)].reduce((n, c) => n + c.charCodeAt(0), 0);
const norm = (t) => String(t).toLowerCase().replace(/[^a-zа-яё0-9 ]/gi, '').trim();
const coverCache = new Map();

function fallbackCover(b) {
  const [c1, c2] = PALETTE[hash(b.title) % PALETTE.length];
  return `<div class="fallback" style="--c1:${c1};--c2:${c2}"><div class="ft">${esc(b.title)}</div><div><div class="fl"></div><div class="fa">${esc(b.authors[0] || '')}</div></div></div>`;
}

const imgOk = (u) => new Promise((res) => {
  const i = new Image();
  i.onload = () => res(i.naturalWidth > 1);
  i.onerror = () => res(false);
  i.src = u;
});

async function findCover(b) {
  if (coverCache.has(b.title)) return coverCache.get(b.title);
  let url = null;
  const local = 'covers/' + encodeURIComponent(b.title) + '.jpg';
  if (await imgOk(local)) url = local;
  if (!url) {
    try {
      const q = encodeURIComponent(b.title + ' ' + (b.authors[0] || ''));
      const r = await fetch(`https://openlibrary.org/search.json?q=${q}&limit=5&fields=title,cover_i`);
      const j = await r.json();
      const want = norm(b.title);
      const doc = (j.docs || []).find((d) => d.cover_i && norm(d.title) === want);   // берём только точное совпадение названия
      if (doc) {
        const u = `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`;
        if (await imgOk(u)) url = u;
      }
    } catch { /* нет интернета — останется типографская обложка */ }
  }
  coverCache.set(b.title, url);
  return url;
}

async function loadBooks() {
  const d = await gql('query($q:String,$g:String){ books(query:$q, genre:$g){ id title authors genre availableCopies totalCopies } }',
    { q: $('q').value || null, g: $('genre').value || null });
  $('books').innerHTML = d.books.map((b) => `<div class="book">
    <div class="cover" data-cover="${esc(b.id)}">${fallbackCover(b)}</div>
    <div class="info"><h3>${esc(b.title)}</h3><div class="author">${esc(b.authors.join(', '))}</div>
      <div class="meta"><span class="chip">${esc(b.genre)}</span>
        <span class="avail ${b.availableCopies < 1 ? 'none' : ''}">${b.availableCopies < 1 ? 'Нет в наличии' : `Свободно: ${b.availableCopies} из ${b.totalCopies}`}</span></div></div>
    ${user ? `<button data-borrow="${b.id}" ${b.availableCopies < 1 ? 'disabled' : ''}>Взять на 14 дней</button>` : ''}
  </div>`).join('') || '<div class="muted">Ничего не найдено</div>';
  // настоящие обложки подгружаем в фоне, не задерживая показ каталога
  for (const b of d.books) {
    findCover(b).then((url) => {
      const el = document.querySelector(`[data-cover="${CSS.escape(b.id)}"]`);
      if (url && el) el.innerHTML = `<img src="${esc(url)}" alt="${esc(b.title)}">`;
    });
  }
}

async function loadLoans() {
  const d = await gql('{ myLoans { id bookTitle dueAt status fine } }');
  $('loans').innerHTML = d.myLoans.map((l) => `<tr><td>${esc(l.bookTitle)}</td><td>${date(l.dueAt)}</td>
    <td><span class="tag ${l.status}">${STATUS[l.status] || l.status}</span></td><td>${l.fine}</td>
    <td>${l.status === 'RETURNED' ? '' : `<button class="ghost" data-return="${l.id}">Вернуть</button>`}</td></tr>`).join('')
    || '<tr><td colspan="5" class="muted">Выдач пока нет</td></tr>';
}

async function loadAdmin() {
  const d = await gql('{ summary { totalBooks totalLoans activeLoans overdueLoans } popularBooks(limit:5){ title loansCount } overdueLoans { bookTitle userId dueAt } }');
  const s = d.summary;
  $('stats').innerHTML = [['Книг в каталоге', s.totalBooks, ''], ['Выдач всего', s.totalLoans, ''], ['Сейчас на руках', s.activeLoans, ''], ['Просрочено', s.overdueLoans, s.overdueLoans ? 'bad' : '']]
    .map(([n, v, c]) => `<div class="stat ${c}"><span>${n}</span><b>${v}</b></div>`).join('');
  $('popular').innerHTML = d.popularBooks.map((p) => `<tr><td>${esc(p.title)}</td><td>${p.loansCount}</td></tr>`).join('')
    || '<tr><td class="muted">Данных нет</td></tr>';
  $('overdue').innerHTML = d.overdueLoans.map((l) => `<tr><td>${esc(l.bookTitle)}</td><td>${esc(l.userId)}</td><td>${date(l.dueAt)}</td></tr>`).join('')
    || '<tr><td class="muted">Просрочек нет</td></tr>';
}

async function render() {
  if (token && !user) {
    try { user = (await gql('{ me { id fullName role } }')).me; } catch { token = null; localStorage.removeItem('token'); }
  }
  const logged = !!user;
  $('who').textContent = logged ? `${user.fullName} (${user.role})` : 'Гость';
  $('logout').classList.toggle('hidden', !logged);
  $('auth').classList.toggle('hidden', logged);
  $('mine').classList.toggle('hidden', !logged);
  $('admin').classList.toggle('hidden', !(logged && user.role === 'LIBRARIAN'));
  await guarded(async () => {
    await loadBooks();
    if (logged) await loadLoans();
    if (logged && user.role === 'LIBRARIAN') await loadAdmin();
  });
}

$('login').onclick = () => guarded(async () => {
  const d = await gql('mutation($e:String!,$p:String!){ login(email:$e,password:$p){ token user{ id fullName role } } }',
    { e: $('email').value, p: $('password').value });
  setSession(d.login);
});
$('register').onclick = () => guarded(async () => {
  const d = await gql('mutation($i:RegisterInput!){ register(input:$i){ token user{ id fullName role } } }',
    { i: { email: $('email').value, password: $('password').value, fullName: $('fullName').value } });
  setSession(d.register);
});
$('logout').onclick = () => setSession(null);
$('search').onclick = () => guarded(loadBooks);

document.body.addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  if (b.dataset.borrow) guarded(async () => { await gql('mutation($id:ID!){ borrowBook(bookId:$id){ id } }', { id: b.dataset.borrow }); show('Книга выдана на 14 дней', 'ok'); await render(); });
  if (b.dataset.return) guarded(async () => { const d = await gql('mutation($id:ID!){ returnBook(loanId:$id){ fine } }', { id: b.dataset.return }); show(d.returnBook.fine ? `Возвращено, штраф ${d.returnBook.fine} ₽` : 'Книга возвращена', 'ok'); await render(); });
});

$('addBook').onclick = () => guarded(async () => {
  const input = {
    title: $('bTitle').value, authors: $('bAuthors').value.split(',').map((s) => s.trim()).filter(Boolean),
    isbn: $('bIsbn').value, genre: $('bGenre').value, year: $('bYear').value ? Number($('bYear').value) : null,
    totalCopies: Number($('bCopies').value || 1),
  };
  await gql('mutation($i:BookInput!){ addBook(input:$i){ id } }', { i: input });
  show('Книга добавлена', 'ok');
  await render();
});

render();
