const $ = (id) => document.getElementById(id);

async function checkHealth() {
  try {
    const r = await fetch('/api/health');
    await r.json();
    $('status').textContent = '● Сервер на связи';
    $('status').className = 'status ok';
    $('host').textContent = location.hostname;
    $('port').textContent = location.port || '80';
    $('updated').textContent = new Date().toLocaleTimeString('ru-RU');
  } catch (e) {
    $('status').textContent = '● Нет связи с сервером';
    $('status').className = 'status bad';
  }
}

function esc(s) {
  const d = document.createElement('div');
  d.textContent = String(s);
  return d.innerHTML;
}

async function loadMessages() {
  const box = $('messages');
  try {
    const r = await fetch('/api/messages');
    const list = await r.json();
    if (!Array.isArray(list) || list.length === 0) {
      box.innerHTML = '<p class="muted">Пока нет сообщений. Будьте первым!</p>';
      return;
    }
    box.innerHTML = list.map(m => `
      <article class="message">
        <div class="message-head"><b>${esc(m.name)}</b><span>${esc(m.date)}</span></div>
        <p>${esc(m.text)}</p>
      </article>`).join('');
  } catch (e) {
    box.innerHTML = '<p class="muted">Не удалось загрузить сообщения.</p>';
  }
}

$('msgForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = $('formResult');
  res.textContent = 'Отправляю…';
  try {
    const r = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: $('nameInput').value,
        text: $('textInput').value
      })
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Ошибка сервера');
    res.textContent = `Готово! Всего сообщений: ${data.count}`;
    $('textInput').value = '';
    await loadMessages();
  } catch (err) {
    res.textContent = 'Ошибка: ' + err.message;
  }
});

let clicks = Number(localStorage.getItem('cloud_clicks') || 0);
$('clicks').textContent = clicks;
$('clickBtn').addEventListener('click', () => {
  clicks++;
  localStorage.setItem('cloud_clicks', clicks);
  $('clicks').textContent = clicks;
});

checkHealth();
loadMessages();
setInterval(checkHealth, 30000);

// ---- Галерея ----
async function loadGallery() {
  const box = $('gallery');
  try {
    const r = await fetch('/api/photos');
    const data = await r.json();
    const photos = Array.isArray(data.photos) ? data.photos : [];
    $('galleryNote').textContent = data.source === 'demo'
      ? 'Показаны демо-фото. Настройте Supabase (см. инструкцию), и здесь появятся ваши.'
      : '';
    if (photos.length === 0) {
      box.innerHTML = '<p class="muted">Пока нет фотографий. Загрузите их в Supabase.</p>';
      return;
    }
    box.innerHTML = photos.map(p =>
      `<button class="photo" type="button" data-src="${esc(p.url)}">
         <img src="${esc(p.url)}" alt="${esc(p.name)}" loading="lazy">
       </button>`).join('');
  } catch (e) {
    box.innerHTML = '<p class="muted">Не удалось загрузить фото.</p>';
  }
}

const lb = $('lightbox');
$('gallery').addEventListener('click', (e) => {
  const b = e.target.closest('.photo');
  if (!b) return;
  $('lbImg').src = b.dataset.src;
  lb.hidden = false;
});
lb.addEventListener('click', () => { lb.hidden = true; $('lbImg').src = ''; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lb.click(); });

loadGallery();
