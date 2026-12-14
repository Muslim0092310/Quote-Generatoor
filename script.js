const API_URL = 'https://dummyjson.com/quotes?limit=0'; // все цитаты одним запросом
const CHIPS = ['happiness', 'success', 'life', 'love', 'wisdom', 'friendship', 'courage', 'inspirational'];

// У этого API нет тегов, поэтому темы ищем по словам в тексте цитаты
const TOPICS = {
  happiness: ['happiness', 'happy', 'joy'],
  success: ['success', 'successful', 'succeed'],
  life: ['life', 'live', 'living'],
  love: ['love', 'loved', 'loves'],
  wisdom: ['wisdom', 'wise', 'knowledge'],
  friendship: ['friendship', 'friend', 'friends'],
  courage: ['courage', 'brave', 'fear'],
  inspirational: ['dream', 'dreams', 'believe', 'inspire'],
};

const $ = id => document.getElementById(id);
let quotes = [];
let current = null;
let favorites = [];
try { favorites = JSON.parse(localStorage.getItem('favorites')) || []; } catch { /* пусто */ }

async function loadQuotes() {
  if (quotes.length) return true;
  $('status').textContent = 'Loading…';
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(res.status);
    quotes = (await res.json()).quotes;
    $('status').textContent = '';
    return true;
  } catch {
    $('status').textContent = 'Could not load quotes. Check your internet and try again.';
    return false;
  }
}

function findQuotes(query) {
  const q = query.toLowerCase();
  if (!TOPICS[q]) {
    const byAuthor = quotes.filter(item => item.author.toLowerCase().includes(q));
    if (byAuthor.length) return byAuthor;
  }
  const words = TOPICS[q] || [q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')];
  const pattern = new RegExp(`\\b(${words.join('|')})\\b`, 'i');
  return quotes.filter(item => pattern.test(item.quote));
}

async function generate(query = '') {
  if (!(await loadQuotes())) return;
  const list = query ? findQuotes(query) : quotes;
  if (!list.length) {
    $('result').hidden = true;
    $('status').textContent = `Nothing found for “${query}”. Try another topic or author.`;
    return;
  }
  const others = list.filter(item => item.id !== current?.id);
  const pool = others.length ? others : list;
  current = pool[Math.floor(Math.random() * pool.length)];
  $('status').textContent = '';
  $('copyBtn').textContent = `“${current.quote}”`;
  $('authorBtn').textContent = current.author;
  $('result').hidden = false;
  updateLike();
}

async function copy(item) {
  const text = `“${item.quote}” — ${item.author}`;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    document.body.append(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 1500);
}

function updateLike() {
  const liked = favorites.some(f => f.id === current?.id);
  $('likeBtn').textContent = liked ? '♥' : '♡';
  $('favCount').textContent = favorites.length;
}

function toggleFavorite(item) {
  const exists = favorites.some(f => f.id === item.id);
  favorites = exists ? favorites.filter(f => f.id !== item.id) : [...favorites, item];
  try { localStorage.setItem('favorites', JSON.stringify(favorites)); } catch { /* недоступно */ }
  updateLike();
  renderFavorites();
}

function renderFavorites() {
  const box = $('favorites');
  box.replaceChildren();
  if (!favorites.length) box.textContent = 'No favorites yet. Tap ♡ on a quote to save it.';
  favorites.forEach(item => {
    const row = document.createElement('div');
    row.className = 'fav-item';
    const text = document.createElement('button');
    text.className = 'copy';
    text.textContent = `“${item.quote}” — ${item.author}`;
    text.onclick = () => copy(item);
    const remove = document.createElement('button');
    remove.className = 'like';
    remove.textContent = '♥';
    remove.setAttribute('aria-label', 'Remove from favorites');
    remove.onclick = () => toggleFavorite(item);
    row.append(text, remove);
    box.append(row);
  });
}

$('searchForm').addEventListener('submit', e => {
  e.preventDefault();
  generate($('keyword').value.trim());
});
$('randomBtn').onclick = () => generate();
$('copyBtn').onclick = () => copy(current);
$('authorBtn').onclick = () => {
  $('keyword').value = current.author;
  generate(current.author);
};
$('likeBtn').onclick = () => toggleFavorite(current);
$('favToggle').onclick = () => {
  renderFavorites();
  $('favorites').hidden = !$('favorites').hidden;
};

CHIPS.forEach(word => {
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.textContent = word;
  chip.onclick = () => {
    $('keyword').value = word;
    generate(word);
  };
  $('chips').append(chip);
});

updateLike();
