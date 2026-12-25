// NFD, ı harfini dönüştürmez.
function sadelestir(metin) {
  return String(metin)
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const aramaEkBilgileri = typeof ARAMA_EK_BILGILERI !== "undefined" ? ARAMA_EK_BILGILERI
  : typeof module !== "undefined" && typeof require === "function" ? require("./aramabilgileri.js") : {};
const aramaKarakterleri = typeof KARAKTER_ADLARI !== "undefined" ? KARAKTER_ADLARI
  : typeof module !== "undefined" && typeof require === "function" ? require("./karakterler.js") : {};

function aramaEkBilgisi(yapim) {
  const kayit = aramaEkBilgileri[yapim.imdbId || yapim.id];
  return Array.isArray(kayit) && kayit[0] === yapim.yil ? { konu: kayit[1], kaynak: kayit[2] } : null;
}

function karakterAdiylaAra(yapimlar, sorgu) {
  const ad = sadelestir(sorgu).replace(/^(?:karakteri? |karakter adi )/, "")
    .replace(/\s+(?:karakteri|karakter|hangi yapimda|hangi filmde|hangi dizide|hangi|gecen)$/, "");
  if (!Object.hasOwn(aramaKarakterleri, ad)) return [];
  const idler = new Set(aramaKarakterleri[ad]);
  return yapimlar.filter((yapim) => idler.has(yapim.id)).map((yapim) => ({ yapim, uzaklik: 0 }));
}

function yapiminAdlari(yapim) {
  return [yapim.baslik, yapim.turkceBaslik, yapim.orijinalBaslik, ...(yapim.digerAdlar || [])].filter(Boolean);
}

const ARAMA_TURLERI = ["Dram", "Suç", "Gerilim", "Macera", "Bilim Kurgu", "Fantastik", "Romantik",
  "Aksiyon", "Gizem", "Western", "Biyografi", "Komedi", "Savaş", "Korku", "Tarih", "Animasyon",
  "Aile", "Müzik", "Spor", "Müzikal", "Belgesel"];

function kosullaraUyuyorMu(yapim, kosullar) {
  return !kosullar.celiski && (!kosullar.tip || kosullar.tip === "hepsi" || yapim.tip === kosullar.tip)
    && (kosullar.enErkenYil == null || yapim.yil >= kosullar.enErkenYil)
    && (kosullar.enGecYil == null || yapim.yil <= kosullar.enGecYil)
    && (kosullar.enDusukPuan == null || yapim.imdb >= kosullar.enDusukPuan)
    && (kosullar.enYuksekPuan == null || yapim.imdb <= kosullar.enYuksekPuan)
    && (kosullar.turler || []).every((tur) => yapim.turler.includes(tur))
    && (kosullar.turGruplari || []).every((grup) => grup.some((tur) => yapim.turler.includes(tur)))
    && (kosullar.etiketler || []).every((etiket) => yapim.etiketler.includes(etiket))
    && (kosullar.haricTurler || []).every((tur) => !yapim.turler.includes(tur))
    && (kosullar.haricEtiketler || []).every((etiket) => !yapim.etiketler.includes(etiket));
}

function sorguNiyetiniCoz(metin) {
  // Sayı aralıklarını ayırana kadar nokta, virgül ve kısa çizgiyi koru.
  let kalan = String(metin).toLocaleLowerCase("tr-TR").replace(/ı/g, "i")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[–—]/g, "-");
  const kosullar = { turler: [], turGruplari: [], etiketler: [], haricTurler: [], haricEtiketler: [] };
  let kosulVar = false;
  const ayir = (desen, islem) => {
    kalan = kalan.replace(desen, (...eslesme) => {
      islem(...eslesme.slice(1, -2));
      kosulVar = true;
      return " ";
    });
  };
  const yilAlt = (deger) => { kosullar.enErkenYil = Math.max(kosullar.enErkenYil ?? 0, deger); };
  const yilUst = (deger) => { kosullar.enGecYil = Math.min(kosullar.enGecYil ?? Infinity, deger); };
  const puanAlt = (deger) => { kosullar.enDusukPuan = Math.max(kosullar.enDusukPuan ?? 0, deger); };
  const puanUst = (deger) => { kosullar.enYuksekPuan = Math.min(kosullar.enYuksekPuan ?? 10, deger); };
  const sayi = (deger) => Number(deger.replace(",", "."));
  ayir(/\b(18\d\d|19\d\d|20\d\d)\s*(?:[-/]|ile|ve)\s*(18\d\d|19\d\d|20\d\d)(?:\s+(?:arasi|arasinda|araliginda))?\b/g,
    (ilk, son) => { yilAlt(+ilk); yilUst(+son); });
  ayir(/\b((?:18|19|20)\d0)\s*['’]?(?:li|lu)\s+yillar(?:da|in)?\b/g,
    (yil) => { yilAlt(+yil); yilUst(+yil + 9); });
  ayir(/\b((?:18|19|20)\d0)\s*['’]?(?:ler|lar)(?:da|in)?\b/g,
    (yil) => { yilAlt(+yil); yilUst(+yil + 9); });
  ayir(/\b(18\d\d|19\d\d|20\d\d)\s*(?:['’]?(?:den|dan|ten|tan))?\s*(sonrasi|sonra|on yili|ve sonrasi|oncesi|once|ve oncesi|yapimi|yilinda)\b/g,
    (yil, yon) => {
      if (yon === "yapimi" || yon === "yilinda") { yilAlt(+yil); yilUst(+yil); }
      else if (yon.includes("once")) yilUst(+yil - (yon.startsWith("ve") ? 0 : 1));
      else yilAlt(+yil + (yon.startsWith("ve") ? 0 : 1));
    });
  function puanKosulu(puan, yon) {
    const deger = sayi(puan);
    const yonMetni = yon || "en az";
    const esitDahil = yonMetni.startsWith("ve") || ["en az", "en cok", ">=", "<=", "="].includes(yonMetni);
    if (yonMetni === "=") { puanAlt(deger); puanUst(deger); }
    else if (/^(?:<|en cok)|alt|dusuk/.test(yonMetni)) puanUst(deger - (esitDahil ? 0 : 0.000001));
    else puanAlt(deger + (esitDahil ? 0 : 0.000001));
  }
  ayir(/\b(?:imdb(?:\s+puani)?|puan(?:i)?)\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:[-–]|ile)\s*(\d{1,2}(?:[.,]\d+)?)(?:\s+(?:arasi|arasinda|araliginda))?\b/g,
    (ilk, son) => { puanAlt(sayi(ilk)); puanUst(sayi(son)); });
  ayir(/\b(?:imdb(?:\s+puani)?|puan(?:i)?)\s*(>=|<=|>|<|=|en az|en cok)\s*(\d{1,2}(?:[.,]\d+)?)\b/g,
    (yon, puan) => puanKosulu(puan, yon));
  ayir(/\b(?:en az|minimum|min)\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:imdb(?:\s+puani)?|puan)\b/g, (puan) => puanAlt(sayi(puan)));
  ayir(/\b(?:en cok|maksimum|max)\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:imdb(?:\s+puani)?|puan)\b/g, (puan) => puanUst(sayi(puan)));
  const puanBelirtildi = /\b(?:imdb|puani)\b/.test(kalan) || kosullar.enDusukPuan != null || kosullar.enYuksekPuan != null;
  ayir(/\b(?:imdb(?:\s+puani)?|puan(?:i)?)\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:['’]?(?:in|un|den|dan|ten|tan))?\s*(ve\s+uzeri|ve\s+ustu|ve\s+alti|uzerinde|uzeri|ustunde|ustu|alti|altinda|dusuk|en az|en cok)?\b/g,
    (puan, yon) => {
      puanKosulu(puan, yon);
    });
  if (puanBelirtildi) {
    ayir(/\b(\d{1,2}(?:[.,]\d+)?)\s+(ve\s+uzeri|ve\s+alti|uzeri|alti|uzerinde|altinda)\b/g,
      (puan, yon) => puanKosulu(puan, yon));
  }
  ayir(/\bmini\s+dizi(?:ler(?:i)?)?\b/g, () => { kosullar.etiketler.push("mini dizi"); kosullar.tip = "dizi"; });
  const etiketEsleri = [["türk yapımı", "turk yapimi|yerli"], ["anime", "anime"], ["kore yapımı", "kore yapimi"],
    ["japon yapımı", "japon yapimi"], ["ingiliz yapımı", "ingiliz yapimi"], ["ispanyol yapımı", "ispanyol yapimi"],
    ["fransız yapımı", "fransiz yapimi"], ["alman yapımı", "alman yapimi"], ["hint yapımı", "hint yapimi"],
    ["aile dostu", "aile dostu|ailece izlenebilecek"], ["psikolojik", "psikolojik"],
    ["karanlık", "karanlik atmosferli|karanlik atmosfer"], ["kafa dağıtmalık", "kafa dagitmalik"],
    ["ağlatan", "aglatan"], ["iç ısıtan", "ic isitan"], ["ters köşe", "ters kose"],
    ["hızlı tempo", "hizli tempo"], ["yavaş tempo", "yavas tempo"]];
  // “Film projesi” ve “dizi oyuncusu” tip filtresi sayılmaz.
  const konuBaglami = "(?!\\s+(?:cek[a-z]*|proj[a-z]*|yapim[a-z]*|yapmak|yapmaya|oyunc[a-z]*|yonetmen[a-z]*|senaryo[a-z]*|seti[a-z]*)\\b)";
  const filmTipDeseni = "\\b(?:filmler(?:i)?|film" + konuBaglami + ")\\b";
  const diziTipDeseni = "\\b(?:diziler(?:i)?|dizi" + konuBaglami + ")\\b";
  const kesifTipDeseni = new RegExp(filmTipDeseni + "|" + diziTipDeseni);
  for (const [etiket, ifadeler] of etiketEsleri) {
    // Hikâyedeki ülke ve kişi adlarını filtreye çevirme.
    if (kesifTipDeseni.test(kalan) || /\b(?:oner|turunde)\b/.test(kalan) || kosulVar) {
      ayir(new RegExp("\\b(?:" + ifadeler + ")\\s+(?:olmayan|olmasin|icermeyen|haric|degil|istemiyorum)\\b|(?:^|\\s)-(?:" + ifadeler + ")\\b", "g"),
        () => kosullar.haricEtiketler.push(etiket));
      ayir(new RegExp("\\b(?:" + ifadeler + ")\\b", "g"), () => kosullar.etiketler.push(etiket));
    }
  }
  const filmler = new RegExp(filmTipDeseni).test(kalan);
  const diziler = new RegExp(diziTipDeseni).test(kalan);
  const kesifMi = filmler || diziler || kosulVar || /\b(?:oner|turunde|olmayan|olmasin|haric)\b/.test(kalan);
  if (kesifMi) {
    if (filmler && diziler) { kosullar.tip = "hepsi"; kosulVar = true; }
    else if (filmler || diziler) {
      if (kosullar.tip === "dizi" && filmler) kosullar.celiski = true;
      kosullar.tip = filmler ? "film" : "dizi"; kosulVar = true;
    }
    kalan = kalan.replace(new RegExp(filmTipDeseni + "|" + diziTipDeseni + "|\\b(?:turunde|turleri|oner(?:ir|isi)?|izlenebilecek|izleyebilecegim|kisa surede bitirebilecegim|vizyona giren|cikan|puan(?:i)? olan|puan(?:i)?)\\b", "g"), " ");
    const turDeseniniAl = (tur) => {
      const sade = sadelestir(tur);
      if (sade === "bilim kurgu") return "bilim ?kurgu";
      if (sade === "tarih") return "tarih(?:i)?";
      return sade;
    };
    const turDesenleri = ARAMA_TURLERI.map(turDeseniniAl);
    const turDeseni = "(?:" + turDesenleri.join("|") + ")";
    ayir(new RegExp("\\b(" + turDeseni + "(?:\\s+veya\\s+" + turDeseni + ")+)\\b", "g"),
      (ifade) => kosullar.turGruplari.push(ifade.split(/\s+veya\s+/).map((ad) =>
        ARAMA_TURLERI.find((tur) => new RegExp("^" + turDeseniniAl(tur) + "$").test(ad)))));
    for (const tur of ARAMA_TURLERI) {
      const desen = turDeseniniAl(tur);
      ayir(new RegExp("\\b" + desen + "\\s+(?:olmayan|olmasin|icermeyen|haric|degil|istemiyorum)\\b|(?:^|\\s)-" + desen + "\\b", "g"),
        () => {
          kosullar.haricTurler.push(tur);
          if (tur === "Romantik") kosullar.haricEtiketler.push("romantik");
        });
      ayir(new RegExp("\\b" + desen + "\\b", "g"), () => kosullar.turler.push(tur));
    }
  }
  return { metin: kosulVar ? kalan.trim() : String(metin).trim(), kosullar, kosulVar };
}

function adUzakligi(a, b, sinir) {
  if (Math.abs(a.length - b.length) > sinir) return sinir + 1;
  let onceki = Array.from({ length: b.length + 1 }, (_, i) => i);
  let ikiOnceki = null;
  for (let i = 1; i <= a.length; i++) {
    const satir = [i];
    let enKucuk = i;
    for (let j = 1; j <= b.length; j++) {
      let deger = Math.min(satir[j - 1] + 1, onceki[j] + 1, onceki[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (ikiOnceki && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) deger = Math.min(deger, ikiOnceki[j - 2] + 1);
      satir.push(deger);
      enKucuk = Math.min(enKucuk, deger);
    }
    if (enKucuk > sinir) return sinir + 1;
    ikiOnceki = onceki;
    onceki = satir;
  }
  return onceki[b.length];
}

const adOnbellegi = new WeakMap();
const adVaryasyonOnbellegi = new WeakMap();
const AD_BAGLACLARI = new Set(["a", "an", "the", "of", "and", "in", "to"]);
const AD_ESANLAMLARI = new Map([["yasam", "hayat"], ["hayat", "yasam"], ["gizli", "sirli"], ["sirli", "gizli"],
  ["kara", "siyah"], ["siyah", "kara"], ["ak", "beyaz"], ["beyaz", "ak"]]);

function adinOzcasi(ad) {
  return sadelestir(ad).replace(/\bepisode\s+(?:[ivxlcdm]+|\d+)\b/g, " ")
    .split(" ").filter((kelime) => kelime && !AD_BAGLACLARI.has(kelime)).join(" ");
}

function adVaryasyonlari(yapim) {
  if (!adVaryasyonOnbellegi.has(yapim)) {
    const adlar = new Set();
    for (const ad of yapiminAdlari(yapim)) {
      adlar.add(adinOzcasi(ad));
      const parcalar = ad.split(/:\s+|\s+[-–—]\s+/);
      if (parcalar.length > 1) {
        const alt = adinOzcasi(parcalar.at(-1));
        if (alt.length >= 9 && alt.split(" ").length >= 2) adlar.add(alt);
      }
    }
    adVaryasyonOnbellegi.set(yapim, [...adlar].filter(Boolean));
  }
  return adVaryasyonOnbellegi.get(yapim);
}

function sadeAdlar(yapim) {
  if (!adOnbellegi.has(yapim)) adOnbellegi.set(yapim, [...new Set(yapiminAdlari(yapim).map(sadelestir).filter(Boolean))]);
  return adOnbellegi.get(yapim);
}

function adlaEslesenler(yapimlar, sorgu, bulanik = true) {
  const sade = sadelestir(sorgu);
  if (sade.length < 2 || sade.length > 90) return [];
  const tam = yapimlar.filter((yapim) => sadeAdlar(yapim).includes(sade));
  if (tam.length) return tam.map((yapim) => ({ yapim, uzaklik: 0 }));
  const yilEkli = sade.match(/^(.+) ((?:18|19|20)\d{2})$/);
  if (yilEkli) {
    const adlar = adlaEslesenler(yapimlar.filter((yapim) => yapim.yil === Number(yilEkli[2])), yilEkli[1], bulanik);
    if (adlar.length) return adlar;
  }
  if (!bulanik || sade.length < 5 || sade.split(" ").length > 14) return [];
  // Diğer kelimeler aynıysa eş anlamlı sözcük, yazım benzerliğinden önce gelir.
  const kelimeler = sade.split(" ");
  if (kelimeler.length >= 2) {
    const alternatifler = kelimeler.flatMap((kelime, i) => AD_ESANLAMLARI.has(kelime)
      ? [kelimeler.map((k, j) => i === j ? AD_ESANLAMLARI.get(kelime) : k).join(" ")] : []);
    const anlamdaslar = yapimlar.filter((yapim) => sadeAdlar(yapim).some((ad) => alternatifler.includes(ad)));
    if (anlamdaslar.length) return anlamdaslar.map((yapim) => ({ yapim, uzaklik: 1 }));
  }
  const sinir = sade.length < 14 ? 1 : 2;
  const adKelimeleri = sade.split(" ").filter((kelime) => kelime.length >= 4 && !["the", "with", "from"].includes(kelime));
  const ozAd = adinOzcasi(sade);
  const adaylar = [];
  for (const yapim of yapimlar) {
    let uzaklik = Infinity;
    for (const ad of sadeAdlar(yapim)) {
      const baslangicUyumu = sade.length >= 7 && Math.min(ad.length, sade.length) >= 5
        && (ad.startsWith(sade) || sade.startsWith(ad));
      const ortakKelime = sade.length >= 10 && adKelimeleri.some((kelime) => ad.split(" ").includes(kelime));
      const tekSozcuk = !sade.includes(" ") && !ad.includes(" ") && sade.length >= 8 && ad.length >= 7
        && ad[0] === sade[0] && ad.at(-1) === sade.at(-1);
      const izin = baslangicUyumu || ortakKelime || tekSozcuk ? 2 : sinir;
      if (Math.abs(ad.length - sade.length) > izin) continue;
      const deger = adUzakligi(sade, ad, izin);
      if (deger <= izin) uzaklik = Math.min(uzaklik, deger);
    }
    if (ozAd.length >= 7 && ozAd.includes(" ")) {
      for (const ad of adVaryasyonlari(yapim)) {
        if (ozAd === sade && sadeAdlar(yapim).includes(ad)) continue;
        if (Math.abs(ad.length - ozAd.length) > 2) continue;
        const deger = adUzakligi(ozAd, ad, 2);
        if (deger <= 2) uzaklik = Math.min(uzaklik, deger + 0.5);
      }
    }
    if (Number.isFinite(uzaklik)) adaylar.push({ yapim, uzaklik });
  }
  return adaylar;
}

function adSonuclariniSirala(eslesmeler, sorgu) {
  return eslesmeler.map(({ yapim, uzaklik }) => ({
    yapim, eslesenler: [sorgu], skor: 100 - uzaklik, agirlik: agirlikliPuan(yapim),
  })).sort((a, b) => b.skor - a.skor || b.agirlik - a.agirlik);
}

const ESANLAMLI_GRUPLARI = [
  ["hacker", "hack", "siber", "bilgisayar korsani"],
  ["yapay zeka", "robot", "android"],
  ["uzay", "astronot", "galaksi", "gezegen"],
  ["uzayli", "dunya disi"],
  ["korku", "korkutucu", "korkunc", "dehset"],
  ["kara mizah", "karanlik komedi", "kara komedi"],
  ["komedi", "komik", "eglenceli", "kafa dagitmalik"],
  ["aglatan", "aglamak", "huzunlu", "duygusal"],
  ["ters kose", "surpriz son", "plot twist", "twist"],
  ["kafa yakan", "beyin yakan", "zihin oyunlari", "karmasik"],
  ["gercek hikaye", "gercek olay", "biyografi"],
  ["dedektif", "polisiye"],
  ["mafya", "cete", "organize suc"],
  ["soygun", "hirsizlik", "banka soygunu"],
  ["zaman yolculugu", "zaman dongusu"],
  ["ask", "romantik", "romantizm"],
  ["turk yapimi", "turk", "yerli", "turkiye"],
  ["savas", "asker"],
  ["seri katil", "katil", "cinayet"],
  ["dovus", "kavga", "dovus sanatlari"],
  ["canavar", "yaratik"],
  ["dogaustu", "hayalet", "paranormal", "perili ev"],
  ["animasyon", "cizgi film", "anime"],
  ["genclik", "genc", "ergen"],
  ["okul", "lise", "universite"],
  ["bilim kurgu", "bilimkurgu"],
  ["gerilim", "gerilimli", "heyecan", "heyecanli"],
  ["seytan", "iblis"],
  ["salgin", "virus", "pandemi"],
  ["kiyamet", "post apokaliptik"],
  ["super kahraman", "superhero"],
  ["ic isitan", "sicacik"],
  ["mini dizi", "miniseri"],
  ["kore yapimi", "kore", "koreli"],
  ["japon yapimi", "japon", "japonya"],
  ["ispanyol yapimi", "ispanyol", "ispanya"],
  ["ingiliz yapimi", "ingiliz", "ingiltere"],
  ["fransiz yapimi", "fransiz", "fransa"],
  ["alman yapimi", "alman", "almanya"],
  ["hint yapimi", "hint", "hindistan", "bollywood"],
];

const ESANLAMLI_HARITASI = new Map();
ESANLAMLI_GRUPLARI.forEach((grup) => {
  grup.forEach((kelime) => ESANLAMLI_HARITASI.set(kelime, grup));
});
// “Animasyon” animeyi de bulur. Tersi geçerli değil.
ESANLAMLI_HARITASI.set("anime", ["anime"]);

// Bilinen etiketleri konuda arama. “Korku”, “korkuyla” geçen dramları getirmesin.
let etiketListesi = new Set();
let ifadeAdayOnbellegi = null;

function etiketListesiniAyarla(liste) {
  etiketListesi = new Set((liste || []).map(sadelestir));
  ifadeAdayOnbellegi = null;
}

// Az oy alan yapımların puanı sıralamada ortalamaya yaklaşır.
// Kartta asıl IMDb puanı gösterilir.
const AGIRLIK_OY_SAYISI = 25000;
let puanOrtalamasi = null;

function puanOrtalamasiniAyarla(yapimlar) {
  if (yapimlar.length === 0) return;
  puanOrtalamasi = yapimlar.reduce((toplam, yapim) => toplam + yapim.imdb, 0) / yapimlar.length;
}

function agirlikliPuan(yapim) {
  const oy = yapim.oy || 0;
  const ortalama = puanOrtalamasi === null ? yapim.imdb : puanOrtalamasi;
  return (oy / (oy + AGIRLIK_OY_SAYISI)) * yapim.imdb + (AGIRLIK_OY_SAYISI / (oy + AGIRLIK_OY_SAYISI)) * ortalama;
}

function terimleriGenislet(sadeKelime) {
  return ESANLAMLI_HARITASI.get(sadeKelime) || [sadeKelime];
}

function sorguyuHazirla(etiketler) {
  return etiketler
    .map((etiket) => {
      const sade = sadelestir(etiket.metin);
      const terimler = terimleriGenislet(sade);
      const sadeceEtikette = terimler.some((terim) => etiketListesi.has(terim));
      return { ham: etiket.metin, sade, haric: Boolean(etiket.haric), terimler, sadeceEtikette };
    })
    .filter((kelime) => kelime.terimler[0] !== "");
}

const aramaOnbellegi = new WeakMap();

function aramaVerisi(yapim) {
  let veri = aramaOnbellegi.get(yapim);
  if (!veri) {
    veri = {
      etiketler: yapim.etiketler.map(sadelestir),
      turMetni: " " + sadelestir(yapim.turler.join(" ")) + " ",
      konu: " " + sadelestir(yapim.konu + " " + (aramaEkBilgisi(yapim)?.konu || "")) + " ",
    };
    aramaOnbellegi.set(yapim, veri);
  }
  return veri;
}

// Kısa kelimelerde tam eşleşme ara. “Aşk”, “asker” ile eşleşmesin.
const ONEK_ICIN_EN_AZ_HARF = 4;

function metindeGeciyor(terim, metin) {
  return terim.length >= ONEK_ICIN_EN_AZ_HARF ? metin.includes(" " + terim) : metin.includes(" " + terim + " ");
}

function terimEslesiyorMu(terim, veri, sadeceEtikette) {
  const onekSerbest = terim.length >= ONEK_ICIN_EN_AZ_HARF;

  const etiketteVar = veri.etiketler.some(
    (etiket) =>
      etiket === terim ||
      (onekSerbest && etiket.startsWith(terim)) ||
      // Ters eşleşmede ek kısa olmalı. “Romantik”, “Roma” ile eşleşmesin.
      (etiket.length >= ONEK_ICIN_EN_AZ_HARF && terim.startsWith(etiket) && terim.length - etiket.length <= 3)
  );
  if (etiketteVar) return true;

  // Türde tam eşleşme ara. “Anime”, “Animasyon” ile eşleşmesin.
  const turde = etiketListesi.has(terim)
    ? veri.turMetni.includes(" " + terim + " ")
    : metindeGeciyor(terim, veri.turMetni);
  if (turde) return true;

  return !sadeceEtikette && metindeGeciyor(terim, veri.konu);
}

function kelimeEslesiyorMu(sorguKelimesi, veri) {
  return sorguKelimesi.terimler.some((terim) => terimEslesiyorMu(terim, veri, sorguKelimesi.sadeceEtikette));
}

function yapimlariAra(yapimlar, etiketler) {
  const sorgu = sorguyuHazirla(etiketler);
  const istenenler = sorgu.filter((kelime) => !kelime.haric);
  const istenmeyenler = sorgu.filter((kelime) => kelime.haric);

  if (istenenler.length === 0) return [];
  if (puanOrtalamasi === null) puanOrtalamasiniAyarla(yapimlar);

  if (istenenler.length === 1 && !istenenler[0].sadeceEtikette) {
    const adayAdlar = adlaEslesenler(yapimlar, istenenler[0].ham);
    const adlar = (adayAdlar.length ? adayAdlar : karakterAdiylaAra(yapimlar, istenenler[0].ham))
      .filter(({ yapim }) => !istenmeyenler.some((kelime) => kelimeEslesiyorMu(kelime, aramaVerisi(yapim))));
    if (adlar.length) return adSonuclariniSirala(adlar, istenenler[0].ham);
  }

  const sonuclar = [];
  for (const yapim of yapimlar) {
    const veri = aramaVerisi(yapim);

    if (istenmeyenler.some((kelime) => kelimeEslesiyorMu(kelime, veri))) continue;

    const eslesenler = istenenler.filter((kelime) => kelimeEslesiyorMu(kelime, veri)).map((kelime) => kelime.ham);
    if (eslesenler.length > 0) {
      sonuclar.push({ yapim, eslesenler, skor: eslesenler.length, agirlik: agirlikliPuan(yapim) });
    }
  }

  sonuclar.sort((a, b) => b.skor - a.skor || b.agirlik - a.agirlik);
  return sonuclar;
}

function etiketSozluguOlustur(yapimlar) {
  const sayilar = new Map();
  const kucukler = new Map();
  yapimlar.forEach((yapim) => {
    yapim.etiketler.forEach((etiket) => {
      if (!kucukler.has(etiket)) kucukler.set(etiket, etiket.toLocaleLowerCase("tr-TR"));
      const kucuk = kucukler.get(etiket);
      sayilar.set(kucuk, (sayilar.get(kucuk) || 0) + 1);
    });
  });
  return [...sayilar.entries()]
    .map(([etiket, adet]) => ({ etiket, adet, sade: sadelestir(etiket) }))
    .sort((a, b) => b.adet - a.adet);
}

function etiketOnerileri(sozluk, yazilan, adet = 8) {
  const sade = sadelestir(yazilan.replace(/^-/, ""));
  if (sade === "") return [];
  const basiTutanlar = sozluk.filter((kayit) => kayit.sade.startsWith(sade));
  const icindeGecenler = sozluk.filter((kayit) => !kayit.sade.startsWith(sade) && kayit.sade.includes(sade));
  return [...basiTutanlar, ...icindeGecenler].slice(0, adet);
}

const benzerEtiketSayilari = new WeakMap();
function benzerleriBul(yapim, yapimlar, adet = 4) {
  if (!benzerEtiketSayilari.has(yapimlar)) {
    const sayilar = new Map();
    yapimlar.forEach((y) => aramaVerisi(y).etiketler.forEach((etiket) => sayilar.set(etiket, (sayilar.get(etiket) || 0) + 1)));
    benzerEtiketSayilari.set(yapimlar, sayilar);
  }
  const sayilar = benzerEtiketSayilari.get(yapimlar);
  const kendiEtiketleri = new Set(aramaVerisi(yapim).etiketler);
  const adaylar = yapimlar
    .filter((diger) => diger.id !== yapim.id)
    .map((diger) => {
      const etiketler = aramaVerisi(diger).etiketler;
      const ortak = etiketler.filter((etiket) => kendiEtiketleri.has(etiket));
      const temaPuani = ortak.reduce((t, etiket) => t + Math.log(1 + yapimlar.length / sayilar.get(etiket)), 0);
      const turPuani = diger.turler.filter((tur) => yapim.turler.includes(tur)).length / Math.max(1, yapim.turler.length);
      const skor = temaPuani / Math.sqrt(Math.max(1, etiketler.length * kendiEtiketleri.size)) + 0.5 * turPuani;
      return { diger, etiketler, ortak: ortak.length, skor };
    }).filter((kayit) => kayit.ortak > 0)
    .sort((a, b) => b.skor - a.skor || agirlikliPuan(b.diger) - agirlikliPuan(a.diger))
    .slice(0, Math.max(32, adet));
  const secilenler = [];
  while (secilenler.length < adet && adaylar.length) {
    const benzerlik = (aday, secilen) => aday.etiketler.filter((etiket) => secilen.etiketler.includes(etiket)).length
      / Math.max(1, new Set([...aday.etiketler, ...secilen.etiketler]).size);
    adaylar.sort((a, b) => {
      const puan = (aday) => aday.skor - 0.35 * Math.max(0, ...secilenler.map((s) => benzerlik(aday, s)));
      return puan(b) - puan(a);
    });
    secilenler.push(adaylar.shift());
  }
  return secilenler.map((kayit) => kayit.diger);
}

const GEREKSIZ_KELIMELER = new Set(
  [
    "a", "acaba", "ama", "ancak", "artık", "aslında", "az", "bana", "bazen", "bazı", "belki", "ben", "beni", "benim",
    "bile", "bir", "biraz", "birbirine", "birçok", "biri", "birkaç", "birlikte", "biz", "bize", "bizi", "bu", "buna",
    "bunu", "bunun", "bunlar", "burada", "çok", "çünkü", "da", "daha", "de", "değil", "diye", "diğer", "en", "gibi",
    "göre", "hâlâ", "hala", "hem", "hep", "hepsi", "her", "herkes", "hiç", "için", "ile", "ise", "işte", "kadar", "ki",
    "kim", "kimi", "kimse", "mi", "mı", "mu", "mü", "ne", "neden", "nasıl", "o", "olan", "olarak", "olduğu", "olur",
    "oluyor", "olmak", "olmaya", "olup", "olmuş", "ona", "onu", "onun", "onlar", "onları", "orada", "öyle", "sadece",
    "sanki", "şey", "şeyler", "şu", "şunu", "tüm", "bütün", "ve", "veya", "ya", "yani", "yine", "eden", "ediyor",
    "etmek", "etmeye", "eder", "edilen", "yapan", "yapıyor", "yapmak", "yapmaya", "bulunan", "üzerine", "hakkında",
    "ilgili", "içinde", "sonra", "önce", "ardından", "boyunca", "tarafından", "yüzünden", "karşı", "doğru", "olsun",
    "istiyorum", "istiyoruz", "isterim", "arıyorum", "izle", "izlemek", "izleyeyim", "izlemelik", "öner", "önerir",
    "film", "filmi", "filmler", "filmleri", "dizi", "dizisi", "diziler", "dizileri", "yapım", "yapımı", "hikaye",
    "hikâye", "hikayesi", "anlatan", "anlatıyor", "konu", "konusu", "tarzı", "tarzında", "türü", "türünde",
    "var", "yok",
  ].map(sadelestir)
);

// Uzun ekleri önce dene. Kökte en az 3 harf kalsın.
const EKLER = [
  "lar", "ler", "dan", "den", "tan", "ten", "ndan", "nden", "da", "de", "ta", "te", "nda", "nde",
  "nin", "nun", "in", "un", "yi", "yu", "si", "su", "ni", "nu", "i", "u", "ya", "ye", "na", "ne", "a", "e",
  "yla", "yle", "la", "le", "ki", "im", "um", "imiz", "umuz", "iniz", "unuz",
  "lik", "luk", "siz", "suz", "las", "les",
  "mak", "mek", "ma", "me", "iyor", "uyor", "an", "en", "yan", "yen", "ip", "up", "yip", "yup",
  "arak", "erek", "yarak", "yerek", "inca", "ince", "unca", "unce", "dik", "duk", "tik", "tuk",
  "digi", "dugu", "tigi", "tugu", "acak", "ecek", "yacak", "yecek", "di", "du", "ti", "tu",
  "mis", "mus",
].sort((a, b) => b.length - a.length);

const KOK_EN_AZ_HARF = 3;

const YUMUSAMA = { g: "k", b: "p", d: "t" };

const kokOnbellegi = new Map();

function kokunuBul(kelime) {
  if (kokOnbellegi.has(kelime)) return kokOnbellegi.get(kelime);
  let kok = kelime;
  // Birden fazla ek olabilir. Her turda en uzun eki çıkar.
  for (let tur = 0; tur < 6; tur++) {
    const ek = EKLER.find((aday) => kok.endsWith(aday) && kok.length - aday.length >= KOK_EN_AZ_HARF);
    if (!ek) break;
    kok = kok.slice(0, -ek.length);
    // Ünsüz yumuşamasını geri al. “Kitabı” → “kitap”.
    if ("aeiou".includes(ek[0]) && YUMUSAMA[kok[kok.length - 1]]) {
      kok = kok.slice(0, -1) + YUMUSAMA[kok[kok.length - 1]];
    }
  }
  if (kokOnbellegi.size >= 30000) kokOnbellegi.delete(kokOnbellegi.keys().next().value);
  kokOnbellegi.set(kelime, kok);
  return kok;
}

// Ünlü düşmesini iki yönde de yakala. “Şehir” ve “şehri” eşleşsin.
function unluDusmusHali(kok) {
  if (kok.length < 4 || !/[^aeiou][iu][^aeiou]$/.test(kok) || !/[aeiou]/.test(kok.slice(0, -3))) return null;
  return kok.slice(0, -2) + kok.slice(-1);
}

const KAVRAM_ETIKETLERI = {
  hacker: ["hacker", "siber", "bilgisayar korsanı"],
  "yapay zeka": ["yapay zeka", "android"],
  robot: ["robot", "android", "makine"],
  uzay: ["uzay", "astronot", "gezegen", "galaksi", "roket", "mars"],
  uzaylı: ["uzaylı", "dünya dışı"],
  "zaman yolculuğu": ["zaman yolculuğu", "geçmişe", "geleceğe", "zaman döngüsü"],
  simülasyon: ["simülasyon", "sanal gerçeklik"],
  kıyamet: ["kıyamet", "felaket"],
  salgın: ["salgın", "virüs", "pandemi", "mantar"],
  zombi: ["zombi"],
  vampir: ["vampir"],
  doğaüstü: ["doğaüstü", "paranormal", "ruhlar"],
  hayalet: ["hayalet", "perili"],
  şeytan: ["şeytan", "iblis", "cin"],
  büyü: ["büyü", "sihir", "sihirbaz", "büyücü", "cadı"],
  ejderha: ["ejderha"],
  "süper kahraman": ["süper kahraman", "süper güç"],
  mafya: ["mafya", "gangster"],
  çete: ["çete", "gangster"],
  uyuşturucu: ["uyuşturucu", "kokain", "eroin", "esrar", "torbacı"],
  soygun: ["soygun", "soymak", "darphane", "banka", "hırsız", "hırsızlık", "çalmak"],
  dolandırıcılık: ["dolandırıcı", "dolandırıcılık", "sahte", "kandırmak"],
  "seri katil": ["seri katil"],
  cinayet: ["cinayet", "katil", "öldürmek", "ceset"],
  dedektif: ["dedektif", "soruşturma", "araştırmak"],
  polis: ["polis", "komiser", "dedektif", "savcı"],
  avukat: ["avukat"],
  mahkeme: ["mahkeme", "dava", "savcı", "hâkim", "jüri", "idam"],
  hapishane: ["hapishane", "hapis", "hapse", "cezaevi", "mahkum", "parmaklık", "koğuş", "idam"],
  casusluk: ["casus", "ajan", "istihbarat"],
  siyaset: ["siyaset", "politika", "başkan", "hükümet", "devlet", "darbe", "seçim"],
  savaş: ["savaş", "cephe"],
  asker: ["asker", "ordu"],
  tarih: ["tarih", "osmanlı", "imparatorluk", "kral", "kraliçe"],
  "orta çağ": ["orta çağ", "şövalye", "taht"],
  intikam: ["intikam", "öç"],
  "hayatta kalma": ["hayatta kalma", "hayatta kalmak", "ıssız"],
  kaçış: ["kaçış", "kaçmak", "firar"],
  yolculuk: ["yolculuk", "yol"],
  korsan: ["korsan"],
  spor: ["spor", "maç", "takım"],
  boks: ["boks", "boksör"],
  futbol: ["futbol"],
  yarış: ["yarış", "yarışma"],
  araba: ["araba", "otomobil"],
  müzik: ["müzik", "müzisyen", "şarkı", "şarkıcı", "davul", "davulcu", "bateri", "piyano", "gitar", "orkestra"],
  dans: ["dans", "dansçı"],
  sanat: ["sanat", "ressam", "resim", "heykel", "yazar", "şair", "tiyatro", "oyuncu"],
  yemek: ["yemek", "aşçı", "şef", "mutfak", "restoran"],
  okul: ["okul", "öğrenci", "öğretmen", "lise", "üniversite", "sınav", "dershane", "sınıf"],
  gençlik: ["genç", "ergen", "gençlik"],
  çocukluk: ["çocuk", "çocukluk"],
  "aile bağı": ["aile"],
  "baba oğul": ["baba", "oğul", "oğlu"],
  "anne çocuk": ["anne", "annelik"],
  kardeşlik: ["kardeş", "abi", "abla"],
  dostluk: ["dost", "arkadaş", "arkadaşlık"],
  aşk: ["aşk", "sevgili", "aşık"],
  evlilik: ["evlilik", "evli", "karı", "koca", "boşanmak", "eş"],
  yalnızlık: ["yalnız", "yalnızlık", "tek başına"],
  yaşlılık: ["yaşlı", "emekli", "ihtiyar"],
  hastalık: ["hastalık", "hasta", "kanser", "alzheimer", "doktor", "hastane"],
  ölüm: ["ölüm", "ölmek"],
  yas: ["yas"],
  bağımlılık: ["bağımlı", "alkol", "alkolik", "sarhoş"],
  "akıl sağlığı": ["akıl", "depresyon", "otizm", "otizmli", "disleksi", "şizofreni", "zihinsel"],
  kimlik: ["kimlik"],
  "sınıf farkı": ["zengin", "yoksul", "fakir"],
  ırkçılık: ["ırkçılık", "ırkçı"],
  göç: ["göç", "göçmen", "mülteci"],
  din: ["din", "dindar", "cemaat", "tarikat", "rahip", "imam", "inanç"],
  "gerçek hikaye": ["gerçek hikaye", "gerçek olay", "biyografi"],
  "iş hayatı": ["şirket", "ofis", "patron"],
  medya: ["medya", "gazeteci", "muhabir", "televizyon", "haber", "yayın"],
  teknoloji: ["teknoloji", "çip", "bilgisayar", "internet"],
  bilim: ["bilim", "bilim insanı", "deney", "fizik", "kimya"],
  doğa: ["doğa", "orman"],
  hayvanlar: ["hayvan", "köpek", "kedi", "fare", "kaz", "balık", "kuş"],
  deniz: ["deniz", "okyanus", "gemi", "denizaltı"],
  çöl: ["çöl"],
  "küçük kasaba": ["kasaba", "köy"],
  "büyük şehir": ["şehir", "metropol"],
  "türk yapımı": ["türk", "türkiye"],
  "kore yapımı": ["kore", "koreli"],
  "japon yapımı": ["japon", "japonya"],
  "hint yapımı": ["hint", "hindistan", "bollywood"],
  anime: ["anime"],
};

const KONU_ESANLAMLILARI = [
  ["temizlik", "temizlemek", "çöp", "çöpçü"],
  ["çöp toplamak", "çöp toplama", "temizlik"],
  ["zihin", "kafa", "beyin"],
  ["üzüntü", "üzülmek", "üzgün", "hüzün"],
  ["duygu", "his", "duygusal"],
  ["figüran", "oyuncu", "aktör", "aktris"],
  ["yönetmen", "yapımcı", "sinemacı"],
  ["film çekmek", "film yapmak", "film yapımı", "film çekimi", "film projesi"],
  ["mahkum", "tutuklu", "hükümlü"],
  ["yıllarca", "yıllar", "uzun süre"],
  ["masum", "suçsuz", "haksız"],
  ["hapishane", "cezaevi", "hapis"],
  ["kaçış", "kaçmak", "firar"],
  ["araştırmak", "soruşturmak", "incelemek"],
  ["araç", "otomobil", "araba"],
  ["saldırı", "saldırmak", "taarruz"],
  ["öç", "intikam"],
  ["yıkım", "felaket", "yıkılmak"],
  ["tedavi", "iyileştirmek", "iyileşmek"],
  ["yabancı", "yabancılar", "yabancılaşmak"],
];
let konuEsanlamHaritasi = null;

function konuEsleriniHazirla() {
  konuEsanlamHaritasi = new Map();
  for (const grup of KONU_ESANLAMLILARI) {
    const kokler = grup.map(ifadeAnahtari);
    for (const kok of kokler) {
      if (!konuEsanlamHaritasi.has(kok)) konuEsanlamHaritasi.set(kok, new Set());
      kokler.filter((diger) => diger !== kok).forEach((diger) => konuEsanlamHaritasi.get(kok).add(diger));
    }
  }
}

let kavramHaritasi = null;

function kavramHaritasiniHazirla() {
  kavramHaritasi = new Map();
  Object.entries(KAVRAM_ETIKETLERI).forEach(([etiket, kelimeler]) => {
    kelimeler.forEach((kelime) => {
      const anahtar = ifadeAnahtari(kelime);
      if (!kavramHaritasi.has(anahtar)) kavramHaritasi.set(anahtar, new Set());
      kavramHaritasi.get(anahtar).add(etiket);
    });
  });
}

function ifadeAnahtari(ifade) {
  return sadelestir(ifade).split(" ").filter(Boolean).map(kokunuBul).join(" ");
}

function etiketTerimi(etiket) {
  const anahtar = ifadeAnahtari(etiket);
  return anahtar.includes(" ") ? "#" + anahtar : anahtar;
}

function cumleyiKelimelereAyir(cumle) {
  const kelimeler = String(cumle).match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu) || [];
  return kelimeler
    .map((kelime) => {
      const gosterim = kelime.replace(/['’][\p{L}]+$/u, "").toLocaleLowerCase("tr-TR");
      const sade = sadelestir(gosterim);
      return { gosterim, sade, kok: kokunuBul(sade) };
    })
    .filter((kelime) => kelime.sade !== "");
}

const ALAN_AGIRLIKLARI = { etiket: 3, tur: 2, konu: 1 };
const ALANLAR = Object.keys(ALAN_AGIRLIKLARI);
const BM25_K1 = 1.2;
const KONU_B = 0.75; // Uzun konularda kelime başına puan düşer.
const IMDB_KATKISI = 0.02;
const ESIK_ORANI = 0.3; // En iyi puanın %30’unun altındaki sonuçları ele.

// Çok kelimeli ifadelerde bağlaçlar dahil kelime sırasını koru.
function alanKelimeleri(metin) {
  return sadelestir(String(metin).replace(/['’]\p{L}+/gu, ""))
    .split(" ")
    .filter(Boolean);
}

function belgeyiHazirla(yapim) {
  const ek = aramaEkBilgisi(yapim);
  const butunKelimeler = alanKelimeleri(yapim.konu + (ek ? " " + ek.konu : ""));
  const konuKelimeleri = butunKelimeler.filter((kelime) => !GEREKSIZ_KELIMELER.has(kelime));
  if (!konuEsanlamHaritasi) konuEsleriniHazirla();
  const konuKokleri = butunKelimeler.map(kokunuBul);
  const konuTerimleri = konuKelimeleri.flatMap((kelime) => [kokunuBul(kelime), "~" + kelime]);
  for (let i = 0; i < konuKokleri.length; i++) {
    for (const uzunluk of [2, 3]) {
      if (i + uzunluk > konuKokleri.length) continue;
      const ifade = konuKokleri.slice(i, i + uzunluk).join(" ");
      if (konuEsanlamHaritasi.has(ifade)) konuTerimleri.push("#" + ifade);
    }
  }
  const alanlar = {
    etiket: yapim.etiketler.flatMap((etiket) => {
      const terim = etiketTerimi(etiket);
      // Çok kelimeli etiketler hem bütün hem tek tek aranır.
      return terim.startsWith("#") ? [terim, ...terim.slice(1).split(" ")] : [terim];
    }),
    tur: yapim.turler.flatMap((tur) => {
      const terim = etiketTerimi(tur);
      return terim.startsWith("#") ? [terim, ...terim.slice(1).split(" ")] : [terim];
    }),
    konu: konuTerimleri,
  };

  const sayilar = new Map();
  const say = (terim, sira) => {
    if (!sayilar.has(terim)) sayilar.set(terim, [0, 0, 0]);
    sayilar.get(terim)[sira]++;
  };
  ALANLAR.forEach((alan, sira) => {
    alanlar[alan].forEach((terim) => {
      say(terim, sira);
      const dusmus = terim.startsWith("~") ? null : unluDusmusHali(terim);
      if (dusmus) say(dusmus, sira);
    });
  });
  return { yapim, sayilar, konuUzunlugu: konuKelimeleri.length };
}

function dizinTamamla(belgeler, terimBelgeleri, toplamKonu) {
  const ortalamaKonu = toplamKonu / Math.max(1, belgeler.length) || 1;
  return { belgeler, terimBelgeleri, siraliTerimler: [...terimBelgeleri.keys()].sort(), ortalamaKonu, bulanikTerimler: new Map() };
}

function aramaDiziniKurucusu(yapimlar, parcaBoyu = 50) {
  if (!kavramHaritasi) kavramHaritasiniHazirla();
  const belgeler = [];
  const terimBelgeleri = new Map();
  let toplamKonu = 0;
  let dizin = null;

  function adim() {
    if (dizin) return true;
    if (belgeler.length < yapimlar.length) {
      const son = Math.min(belgeler.length + parcaBoyu, yapimlar.length);
      for (let i = belgeler.length; i < son; i++) {
        const belge = belgeyiHazirla(yapimlar[i]);
        belgeler.push(belge);
        toplamKonu += belge.konuUzunlugu;
        for (const terim of belge.sayilar.keys()) {
          if (!terimBelgeleri.has(terim)) terimBelgeleri.set(terim, []);
          terimBelgeleri.get(terim).push(i);
        }
      }
      return false;
    }
    dizin = dizinTamamla(belgeler, terimBelgeleri, toplamKonu);
    return true;
  }

  function bitir() {
    while (!adim());
    return dizin;
  }

  return { adim, bitir };
}

function aramaDiziniOlustur(yapimlar) {
  return aramaDiziniKurucusu(yapimlar, Math.max(yapimlar.length, 1)).bitir();
}

// Üç harfli köklerde tam eşleşme ara.
function eslesenTerimler(dizin, kok) {
  if (kok.startsWith("#") || kok.startsWith("~") || kok.length < 4) return dizin.terimBelgeleri.has(kok) ? [kok] : [];
  const liste = dizin.siraliTerimler;
  let alt = 0;
  let ust = liste.length;
  while (alt < ust) {
    const orta = (alt + ust) >> 1;
    if (liste[orta] < kok) alt = orta + 1;
    else ust = orta;
  }
  const sonuc = [];
  for (let i = alt; i < liste.length && liste[i].startsWith(kok); i++) {
    if (liste[i].slice(kok.length) !== "cak") sonuc.push(liste[i]);
  }
  for (let kisalt = 1; kisalt <= 2 && kok.length - kisalt >= 4; kisalt++) {
    const kisa = kok.slice(0, -kisalt);
    if (dizin.terimBelgeleri.has(kisa)) sonuc.push(kisa);
  }
  return sonuc;
}

function ifadeAdaylari() {
  if (ifadeAdayOnbellegi) return ifadeAdayOnbellegi;
  const adaylar = new Map();
  const ekle = (ifade) => {
    const anahtar = ifadeAnahtari(ifade);
    if (anahtar.includes(" ")) adaylar.set(anahtar, ifade);
  };
  etiketListesi.forEach(ekle);
  ESANLAMLI_GRUPLARI.flat().forEach(ekle);
  Object.values(KAVRAM_ETIKETLERI).flat().forEach(ekle);
  KONU_ESANLAMLILARI.flat().forEach(ekle);
  ifadeAdayOnbellegi = adaylar;
  return adaylar;
}

function terimEkle(birim, terim, agirlik) {
  if ((birim.terimler.get(terim) || 0) < agirlik) birim.terimler.set(terim, agirlik);
}

const GENISLETME_AGIRLIGI = 0.8;

function birimiGenislet(birim, anahtar, sade) {
  (kavramHaritasi.get(anahtar) || []).forEach((etiket) => terimEkle(birim, etiketTerimi(etiket), GENISLETME_AGIRLIGI));
  (ESANLAMLI_HARITASI.get(sade) || []).forEach((esanlamli) =>
    terimEkle(birim, etiketTerimi(esanlamli), GENISLETME_AGIRLIGI)
  );
  if (!konuEsanlamHaritasi) konuEsleriniHazirla();
  (konuEsanlamHaritasi.get(anahtar) || []).forEach((kok) => terimEkle(birim, kok.includes(" ") ? "#" + kok : kok, 0.55));
}

function cumleyiCoz(cumle) {
  if (!kavramHaritasi) kavramHaritasiniHazirla();
  const kelimeler = cumleyiKelimelereAyir(cumle);
  const adaylar = ifadeAdaylari();
  const birimler = [];

  for (let i = 0; i < kelimeler.length; i++) {
    // Önce uzun ifadeleri dene. “Hayatta kalmaya” tek etiket olsun.
    let ifadeBulundu = false;
    for (let uzunluk = 3; uzunluk >= 2 && !ifadeBulundu; uzunluk--) {
      const parca = kelimeler.slice(i, i + uzunluk);
      if (parca.length < uzunluk) continue;
      const anahtar = parca.map((kelime) => kelime.kok).join(" ");
      if (!adaylar.has(anahtar)) continue;

      const birim = { gosterim: parca.map((kelime) => kelime.gosterim).join(" "), terimler: new Map() };
      terimEkle(birim, "#" + anahtar, 1);
      parca.forEach((kelime) => {
        if (!GEREKSIZ_KELIMELER.has(kelime.sade)) terimEkle(birim, kelime.kok, 0.5);
      });
      birimiGenislet(birim, anahtar, parca.map((kelime) => kelime.sade).join(" "));
      birimler.push(birim);
      i += uzunluk - 1;
      ifadeBulundu = true;
    }
    if (ifadeBulundu) continue;

    const kelime = kelimeler[i];
    if (GEREKSIZ_KELIMELER.has(kelime.sade) || kelime.sade.length < 2) continue;
    const birim = { gosterim: kelime.gosterim, terimler: new Map() };
    terimEkle(birim, kelime.kok, 1);
    terimEkle(birim, "~" + kelime.sade, 0.65);
    const dusmus = unluDusmusHali(kelime.kok);
    if (dusmus) terimEkle(birim, dusmus, 1);
    birimiGenislet(birim, kelime.kok, kelime.sade);
    birimler.push(birim);
  }

  // Aynı kökü bir kez say.
  const gorulen = new Set();
  return birimler.filter((birim) => {
    const imza = [...birim.terimler.keys()].sort().join("|");
    if (gorulen.has(imza)) return false;
    gorulen.add(imza);
    return true;
  });
}

function terimPuanlari(dizin, kok) {
  let terimler = eslesenTerimler(dizin, kok);
  let bulanik = false;
  if (!terimler.length && /^[a-z]{5,25}$/.test(kok)) {
    if (!dizin.bulanikTerimler.has(kok)) {
      if (dizin.bulanikTerimler.size >= 128) dizin.bulanikTerimler.delete(dizin.bulanikTerimler.keys().next().value);
      const adaylar = dizin.siraliTerimler.filter((terim) => /^[a-z]+$/.test(terim) &&
        Math.abs(terim.length - kok.length) <= 1 && terim[0] === kok[0] && adUzakligi(kok, terim, 1) === 1)
        .sort((a, b) => dizin.terimBelgeleri.get(b).length - dizin.terimBelgeleri.get(a).length).slice(0, 3);
      dizin.bulanikTerimler.set(kok, adaylar);
    }
    terimler = dizin.bulanikTerimler.get(kok);
    bulanik = true;
  }
  const agirlikliSayilar = new Map();

  terimler.forEach((terim) => {
    dizin.terimBelgeleri.get(terim).forEach((belgeSirasi) => {
      const belge = dizin.belgeler[belgeSirasi];
      const sayilar = belge.sayilar.get(terim);
      const konuDuzeltme = 1 - KONU_B + (KONU_B * belge.konuUzunlugu) / dizin.ortalamaKonu;
      const tf =
        ALAN_AGIRLIKLARI.etiket * sayilar[0] +
        ALAN_AGIRLIKLARI.tur * sayilar[1] +
        (ALAN_AGIRLIKLARI.konu * sayilar[2]) / konuDuzeltme;
      agirlikliSayilar.set(belgeSirasi, (agirlikliSayilar.get(belgeSirasi) || 0) + tf * (terim === kok ? 1 : 0.65));
    });
  });

  const toplam = dizin.belgeler.length;
  const gecen = agirlikliSayilar.size;
  const idf = Math.log(1 + (toplam - gecen + 0.5) / (gecen + 0.5));

  const puanlar = new Map();
  agirlikliSayilar.forEach((tf, belgeSirasi) => {
    puanlar.set(belgeSirasi, (idf * tf * (BM25_K1 + 1)) / (tf + BM25_K1) * (bulanik ? 0.45 : 1));
  });
  return puanlar;
}

function cumleyleAra(dizin, cumle, secenekler = {}) {
  if (puanOrtalamasi === null) puanOrtalamasiniAyarla(dizin.belgeler.map((belge) => belge.yapim));
  const niyet = sorguNiyetiniCoz(cumle);
  const havuz = dizin.belgeler.map((belge) => belge.yapim);
  // Tam başlıkta “film” ve “dizi” sözcüklerini koru.
  if (niyet.kosulVar) {
    const yilEkliAd = /\s(?:18|19|20)\d{2}\s*$/.test(String(cumle));
    const hamAdlar = adlaEslesenler(havuz, cumle, yilEkliAd)
      .filter(({ yapim }) => !secenekler.suz || secenekler.suz(yapim));
    if (hamAdlar.length) return adSonuclariniSirala(hamAdlar, cumle);
  }
  const uygun = (yapim) => kosullaraUyuyorMu(yapim, niyet.kosullar) && (!secenekler.suz || secenekler.suz(yapim));
  const uygunHavuz = niyet.kosulVar ? havuz.filter(uygun) : havuz;
  const adSorgusu = niyet.kosulVar ? niyet.metin : cumle;
  const adlar = adlaEslesenler(uygunHavuz, adSorgusu, !niyet.kosulVar)
    .filter(({ yapim }) => uygun(yapim));
  if (adlar.length) return adSonuclariniSirala(adlar, adSorgusu);
  const karakterler = karakterAdiylaAra(uygunHavuz, adSorgusu).filter(({ yapim }) => uygun(yapim));
  if (karakterler.length) return adSonuclariniSirala(karakterler, adSorgusu);
  const birimler = cumleyiCoz(niyet.metin);
  if (birimler.length === 0) {
    if (!niyet.kosulVar) return [];
    return uygunHavuz.map((yapim) => ({ yapim, eslesenler: [], skor: 0, agirlik: agirlikliPuan(yapim) }))
      .sort((a, b) => b.agirlik - a.agirlik);
  }
  const toplamlar = new Map();

  birimler.forEach((birim) => {
    // Eş anlamlılar puanı katlamasın diye yalnızca en iyi eşleşmeyi say.
    const enIyi = new Map();
    const dogrudan = new Map();
    birim.terimler.forEach((agirlik, terim) => {
      terimPuanlari(dizin, terim).forEach((puan, belgeSirasi) => {
        const deger = puan * agirlik;
        if (deger > (enIyi.get(belgeSirasi) || 0)) enIyi.set(belgeSirasi, deger);
        if (terim.startsWith("~")) dogrudan.set(belgeSirasi, puan);
      });
    });
    enIyi.forEach((puan, belgeSirasi) => {
      if (!toplamlar.has(belgeSirasi)) toplamlar.set(belgeSirasi, { skor: 0, eslesenler: [] });
      const kayit = toplamlar.get(belgeSirasi);
      kayit.skor += puan + 0.05 * (dogrudan.get(belgeSirasi) || 0);
      kayit.eslesenler.push(birim.gosterim);
    });
  });

  let sonuclar = [...toplamlar.entries()].map(([belgeSirasi, kayit]) => {
    const yapim = dizin.belgeler[belgeSirasi].yapim;
    const agirlik = agirlikliPuan(yapim);
    return { yapim, eslesenler: kayit.eslesenler, skor: kayit.skor + IMDB_KATKISI * agirlik, agirlik };
  });
  sonuclar = sonuclar.filter((sonuc) => uygun(sonuc.yapim));
  if (sonuclar.length === 0) return [];

  sonuclar.sort((a, b) => b.skor - a.skor || b.agirlik - a.agirlik);
  const esik = sonuclar[0].skor * ESIK_ORANI;
  return sonuclar.filter((sonuc) => sonuc.skor >= esik);
}

if (typeof module !== "undefined") {
  module.exports = {
    sadelestir,
    aramaEkBilgisi,
    karakterAdiylaAra,
    sorguNiyetiniCoz,
    kosullaraUyuyorMu,
    adlaEslesenler,
    yapiminAdlari,
    etiketListesiniAyarla,
    puanOrtalamasiniAyarla,
    agirlikliPuan,
    yapimlariAra,
    etiketSozluguOlustur,
    etiketOnerileri,
    benzerleriBul,
    kokunuBul,
    cumleyiCoz,
    aramaDiziniOlustur,
    aramaDiziniKurucusu,
    cumleyleAra,
  };
}
