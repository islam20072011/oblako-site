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
