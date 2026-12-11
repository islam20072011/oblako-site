# Фото из Supabase на сайте

Сайт сам берёт список картинок из публичного бакета Supabase Storage. Пока Supabase не настроен, показываются демо-фото.

## 1. Создайте бакет
1. Откройте https://supabase.com/dashboard и выберите свой проект (или создайте новый).
2. Слева: **Storage → New bucket**.
3. Имя: `photos`. Включите **Public bucket**. Нажмите **Save**.

## 2. Разрешите чтение списка файлов
Слева: **SQL Editor → New query**, вставьте и нажмите **Run**:

```sql
create policy "Public can list photos"
on storage.objects for select
to anon
using (bucket_id = 'photos');
```

(Если бакет назвали иначе, замените `photos` на своё имя.)

## 3. Загружайте фото
**Storage → photos → Upload file**. Можно выбрать сразу несколько файлов (jpg, png, webp, gif, avif). Новые фото показываются первыми. Лучше файлы до 1–2 МБ.

## 4. Подключите к Render
1. В Supabase: **Project Settings → API**. Скопируйте **Project URL** и ключ **anon public**.
2. В Render: ваш сервис → **Environment → Add Environment Variable**:

| Key | Value |
|---|---|
| `SUPABASE_URL` | Project URL, например `https://abcdxyz.supabase.co` |
| `SUPABASE_ANON_KEY` | ключ anon public |
| `SUPABASE_BUCKET` | `photos` (можно не указывать) |

3. Нажмите **Save**. Render сам перезапустит сайт.

Ключ `anon` публичный по замыслу Supabase, но в код и в GitHub его всё равно не вставляйте: он задаётся только в Render. Ключ `service_role` не используйте.

## Как это работает
- Браузер запрашивает `/api/photos` у вашего сервера.
- Сервер спрашивает у Supabase список файлов и отдаёт ссылки. Результат кэшируется на 60 секунд, поэтому новое фото появляется с задержкой до минуты.
- Фото грузятся прямо с Supabase.

## Если фото не появились
- Внизу страницы написано «демо-фото»: переменные в Render не заданы или сервис не перезапустился.
- «Не удалось загрузить фото»: проверьте URL и ключ, а также что выполнен SQL из шага 2.
- Пусто, хотя файлы есть: убедитесь, что файлы лежат в корне бакета, а не в папке, и что бакет Public.
