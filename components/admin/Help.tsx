"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { PageHeader } from "./ui";
import s from "@/styles/admin/admin.module.css";

/** Short owner's guide (Russian). The full one with screenshots is ADMIN_GUIDE.md. */
export function AdminHelp() {
  const { lang } = useI18n();
  return (
    <>
      <PageHeader title={lang === "en" ? "Help" : "Справка"} sub={lang === "en" ? "Short owner's guide (in Russian). Full version with screenshots: ADMIN_GUIDE.md" : "Коротко о главном. Полная инструкция со снимками экрана — файл ADMIN_GUIDE.md"} />
      <div className={s.help}>
        <section className={s.card}>
          <h2 className={s.h3}>Товары — <Link href="/admin/products/">открыть</Link></h2>
          <ol>
            <li><b>«+ Новый товар»</b> → бренд, категория, название, описание.</li>
            <li><b>«+ Загрузить фото»</b>: первое фото главное, второе показывается при наведении.</li>
            <li><b>Варианты:</b> цвета <code>Бежевый:#d9cdb8</code>, размеры <code>S, M, L, XL</code>, начальный остаток → «Сгенерировать варианты».</li>
            <li>Справа — цена и <b>«Опубликован»</b>. Затем <b>«Сохранить товар»</b>.</li>
          </ol>
          <p className={s.muted}>В списке товаров «Опубликован», COLLECTION и BESTSELLERS переключаются одним нажатием. Удалённый товар вернуть нельзя: на время лучше снять «Опубликован».</p>
        </section>

        <section className={s.card}>
          <h2 className={s.h3}>Остатки — <Link href="/admin/inventory/">открыть</Link></h2>
          <ul>
            <li>Измените число или нажмите −, +, +10, затем <b>«Сохранить изменения»</b>.</li>
            <li>Размер с остатком 0 на сайте зачёркнут, купить его нельзя.</li>
          </ul>
        </section>

        <section className={s.card}>
          <h2 className={s.h3}>Заказы — <Link href="/admin/orders/">открыть</Link></h2>
          <ol>
            <li>Покупатель нажал кнопку WhatsApp в корзине — появляется <b>заявка</b> на вкладке «Заявки из WhatsApp». Это ещё не заказ.</li>
            <li>Договоритесь в переписке о доставке и оплате, откройте заявку и нажмите <b>«Оформить как заказ»</b>: товар спишется со склада.</li>
            <li>Дальше: Собирается → Отправлен → Доставлен. Получили деньги — «Статус оплаты»: Оплачен.</li>
            <li><b>«Отменён»</b> возвращает списанный товар на склад. Деньги возвращайте сами.</li>
          </ol>
          <p className={s.muted}>Если заявка есть, а сообщения в WhatsApp нет, покупатель его не отправил. Нажмите «Отклонить заявку».</p>
        </section>

        <section className={s.card}>
          <h2 className={s.h3}>Видео, WhatsApp, контакты — <Link href="/admin/homepage/">открыть</Link></h2>
          <ul>
            <li>Видео: MP4 до 50 МБ, лучше до 8 МБ. Для телефона — отдельная вертикальная версия, постер — кадр из видео.</li>
            <li>Номер WhatsApp: сюда приходят заказы из корзины. Без номера кнопка заказа не работает.</li>
            <li>После изменений нажмите <b>«Сохранить»</b>.</li>
          </ul>
        </section>

        <section className={s.card}>
          <h2 className={s.h3}>Доступ для сотрудников</h2>
          <ol>
            <li>Аккаунт создаётся в Supabase: Authentication → Users → Add user → Create new user.</li>
            <li>Права выдаются там же, в SQL Editor. Готовый текст для вставки — в ADMIN_GUIDE.md, раздел 14. Там же написано, как права забрать.</li>
          </ol>
          <p className={s.muted}>Любой администратор видит телефоны покупателей и может менять цены и удалять товары. Давайте доступ только тем, кому доверяете.</p>
        </section>

        <section className={s.card}>
          <h2 className={s.h3}>Партнёры, коллекции, категории</h2>
          <ul>
            <li><Link href="/admin/partners/">Партнёры</Link>: название, логотип, сайт. Порядок — стрелками, «Активен» скрывает и показывает.</li>
            <li><Link href="/admin/collections/">Коллекции</Link>: отметьте товары галочками. На сайте их выбирают на вкладке COLLECTION.</li>
            <li><Link href="/admin/categories/">Категории</Link>: пункты фильтра «Категория». Русское и казахское название — кнопкой ✎.</li>
          </ul>
        </section>

        <section className={s.card}>
          <h2 className={s.h3}>Доступ</h2>
          <ul>
            <li>Забыли пароль — на странице входа введите email и нажмите «Забыли пароль?».</li>
            <li>Регистрации нет. Как добавить или убрать администратора — в файле <code>docs/SUPABASE_SETUP_RU.md</code>, шаг 7.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
