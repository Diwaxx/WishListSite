"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, ChevronDown, Gift, Heart, Link2, Menu, Plus, Search, Send, Sparkles, Trash2, X } from "lucide-react";

type Wish = { id: string; title: string; details: string | null; url: string | null };
type Wishlist = { id: string; name: string; note: string | null; createdAt: number; wishes: Wish[] };
type DraftWish = { title: string; details: string; url: string };
const emptyWish = (): DraftWish => ({ title: "", details: "", url: "" });
const apiUrl = () => window.location.hostname.endsWith("github.io")
  ? "https://new-year-wishes-company-2027.gitdiwax.chatgpt.site/api/wishlists"
  : "/api/wishlists";
const primarySite = "https://new-year-wishes-company-2027.gitdiwax.chatgpt.site";

export default function Home() {
  const [lists, setLists] = useState<Wishlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(false);
  const [menu, setMenu] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [draftWishes, setDraftWishes] = useState<DraftWish[]>([emptyWish()]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");

  async function deleteList(list: Wishlist) {
    if (!window.confirm(`Удалить вишлист «${list.name}» и все желания в нём? Восстановить его не получится.`)) return;
    setDeletingId(list.id); setDeleteError("");
    try {
      const response = await fetch(`${apiUrl()}?id=${encodeURIComponent(list.id)}`, { method: "DELETE" });
      if (!response.ok && response.status !== 404) throw new Error();
      setLists((current) => current.filter((item) => item.id !== list.id));
      setOpenId((current) => current === list.id ? null : current);
    } catch { setDeleteError("Не удалось удалить вишлист. Проверьте соединение и попробуйте ещё раз."); }
    finally { setDeletingId(null); }
  }

  async function loadLists() {
    setLoadError("");
    try {
      const response = await fetch(apiUrl(), { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data = await response.json() as { lists: Wishlist[] };
      setLists(data.lists);
    } catch { setLoadError("Письма пока не загрузились. Попробуйте обновить страницу."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void loadLists(); }, []);
  useEffect(() => {
    if (!modal) return;
    const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setModal(false); };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [modal]);

  const filtered = useMemo(() => lists.filter((list) =>
    `${list.name} ${list.note ?? ""} ${list.wishes.map((wish) => wish.title).join(" ")}`.toLocaleLowerCase("ru").includes(query.toLocaleLowerCase("ru").trim())
  ), [lists, query]);
  const wishCount = lists.reduce((sum, list) => sum + list.wishes.length, 0);

  function updateWish(index: number, field: keyof DraftWish, value: string) {
    setDraftWishes((current) => current.map((wish, i) => i === index ? { ...wish, [field]: value } : wish));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError("");
    const wishes = draftWishes.filter((wish) => wish.title.trim());
    if (!name.trim() || wishes.length === 0) { setFormError("Напишите имя и хотя бы одно желание."); return; }
    if (wishes.some((wish) => wish.url.trim() && !/^https?:\/\//i.test(wish.url.trim()))) {
      setFormError("Ссылка должна начинаться с https:// или http://."); return;
    }
    setSaving(true);
    try {
      const response = await fetch(apiUrl(), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, note, wishes }),
      });
      const data = await response.json() as { id?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Не удалось сохранить письмо.");
      setModal(false); setName(""); setNote(""); setDraftWishes([emptyWish()]);
      setOpenId(data.id ?? null); setQuery("");
      await loadLists();
      setTimeout(() => document.getElementById(`list-${data.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
    } catch (error) { setFormError(error instanceof Error ? error.message : "Не удалось сохранить письмо."); }
    finally { setSaving(false); }
  }

  async function copyLink(id: string) {
    const url = `${location.origin}${location.pathname}#list-${id}`;
    try { await navigator.clipboard.writeText(url); setCopiedId(id); setTimeout(() => setCopiedId(null), 2200); }
    catch { location.hash = `list-${id}`; }
  }

  return (
    <main>
      <div className="winter-sky" aria-hidden="true"><div className="starfield" /><div className="moon" /><div className="hill hill-back" /><div className="hill hill-front" /><div className="pine pine-one">♠</div><div className="pine pine-two">♠</div><div className="pine pine-three">♠</div></div>
      <header className="site-header shell">
        <a className="brand" href="#top" aria-label="Wishlist Arena, наверх"><span className="brand-icon"><Gift size={23} strokeWidth={1.8} /></span><span>WISHLIST<span className="brand-accent">ARENA // NEW YEAR</span></span></a>
        <nav className={menu ? "nav nav-open" : "nav"} aria-label="Основная навигация">
          <a href="#how" onClick={() => setMenu(false)}>Как это работает</a>
          <a href="#wishlists" onClick={() => setMenu(false)}>Все вишлисты</a>
          <button type="button" className="nav-create" onClick={() => { setModal(true); setMenu(false); }}>Написать письмо <Plus size={17} /></button>
        </nav>
        <button className="menu-button" type="button" aria-label="Открыть меню" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
      </header>

      <section className="hero shell" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14} /> VALORANT × CS2 · NEW YEAR EVENT</div>
          <h1>Собери свой<br /><em>вишлист.</em><br />Выиграй праздник.</h1>
          <p>Залетай в новогоднее лобби: добавь желания под своим ником и посмотри, о каких подарках мечтает твоя команда.</p>
          <div className="hero-actions"><button className="button button-primary" type="button" onClick={() => setModal(true)}><Plus size={19} /> Создать вишлист</button><a className="button button-ghost" href="#wishlists">Смотреть команду <ArrowUpRight size={18} /></a></div>
          <div className="hero-proof"><span className="proof-icons"><span>✦</span><span>❄</span><span>♥</span></span><span>Открытые списки для всей команды<br />и праздничные идеи для подарков</span></div>
        </div>
        <div className="hero-art arena-art" aria-label="Новогоднее игровое лобби в аниме стиле" role="img">
          <span className="arena-ring"/><span className="arena-crosshair">✳</span><span className="arena-year">2027</span>
          <div className="agent agent-one"><span className="agent-hair"/><span className="agent-face"/><span className="agent-body"/><span className="agent-name">JETT / VALORANT</span></div>
          <div className="agent agent-two"><span className="agent-hair"/><span className="agent-face"/><span className="agent-body"/><span className="agent-name">CT / CS2</span></div>
          <div className="agent agent-three"><span className="agent-hair"/><span className="agent-face"/><span className="agent-body"/><span className="agent-name">PHOENIX / VALORANT</span></div>
          <span className="arena-sticker">GG · С НОВЫМ ГОДОМ</span><span className="art-caption">your squad, your wishes</span>
        </div>
      </section>

      <section className="steps-wrap" id="how"><div className="shell steps"><div className="step"><span className="step-icon">✎</span><div><h3>Создай профиль</h3><p>Добавь своё имя, желания и ссылки на подарки.</p></div></div><span className="step-divider" /><div className="step"><span className="step-icon">✧</span><div><h3>Покажи команде</h3><p>Все вишлисты видны каждому, кто заходит на сайт.</p></div></div><span className="step-divider" /><div className="step"><span className="step-icon">♥</span><div><h3>Сделай подарок</h3><p>Выбери идею из списка и устрой маленькое чудо.</p></div></div></div></section>

      <section className="wishlists-section shell" id="wishlists">
        <div className="section-heading"><div><div className="section-kicker">✦ SQUAD WISHLISTS ✦</div><h2>Вишлисты команды</h2><p>Смотри желания друзей по Valorant и CS2. Идеальный подарок уже ждёт тебя в лобби.</p></div><div className="section-count"><strong>{lists.length}</strong><span>игроков<br />в лобби</span></div></div>
        <div className="list-toolbar"><label className="search-box"><Search size={20} /><span className="sr-only">Поиск по имени или желанию</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Найти имя или желание..." /></label><span className="wishes-total"><Heart size={16} /> {wishCount} желаний</span></div>
        {deleteError && <div className="message error-message" role="alert">{deleteError}</div>}
        {loadError && <div className="message error-message" role="alert">{loadError} <button type="button" onClick={() => { setLoading(true); void loadLists(); }}>Повторить</button> <a href={primarySite} target="_blank" rel="noopener noreferrer">Открыть общие вишлисты</a></div>}
        {loading ? <div className="empty-state"><span className="empty-icon">✦</span><p>Открываем письма...</p></div> : filtered.length ? <div className="cards-grid">{filtered.map((list, index) => <article className="wishlist-card" id={`list-${list.id}`} key={list.id}>
          <div className="card-top"><div className={`avatar avatar-${index % 4}`}>{list.name.slice(0, 1).toLocaleUpperCase("ru")}</div><span className="card-label">НОВОГОДНИЙ ВИШЛИСТ</span><span className="card-spark">✳</span></div>
          <h3>{list.name}</h3><p className="card-note">{list.note || "Мои новогодние желания ✨"}</p>
          <div className="card-wish-preview"><Gift size={18} /><span>{list.wishes.length} {list.wishes.length === 1 ? "желание" : list.wishes.length < 5 ? "желания" : "желаний"}</span><span className="preview-dot">·</span><span>{list.wishes[0]?.title}</span></div>
          <div className="card-footer"><button type="button" onClick={() => setOpenId(openId === list.id ? null : list.id)} aria-expanded={openId === list.id}>Смотреть желания <ChevronDown className={openId === list.id ? "rotated" : ""} size={18} /></button><button type="button" className="share-button" onClick={() => void copyLink(list.id)} aria-label={`Скопировать ссылку на вишлист ${list.name}`}>{copiedId === list.id ? <Check size={18} /> : <Link2 size={18} />}</button></div>
          <button type="button" className="delete-list" disabled={deletingId !== null} onClick={() => void deleteList(list)} aria-label={`Удалить вишлист ${list.name}`}><Trash2 size={16} /> {deletingId === list.id ? "Удаляем..." : "Удалить вишлист"}</button>
          {openId === list.id && <div className="wish-details">{list.wishes.map((wish) => <div className="wish-row" key={wish.id}><span className="wish-bullet">✦</span><div><strong>{wish.title}</strong>{wish.details && <p>{wish.details}</p>}{wish.url && <a href={wish.url} target="_blank" rel="noopener noreferrer">Ссылка на подарок <ArrowUpRight size={14} /></a>}</div></div>)}</div>}
        </article>)}</div> : <div className="empty-state"><span className="empty-icon">✉</span><h3>{query ? "Таких писем пока нет" : "Лобби ждёт первый вишлист"}</h3><p>{query ? "Попробуй другое имя или желание." : "Заходи первым и расскажи команде о своих желаниях."}</p>{!query && <button className="button button-primary" type="button" onClick={() => setModal(true)}>Создать первый вишлист</button>}</div>}
      </section>

      <footer className="footer"><div className="shell footer-inner"><span className="footer-brand">✳ WISHLIST ARENA</span><span>GG и с Новым годом ♥</span><a href="#top">Наверх ↑</a></div></footer>

      {modal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(false); }}><div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" type="button" aria-label="Закрыть" onClick={() => setModal(false)}><X size={22} /></button><div className="modal-kicker">✦ НОВЫЙ ВИШЛИСТ</div><h2 id="modal-title">О чём ты мечтаешь?</h2><p className="modal-intro">Укажи свой ник и добавь желания. Список увидит вся команда.</p><form onSubmit={(event) => void submit(event)}><label className="field-label" htmlFor="name">Твоё имя <span>*</span></label><input id="name" className="field" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} placeholder="Например, Аня" required autoFocus /><label className="field-label" htmlFor="note">Пара слов о себе или о празднике</label><textarea id="note" className="field textarea" value={note} onChange={(event) => setNote(event.target.value)} maxLength={240} placeholder="Необязательно, но очень мило..." rows={2} /><div className="form-divider"><span>МОИ ЖЕЛАНИЯ</span></div>{draftWishes.map((wish, index) => <div className="wish-form" key={index}><div className="wish-form-head"><strong>Желание {index + 1}</strong>{draftWishes.length > 1 && <button type="button" aria-label={`Удалить желание ${index + 1}`} onClick={() => setDraftWishes((current) => current.filter((_, i) => i !== index))}><Trash2 size={17} /></button>}</div><input className="field" value={wish.title} onChange={(event) => updateWish(index, "title", event.target.value)} maxLength={120} placeholder="Что хочется получить? *" aria-label={`Название желания ${index + 1}`} required={index === 0} /><input className="field" value={wish.details} onChange={(event) => updateWish(index, "details", event.target.value)} maxLength={350} placeholder="Размер, цвет, детали (необязательно)" aria-label={`Описание желания ${index + 1}`} /><input className="field" value={wish.url} onChange={(event) => updateWish(index, "url", event.target.value)} maxLength={500} placeholder="Ссылка на подарок (необязательно)" aria-label={`Ссылка на желание ${index + 1}`} /></div>)}{draftWishes.length < 20 && <button className="add-wish" type="button" onClick={() => setDraftWishes((current) => [...current, emptyWish()])}><Plus size={18} /> Добавить ещё желание</button>}{formError && <div className="form-error" role="alert">{formError} <a href={primarySite} target="_blank" rel="noopener noreferrer">Добавить на основном сайте</a></div>}<button className="button button-primary submit-button" type="submit" disabled={saving}><Send size={18} /> {saving ? "Отправляем письмо..." : "Опубликовать вишлист"}</button><p className="form-footnote">После публикации вишлист будет виден всем посетителям сайта.</p></form></div></div>}
    </main>
  );
}

