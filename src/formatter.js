import { formatDay, formatRange } from "./dates.js";

export const escapeHtml = (value) => String(value || "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function shorten(value, max) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!max || text.length <= max) return text;
  const cut = text.slice(0, max - 1).replace(/\s+\S*$/, "");
  return `${cut}…`;
}

function lead(events) {
  const cinema = events.filter((e) => e.source === "savona").length;
  const theatre = events.filter((e) => e.source === "quicktickets").length;
  const city = events.filter((e) => e.source === "qtickets").length;
  const parts = [];
  if (cinema === 1) parts.push("новая премьера в «Савоне»");
  if (cinema > 1) parts.push("новые кинопремьеры в «Савоне»");
  if (theatre === 1) parts.push("спектакль на сцене драмтеатра");
  if (theatre > 1) parts.push("спектакли на сцене драмтеатра");
  if (city === 1) parts.push("яркое городское событие");
  if (city > 1) parts.push("концерты и городские события");
  if (!parts.length) return "Собрали актуальные события недели — выбирайте настроение и планируйте красивый выход.";
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} и ${parts.at(-1)}`;
  return `На этой неделе — ${list}. Выбирайте событие по настроению и сохраняйте афишу.`;
}

function stripOuterQuotes(value) {
  const text = String(value || "").trim();
  if ((text.startsWith("«") && text.endsWith("»")) || (text.startsWith('"') && text.endsWith('"'))) {
    return text.slice(1, -1);
  }
  return text;
}

function quotedTitle(event) {
  const raw = stripOuterQuotes(event.title);
  return event.source === "savona" ? `«${raw}»` : raw;
}

function linkTitle(event) {
  const label = `${quotedTitle(event)}${event.age ? ` ${event.age}` : ""}`;
  return `<a href="${escapeHtml(event.url)}"><b>${escapeHtml(label)}</b></a>`;
}

function compactLinkTitle(event, maxTitleLength = 0) {
  const raw = stripOuterQuotes(event.title);
  const title = maxTitleLength ? shorten(raw, maxTitleLength) : raw;
  const quoted = event.source === "savona" ? `«${title}»` : title;
  const label = `${quoted}${event.age ? ` ${event.age}` : ""}`;
  return `<a href="${escapeHtml(event.url)}"><b>${escapeHtml(label)}</b></a>`;
}

function sectionTitle(event) {
  if (event.source === "savona") {
    const special = /зв[её]здн|специальн|закрыт/i.test(event.type || "");
    return special ? "🎬 <b>Специальный показ | «Савона»</b>" : "🎬 <b>Премьера недели | «Савона»</b>";
  }
  if (event.source === "quicktickets") return "🎭 <b>Театр | Мариупольский драмтеатр</b>";
  if (/концерт|музык/i.test(event.type || "")) return "🎤 <b>Концерт недели</b>";
  return "✨ <b>Событие недели</b>";
}

function fallbackDescription(event) {
  if (event.source === "savona") return "Новая история на большом экране — для атмосферного вечера в кино.";
  if (event.source === "quicktickets") return "Живая сцена, актёрская игра и красивый повод провести вечер в театре.";
  if (/концерт|музык/i.test(event.type || "")) return "Живой звук и яркая атмосфера — для музыкального вечера в городе.";
  return "Хороший повод выбраться из дома, встретиться с близкими и наполнить неделю новыми впечатлениями.";
}

function phone(event) {
  if (event.source === "savona") return "+7-949-499-97-48";
  if (event.source === "quicktickets") return "+7-949-629-91-79";
  return "";
}

function ticketLine(event) {
  const label = event.source === "savona" ? "Расписание сеансов и билеты" : "Купить билет";
  return `🎟 <a href="${escapeHtml(event.url)}">${label}</a>`;
}

function eventBlock(event, descriptionLimit, richMeta) {
  const lines = [
    `<b>${escapeHtml(formatDay(event.date))}</b>`,
    sectionTitle(event),
    `${event.emoji} ${linkTitle(event)}`
  ];

  if (descriptionLimit > 0) {
    lines.push(escapeHtml(shorten(event.description || fallbackDescription(event), descriptionLimit)));
  }

  if (event.time) lines.push(`🕒 Начало — ${escapeHtml(event.time)}`);
  const place = [event.venue, event.address].filter(Boolean).join(", ");
  if (place) lines.push(`📍 ${escapeHtml(place)}`);
  if (richMeta && event.duration) lines.push(`⏱ Продолжительность — ${escapeHtml(event.duration)}`);
  if (richMeta && event.price && event.source !== "savona") lines.push(`💳 ${escapeHtml(event.price)}`);
  lines.push(ticketLine(event));
  const contact = phone(event);
  if (richMeta && contact) lines.push(`📞 ${contact}`);
  return lines.join("\n");
}

function visibleLength(html) {
  return html
    .replace(/<[^>]*>/g, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"').length;
}

function build(events, range, descriptionLimit, richMeta = true) {
  const header = `<b>Куда сходить в Мариуполе · ${escapeHtml(formatRange(range))} | Афиша</b>`;
  const footer = `Больше событий: <a href="https://t.me/gomrpl">@gomrpl</a>`;
  const blocks = events.map((event) => eventBlock(event, descriptionLimit, richMeta));
  return [header, lead(events), ...blocks, footer].join("\n\n");
}

function countLabel(count, forms) {
  const mod100 = count % 100;
  const mod10 = count % 10;
  const form = mod100 >= 11 && mod100 <= 14
    ? forms[2]
    : mod10 === 1
      ? forms[0]
      : mod10 >= 2 && mod10 <= 4
        ? forms[1]
        : forms[2];
  return `${count} ${form}`;
}

function compactLead(events) {
  const cinema = events.filter((event) => event.source === "savona").length;
  const theatre = events.filter((event) => event.source === "quicktickets").length;
  const city = events.filter((event) => event.source === "qtickets").length;
  const parts = [];
  if (cinema) parts.push(countLabel(cinema, ["киноновинка", "киноновинки", "киноновинок"]));
  if (theatre) parts.push(countLabel(theatre, ["событие в драмтеатре", "события в драмтеатре", "событий в драмтеатре"]));
  if (city) parts.push(countLabel(city, ["городское событие", "городских события", "городских событий"]));
  return `На этой неделе — ${parts.join(" и ")}. Сохраняйте афишу.`;
}

function compactLine(event, veryCompact) {
  const meta = [];
  if (event.time) meta.push(event.time);
  if (!veryCompact && event.duration) meta.push(event.duration.replace(/\s*минут(?:ы|а)?$/i, " мин"));
  if (!veryCompact && event.source === "qtickets" && event.venue) meta.push(shorten(event.venue, 30));
  const suffix = meta.length ? ` · ${escapeHtml(meta.join(" · "))}` : "";
  return `${event.emoji} ${compactLinkTitle(event, veryCompact ? 48 : 0)}${suffix}`;
}

function groupedDayBlock(dayEvents, veryCompact, detailsAfterSource = new Set()) {
  const lines = [`<b>${escapeHtml(formatDay(dayEvents[0].date))}</b>`];
  const groups = [
    ["savona", "🎬 <b>Премьеры | «Савона»</b>"],
    ["quicktickets", "🎭 <b>Театр | Мариупольский драмтеатр</b>"],
    ["qtickets", "✨ <b>События города</b>"]
  ];
  for (const [source, heading] of groups) {
    const sourceEvents = dayEvents.filter((event) => event.source === source);
    if (!sourceEvents.length) continue;
    const isConcert = source === "quicktickets" && sourceEvents.some((event) => /концерт|симфон|оркестр|музык/i.test(`${event.type} ${event.title}`));
    const sourceHeading = isConcert ? "🎼 <b>Концерт | Мариупольский драмтеатр</b>" : heading;
    if (!veryCompact) lines.push(sourceHeading);
    lines.push(...sourceEvents.map((event) => compactLine(event, veryCompact)));
    if (!veryCompact && detailsAfterSource.has(source)) {
      if (source === "savona") lines.push("📍 «Савона»: пр-т Строителей, 134 · 📞 +7-949-499-97-48");
      if (source === "quicktickets") lines.push(`📍 Драмтеатр: ${escapeHtml(sourceEvents.at(-1).address)} · 📞 +7-949-629-91-79`);
    }
  }
  return lines.join("\n");
}

function buildGroupedCompact(events, range, veryCompact = false) {
  const byDate = new Map();
  for (const event of events) {
    if (!byDate.has(event.date)) byDate.set(event.date, []);
    byDate.get(event.date).push(event);
  }

  const lastDateBySource = new Map();
  for (const event of events) lastDateBySource.set(event.source, event.date);
  const header = `<b>Куда сходить в Мариуполе · ${escapeHtml(formatRange(range))} | Афиша</b>`;
  const blocks = [...byDate.entries()].map(([date, dayEvents]) => {
    const detailsAfterSource = new Set(
      ["savona", "quicktickets"].filter((source) => lastDateBySource.get(source) === date)
    );
    return groupedDayBlock(dayEvents, veryCompact, detailsAfterSource);
  });
  const footer = `Больше событий: <a href="https://t.me/gomrpl">@gomrpl</a>`;
  return [header, veryCompact ? "" : compactLead(events), ...blocks, footer]
    .filter(Boolean)
    .join("\n\n");
}

export function formatTelegramPost(events, range, captionLimit = 1000) {
  const startingLimit = events.length === 1 ? 380 : events.length === 2 ? 190 : 105;
  const variants = [
    { descriptionLimit: startingLimit, richMeta: true, mode: "editorial" },
    { descriptionLimit: Math.min(90, startingLimit), richMeta: true, mode: "editorial-short" },
    { descriptionLimit: 0, richMeta: true, mode: "compact" },
    { descriptionLimit: 0, richMeta: false, mode: "compact-short" }
  ];

  for (const variant of variants) {
    const caption = build(events, range, variant.descriptionLimit, variant.richMeta);
    if (visibleLength(caption) <= captionLimit) return { caption, continuation: "", mode: variant.mode };
  }

  const grouped = buildGroupedCompact(events, range);
  if (visibleLength(grouped) <= captionLimit) {
    return { caption: grouped, continuation: "", mode: "grouped-compact" };
  }

  const ultraCompact = buildGroupedCompact(events, range, true);
  if (visibleLength(ultraCompact) <= captionLimit) {
    return { caption: ultraCompact, continuation: "", mode: "grouped-ultra-compact" };
  }

  throw new Error(`Даже компактная афиша не помещается в подпись Telegram (${visibleLength(ultraCompact)}/${captionLimit} символов)`);
}

export function formatPlainText(html) {
  return html
    .replace(/<a [^>]*>(.*?)<\/a>/g, "$1")
    .replace(/<\/?b>/g, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"');
}
