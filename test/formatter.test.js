import test from "node:test";
import assert from "node:assert/strict";
import { formatPlainText, formatTelegramPost } from "../src/formatter.js";

test("formatter preserves spacing and stays in a Telegram photo caption", () => {
  const events = [{
    source: "savona", title: "Мотор Сити", age: "18+", date: "2026-08-20", time: "", venue: "Кинотеатр «Савона»",
    address: "пр-т Строителей, 134", price: "билеты — на сайте", description: "Криминальный экшен о мести.",
    url: "https://kinoteatr-savona.ru/release/25801?date=2026-08-20", emoji: "🍿"
  }];
  const result = formatTelegramPost(events, { start: "2026-08-17", end: "2026-08-23" }, 1000);
  assert.equal(result.continuation, "");
  assert.match(formatPlainText(result.caption), /Четверг · 20 августа\n🎬 Премьера недели \| «Савона»\n🍿 «Мотор Сити» 18\+/);
  assert.match(formatPlainText(result.caption), /📞 \+7-949-499-97-48/);
  assert.ok(formatPlainText(result.caption).length <= 1000);
});

test("many events are grouped into one photo caption without a continuation", () => {
  const cinema = [
    ["Лунтик. Обратная Сторона Луны", "0+", "2026-08-27", "74 минут"],
    ["Алмаз Сердце Персии", "6+", "2026-08-27", "90 минут"],
    ["Чучело", "16+", "2026-08-27", "110 минут"],
    ["Чебурашка 2 (Акция Ночь Кино 2026)", "6+", "2026-08-29", "103 минут"],
    ["Буратино (Акция Ночь Кино 2026)", "6+", "2026-08-29", "102 минут"],
    ["Ангелы Ладоги (Акция Ночь Кино 2026)", "12+", "2026-08-29", "110 минут"],
    ["Малыш (Акция Ночь Кино 2026)", "16+", "2026-08-29", "113 минут"]
  ].map(([title, age, date, duration], index) => ({
    source: "savona", type: "Кинопремьера", title, age, date, time: "", duration,
    venue: "Кинотеатр «Савона»", address: "пр-т Строителей, 134", description: "",
    url: `https://kinoteatr-savona.ru/release/${index + 1}?date=${date}`, emoji: "🍿"
  }));
  const theatre = {
    source: "quicktickets", type: "Театр", title: "Летняя симфония", age: "12+", date: "2026-08-30", time: "17:00",
    venue: "Мариупольский русский драматический театр", address: "пл. Театральная, 1", description: "",
    url: "https://quicktickets.ru/mariupol-dramaticheskiy-teatr/s292", emoji: "🎼"
  };
  const result = formatTelegramPost([...cinema, theatre], { start: "2026-08-24", end: "2026-08-30" }, 1000);
  const plain = formatPlainText(result.caption);
  assert.equal(result.continuation, "");
  assert.equal(result.mode, "grouped-compact");
  assert.ok(plain.length <= 1000);
  for (const event of [...cinema, theatre]) assert.match(plain, new RegExp(event.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(plain, /🎬 Премьеры \| «Савона»/);
  assert.match(plain, /🎼 Концерт \| Мариупольский драмтеатр/);
  assert.ok(plain.indexOf("Малыш (Акция Ночь Кино 2026)") < plain.indexOf("📍 «Савона»:"));
  assert.ok(plain.indexOf("📍 «Савона»:") < plain.indexOf("Воскресенье · 30 августа"));
  assert.ok(plain.indexOf("Летняя симфония") < plain.indexOf("📍 Драмтеатр:"));
  assert.ok(plain.includes("📍 Драмтеатр: пл. Театральная, 1 · 📞 +7-949-629-91-79"));
  const single = formatTelegramPost([theatre], { start: "2026-08-24", end: "2026-08-30" });
  assert.ok(single.caption.includes("пл. Театральная, 1"));
});

test("inner quotation marks in a movie title are preserved", () => {
  const event = {
    source: "savona", type: "Кинопремьера", title: 'Алмаз "Сердце Персии"', age: "6+", date: "2026-08-27", time: "",
    venue: "Кинотеатр «Савона»", address: "пр-т Строителей, 134", description: "", duration: "90 минут",
    url: "https://kinoteatr-savona.ru/release/25598?date=2026-08-27", emoji: "🍿"
  };
  const result = formatTelegramPost([event], { start: "2026-08-24", end: "2026-08-30" }, 1000);
  assert.match(formatPlainText(result.caption), /«Алмаз "Сердце Персии"» 6\+/);
});
