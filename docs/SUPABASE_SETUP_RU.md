# Подключение Supabase и публикация сайта

Сайт работает как набор статических страниц на GitHub Pages, а все данные — товары, остатки, заказы, баннеры, переводы — хранятся в **Supabase**: это база данных PostgreSQL с авторизацией и хранилищем файлов. Пока Supabase не подключён, сайт работает в **демо-режиме**: витрины и корзина работают, а оформление заказов и админка отключены.

Всё делается один раз и занимает около 20 минут.

---

## Шаг 1. Создайте проект Supabase

1. Зарегистрируйтесь на **https://supabase.com** и нажмите **New project**.
2. Заполните поля:
   - **Name** — например, `tyn-proathletic`;
   - **Database Password** — придумайте надёжный пароль и сохраните его;
   - **Region** — ближе к Казахстану, например *Frankfurt (eu-central-1)*.
3. Дождитесь, пока проект создастся (1–2 минуты).

## Шаг 2. Создайте таблицы (SQL)

> ⚠️ В SQL Editor вставляется **содержимое** файла (SQL-код), а **не его название**. Если вставить строку вроде `supabase/migrations/…sql`, будет ошибка `syntax error at or near "supabase"`.

### Самый простой способ — один файл

1. Откройте в репозитории на GitHub файл **`supabase/setup-all.sql`** (в нём все миграции и демо-каталог по порядку).
2. Нажмите кнопку **Raw** (или значок «Copy raw file» справа над кодом).
3. Выделите всё (**Ctrl+A**) и скопируйте (**Ctrl+C**).
4. В Supabase откройте **SQL Editor → New query**, вставьте (**Ctrl+V**) и нажмите **Run**. Должно появиться **Success. No rows returned**.

> Если большой файл выдаёт непонятную ошибку (например `relation "chest" does not exist`), значит текст попал в редактор не полностью или изменённым. Тогда:
> - **выключите автоперевод страницы** в браузере для supabase.com и для страницы с файлом (Chrome: значок перевода в адресной строке → «Никогда не переводить этот сайт»). Переводчик меняет английские слова внутри SQL;
> - используйте **маленькие части** из папки **`supabase/setup/`**: `1-tables.sql`, `2-demo-data.sql`, `3-demo-data.sql` … до последнего номера. Каждую часть — в новой вкладке **New query**, по порядку, тем же способом (Raw → Ctrl+A → Ctrl+C → Ctrl+V → Run). Любую часть можно запустить повторно.

Этот файл — для **нового** проекта. Если проект уже настроен и нужно только обновление — см. примечание под таблицей.

### Или по одному файлу

Откройте **SQL Editor → New query**. По очереди откройте каждый файл из репозитория, нажмите **Raw**, скопируйте **всё** содержимое, вставьте в редактор и нажмите **Run**. Порядок важен:

| № | Файл | Что делает |
|---|------|-----------|
| 1 | `supabase/migrations/20261128000001_schema.sql` | таблицы, связи, индексы |
| 2 | `supabase/migrations/20261128000002_security.sql` | защита данных (RLS) |
| 3 | `supabase/migrations/20261128000003_functions.sql` | оформление заказа, функции админки |
| 4 | `supabase/migrations/20261128000004_storage.sql` | хранилище фото `media` |
| 5 | `supabase/migrations/20261129000005_translations.sql` | переводы RU / KZ |
| 6 | `supabase/migrations/20261129000006_video_partners_whatsapp.sql` | видео-секции, партнёры, заказ через WhatsApp, загрузка видео |
| 7 | `supabase/migrations/20261129000007_partners_background.sql` | видеофон раздела «Партнёры» |
| 8 | `supabase/migrations/20261226000008_unified_store.sql` | единый магазин: главное видео, номер WhatsApp и контакты, вкладка COLLECTION, заявки из корзины |
| 9 | `supabase/migrations/20261226000009_grants.sql` | права доступа к таблицам |
| 10 | `supabase/seed.sql` | демо-каталог: 49 товаров, баннеры и фильмы брендов, партнёры-заглушки, настройки, переводы — **запускается один раз** |

После каждого запуска внизу должно появиться **Success**. Если какой-то файл выдал ошибку, исправьте причину и запустите его заново — файлы 1–9 можно запускать повторно без вреда.

> **Проект уже работает?** Выполните только те файлы из таблицы, которых у вас ещё не было. Обычно это два файла: **`20261226000008_unified_store.sql`** и **`20261226000009_grants.sql`**. Товары, цены и заказы он не меняет, а номер WhatsApp, контакты и видео переносит из старых настроек. `seed.sql` повторно запускать не нужно: он вернёт удалённые демо-товары.
>
> Пока файл 8 не выполнен, магазин открывается, но раздел «Главная страница» в админке и заявки из корзины в «Заказах» не работают.

> Если вы пользуетесь Supabase CLI, тот же результат даёт `supabase link --project-ref <ID>`, затем `supabase db push`, а после этого `seed.sql` выполняется в SQL Editor.

## Шаг 3. Запретите свободную регистрацию

1. Откройте **Authentication → Sign In / Providers** (в старых версиях — **Providers → Email**).
2. Выключите **Allow new users to sign up**.
3. Сам вход по email оставьте включённым.

Покупателям регистрация не нужна: заказы оформляются как гость.

## Шаг 4. Скопируйте ключи

1. Откройте **Project Settings → API** (или **Data API**).
2. Скопируйте два значения:
   - **Project URL** — вида `https://abcd1234.supabase.co`;
   - **anon public key** — длинная строка, начинается с `eyJ…`.

> ⚠️ Ключ **service_role** **никуда не вставляйте и никому не отправляйте**. Сайту он не нужен.

## Шаг 5. Добавьте ключи в GitHub

> База магазина уже подключена: её адрес и публичный ключ записаны в `.github/workflows/deploy.yml`. Этот шаг нужен, только если вы переходите на **другой** проект Supabase.

1. Откройте репозиторий: **Settings → Secrets and variables → Actions → вкладка Variables → New repository variable**.
2. Создайте две переменные:
   - `NEXT_PUBLIC_SUPABASE_URL` — Project URL;
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — anon public key.

Эти значения публичные по своей природе. Данные защищает не секретность ключа, а правила безопасности в базе (RLS).

**По желанию — номер WhatsApp по умолчанию.** Добавьте переменную `NEXT_PUBLIC_WHATSAPP_NUMBER` с номером в международном формате, только цифры (например `77001234567`). Он используется, пока номер не указан в админке: **Главная страница → Заказ через WhatsApp**. Номер из админки важнее. Если номера нет нигде, кнопка заказа в корзине неактивна и остаётся обычное оформление на сайте.

## Шаг 6. Включите GitHub Pages и опубликуйте

1. Откройте **Settings → Pages → Build and deployment → Source** и выберите **GitHub Actions**. Именно этот вариант, а не «Deploy from a branch» — иначе вместо сайта откроется файл README.
2. Откройте **Actions → «Build, test & deploy to GitHub Pages» → Run workflow** (или нажмите **Re-run all jobs** у последнего запуска).
3. Дождитесь, пока все шаги станут зелёными (2–4 минуты). Они проверяют базу, проверяют переводы, собирают и публикуют сайт.
4. Сайт: **https://arsnhnw.github.io/PROATHLETIC-X-TYN/** — полоса «Демо-режим» исчезнет.

Если появилась ошибка *«Branch … is not allowed to deploy to github-pages»*, откройте **Settings → Environments → github-pages → Deployment branches** и добавьте рабочую ветку (или влейте её в `main`).

Если репозиторий приватный, на бесплатном тарифе GitHub Pages недоступен: сделайте репозиторий публичным (в коде нет секретов) или перейдите на GitHub Pro.

## Шаг 7. Создайте администратора

1. Откройте **Authentication → Users → Add user → Create new user**.
2. Введите ваш email и пароль и включите **Auto Confirm User**.
3. В **SQL Editor** выполните запрос, подставив свой email:
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'owner' from auth.users where email = 'ваш@email.kz';
   ```
4. Откройте **Authentication → URL Configuration** и укажите:
   - **Site URL:** `https://arsnhnw.github.io/PROATHLETIC-X-TYN/`
   - **Redirect URLs:** добавьте `https://arsnhnw.github.io/PROATHLETIC-X-TYN/admin/**` — без этого не сработают вход по ссылке и «Забыли пароль?»
   - там же, в **Authentication → Sign In / Providers → Email**, поставьте минимальную длину пароля **10**
5. Войдите: **https://arsnhnw.github.io/PROATHLETIC-X-TYN/admin/login/**

> **Письма.** Встроенная почта Supabase отправляет лишь несколько писем в час. Для надёжного восстановления пароля подключите свой SMTP: **Authentication → Emails → SMTP Settings**.

**Ещё один администратор:** создайте пользователя так же и выполните тот же запрос с ролью `'admin'`.

**Забрать доступ:**
```sql
delete from public.user_roles where user_id = (select id from auth.users where email = '…');
```

## Шаг 8 (по желанию). Оплата картой через Stripe

Пока Stripe не подключён, при оформлении доступны «Оплата при получении» и «Банковский перевод». Такие заказы остаются «Не оплачен», пока вы не отметите оплату в админке.

Чтобы включить оплату картой:

1. Установите Supabase CLI и выполните:
   ```
   supabase functions deploy create-checkout
   supabase functions deploy stripe-webhook --no-verify-jwt
   supabase secrets set STRIPE_SECRET_KEY=sk_live_... STRIPE_WEBHOOK_SECRET=whsec_... ALLOWED_ORIGINS=https://arsnhnw.github.io
   ```
2. В кабинете Stripe откройте **Developers → Webhooks** и добавьте адрес `https://<ID-проекта>.functions.supabase.co/stripe-webhook`. Подпишите его на события `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` и `checkout.session.expired`.
3. В GitHub добавьте переменную `NEXT_PUBLIC_PAYMENT_PROVIDER` со значением `stripe` и перезапустите публикацию.

Заказ отмечается «Оплачен» только после проверенного уведомления от Stripe.

---

## Частые проблемы

| Что видите | Причина и решение |
|-----------|--------------------|
| `syntax error at or near "supabase"` в SQL Editor | Вставлено **название** файла вместо его содержимого. Откройте файл на GitHub → **Raw** → Ctrl+A, Ctrl+C → вставьте в SQL Editor |
| `relation "…" does not exist` со странным словом (`chest`, `pocket`…) | Текст SQL испорчен при копировании: выключите автоперевод браузера и запускайте маленькие части из `supabase/setup/` по порядку |
| Вместо сайта текст README | В Settings → Pages выбрано «Deploy from a branch». Выберите **GitHub Actions** |
| 404 «There isn't a GitHub Pages site here» | Pages не включён или публикация ещё не завершилась — см. шаг 6 |
| Полоса «Демо-режим» не исчезает | Переменные из шага 5 не заданы или сайт не пересобран после их добавления |
| В админке «Нет доступа» | Не выполнен запрос из шага 7.3 |
| «Неверный email или пароль» | Неверный пароль, или пользователь создан без **Auto Confirm User** |
| Новый товар открывается с задержкой | Страница товара для поисковиков создаётся при ночной пересборке; сам товар доступен сразу |
