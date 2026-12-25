const SON_SECIMLER_ANAHTARI = "ni-son-rastgele";
const HATIRLANAN_SECIM_SAYISI = 5;
const DILIM_SAYISI = 8;
const DONME_SURESI = 3600; // CSS geçiş süresiyle aynı olmalı.
const TAM_TUR = 5;
const KONFETI_SAYISI = 40;
const SVG_AD_ALANI = "http://www.w3.org/2000/svg";
const CARK_YARICAP = 96;
const GOBEK_YARICAP = 26;
let sonSecimlerBellek = [];
let gecmisYazilamadi = false;

const darEkran = window.matchMedia("(max-width: 480px)");

function hareketAzaltilsinMi() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function kutuyaKaydir(kutu) {
  kutu.scrollIntoView({ behavior: hareketAzaltilsinMi() ? "auto" : "smooth", block: "nearest" });
}

function rastgeleEleman(dizi) {
  return dizi[Math.floor(Math.random() * dizi.length)];
}

function karistir(dizi) {
  const kopya = [...dizi];
  for (let i = kopya.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopya[i], kopya[j]] = [kopya[j], kopya[i]];
  }
  return kopya;
}

function sonSecimleriOku() {
  const okuma = depoyuOku(SON_SECIMLER_ANAHTARI, []);
  if (!depoOkunabildiMi(okuma)) {
    depoUyarisiGoster();
    return sonSecimlerBellek;
  }
  if (gecmisYazilamadi) return sonSecimlerBellek;
  return [...new Set(okuma.deger.filter((id) => typeof id === "string"))].slice(0, HATIRLANAN_SECIM_SAYISI);
}

function rastgeleSecimiKaydet(secilen) {
  const sonSecimler = sonSecimleriOku();
  sonSecimlerBellek = [secilen.id, ...sonSecimler.filter((id) => id !== secilen.id)].slice(0, HATIRLANAN_SECIM_SAYISI);
  const okuma = depoyuOku(SON_SECIMLER_ANAHTARI, []);
  gecmisYazilamadi = !depoOkunabildiMi(okuma) || !depoyaYaz(SON_SECIMLER_ANAHTARI, sonSecimlerBellek);
}

function rastgeleYapimSec(adaylar, gecmiseYaz = true) {
  if (adaylar.length === 0) return null;

  const sonSecimler = sonSecimleriOku();

  let havuz = adaylar.filter((yapim) => !sonSecimler.includes(yapim.id));
  // Tüm adaylar geçmişteyse en azından son seçimi ele.
  if (havuz.length === 0) havuz = adaylar.filter((yapim) => yapim.id !== sonSecimler[0]);
  if (havuz.length === 0) havuz = adaylar;

  const secilen = rastgeleEleman(havuz);
  if (gecmiseYaz) rastgeleSecimiKaydet(secilen);
  return secilen;
}

// Sekizden az aday varsa dilimleri tekrarlarla doldur.
function dilimYapimlariniSec(adaylar, kazanan = null) {
  if (adaylar.length === 0) return { dilimler: [], kazananSira: -1 };
  const digerleri = karistir(kazanan ? adaylar.filter((yapim) => yapim !== kazanan) : adaylar);
  const kaynak = digerleri.length > 0 ? digerleri : [kazanan];
  const gereken = kazanan ? DILIM_SAYISI - 1 : DILIM_SAYISI;

  const dilimler = [];
  for (let i = 0; i < gereken; i++) dilimler.push(kaynak[i % kaynak.length]);

  let kazananSira = -1;
  if (kazanan) {
    kazananSira = Math.floor(Math.random() * DILIM_SAYISI);
    dilimler.splice(kazananSira, 0, kazanan);
  }
  return { dilimler, kazananSira };
}

function adiKisalt(ad, enFazlaHarf) {
  const harfler = Array.from(ad);
  if (harfler.length <= enFazlaHarf) return ad;
  return harfler.slice(0, enFazlaHarf - 1).join("").trimEnd() + "…";
}

function svgOgesi(etiket, nitelikler = {}) {
  const oge = document.createElementNS(SVG_AD_ALANI, etiket);
  Object.entries(nitelikler).forEach(([ad, deger]) => oge.setAttribute(ad, String(deger)));
  return oge;
}

function cemberNoktasi(aci, yaricap) {
  const radyan = (aci * Math.PI) / 180;
  return [(yaricap * Math.sin(radyan)).toFixed(2), (-yaricap * Math.cos(radyan)).toFixed(2)];
}

function konfetiPatlat(kap) {
  kap.replaceChildren();
  for (let i = 0; i < KONFETI_SAYISI; i++) {
    const parca = document.createElement("span");
    const aci = Math.random() * Math.PI * 2;
    const uzaklik = 90 + Math.random() * 150;
    parca.style.setProperty("--x", `${Math.round(Math.cos(aci) * uzaklik)}px`);
    parca.style.setProperty("--y", `${Math.round(Math.sin(aci) * uzaklik - 50)}px`);
    parca.style.setProperty("--don", `${Math.round(Math.random() * 720 - 360)}deg`);
    kap.append(parca);
  }
  return setTimeout(() => kap.replaceChildren(), 1500);
}

// Geçiş olayı gelmezse süre dolunca devam et.
function donmeninBitmesiniBekle(oge, sinyal) {
  return new Promise((coz) => {
    function tamamla() {
      oge.removeEventListener("transitionend", gecisBitti);
      sinyal.removeEventListener("abort", tamamla);
      clearTimeout(zamanlayici);
      coz();
    }
    function gecisBitti(olay) {
      if (olay.target === oge && olay.propertyName === "transform") tamamla();
    }
    oge.addEventListener("transitionend", gecisBitti);
    sinyal.addEventListener("abort", tamamla, { once: true });
    const zamanlayici = setTimeout(tamamla, DONME_SURESI + 400);
    if (sinyal.aborted) tamamla();
  });
}

function sansCarkiOlustur(kap, ayarlar) {
  let seciliAnahtar = null;
  let oncekiAnahtarlar = new Set();
  let sonNot = "";
  let dilimler = [];
  let mevcutAci = 0;
  let donuyor = false;
  let kategoriler = [];
  let donusIstegi = null;
  let konfetiSayaci = null;

  const bilesen = document.createElement("div");
  bilesen.className = "cark-bileseni";

  const kategoriSatiri = document.createElement("div");
  kategoriSatiri.className = "cark-kategoriler";
  kategoriSatiri.setAttribute("role", "group");
  kategoriSatiri.setAttribute("aria-label", "Çark kategorisi");

  const alan = document.createElement("div");
  alan.className = "cark-alan";

  const cark = svgOgesi("svg", { class: "cark", viewBox: "-100 -100 200 200", role: "img" });
  const dilimGrubu = svgOgesi("g", { class: "cark-dilimler" });
  cark.append(
    dilimGrubu,
    svgOgesi("circle", { class: "cark-kenar", r: CARK_YARICAP + 1 }),
    svgOgesi("circle", { class: "cark-gobek", r: GOBEK_YARICAP })
  );

  const isaretci = document.createElement("div");
  isaretci.className = "cark-isaretci";
  isaretci.setAttribute("aria-hidden", "true");

  const cevirDugme = document.createElement("button");
  cevirDugme.type = "button";
  cevirDugme.className = "dugme dugme-ana cark-cevir";
  cevirDugme.textContent = "ÇEVİR";

  const konfetiKap = document.createElement("div");
  konfetiKap.className = "konfeti";
  konfetiKap.setAttribute("aria-hidden", "true");

  alan.append(cark, isaretci, cevirDugme, konfetiKap);

  const altNot = document.createElement("p");
  altNot.className = "cark-alt-not";
  altNot.hidden = true;

  const durum = document.createElement("p");
  durum.className = "cark-durum";
  durum.setAttribute("aria-live", "polite");

  const sonuc = document.createElement("div");
  sonuc.className = "cark-sonuc";

  bilesen.append(kategoriSatiri, alan, altNot, durum, sonuc);
  kap.replaceChildren(bilesen);

  function seciliKategori() {
    return kategoriler.find((kategori) => kategori.anahtar === seciliAnahtar) || kategoriler[0];
  }

  function kategorileriCiz() {
    kategoriler = ayarlar.kategoriler();
    const yeniOncelikli = kategoriler.find((kategori) => kategori.oncelikli && !oncekiAnahtarlar.has(kategori.anahtar));
    if (yeniOncelikli) seciliAnahtar = yeniOncelikli.anahtar;
    oncekiAnahtarlar = new Set(kategoriler.map((kategori) => kategori.anahtar));
    if (!kategoriler.some((kategori) => kategori.anahtar === seciliAnahtar)) {
      seciliAnahtar = kategoriler[0]?.anahtar ?? null;
    }
    kategoriSatiri.hidden = kategoriler.length < 2;
    kategoriSatiri.replaceChildren();

    kategoriler.forEach((kategori) => {
      const hap = document.createElement("button");
      hap.type = "button";
      hap.className = "hap-dugme";
      hap.textContent = kategori.ad;
      hap.setAttribute("aria-pressed", String(kategori.anahtar === seciliAnahtar));
      hap.addEventListener("click", () => kategoriSec(kategori.anahtar));
      kategoriSatiri.append(hap);
    });

    sonNot = ayarlar.not ? ayarlar.not() : "";
    if (sonNot) {
      const not = document.createElement("span");
      not.className = "cark-not";
      not.textContent = sonNot;
      kategoriSatiri.append(not);
    }
  }

  function dilimleriCiz() {
    dilimGrubu.replaceChildren();
    const dilimAcisi = 360 / DILIM_SAYISI;
    const enFazlaHarf = darEkran.matches ? 9 : 12;
    const yaziBoyu = darEkran.matches ? 11 : 8.5;

    for (let i = 0; i < DILIM_SAYISI; i++) {
      const yapim = dilimler[i];
      const grup = svgOgesi("g", { class: yapim ? "cark-dilim" : "cark-dilim bos" });

      const [x1, y1] = cemberNoktasi(i * dilimAcisi, CARK_YARICAP);
      const [x2, y2] = cemberNoktasi((i + 1) * dilimAcisi, CARK_YARICAP);
      grup.append(svgOgesi("path", { d: `M0 0 L${x1} ${y1} A${CARK_YARICAP} ${CARK_YARICAP} 0 0 1 ${x2} ${y2} Z` }));

      if (yapim) {
        // Solda kalacak yazıları ters durmasın diye 180° çevir.
        const ortaAci = i * dilimAcisi + dilimAcisi / 2;
        const durusAcisi = (((ortaAci + mevcutAci) % 360) + 360) % 360;
        const ters = durusAcisi > 180;
        const yazi = svgOgesi("text", {
          x: ters ? -(CARK_YARICAP - 8) : CARK_YARICAP - 8,
          y: 0,
          "text-anchor": ters ? "start" : "end",
          "dominant-baseline": "central",
          "font-size": yaziBoyu,
          transform: `rotate(${ortaAci - 90 + (ters ? 180 : 0)})`,
        });
        yazi.textContent = adiKisalt(yapim.baslik, enFazlaHarf);
        grup.append(yazi);
      }
      dilimGrubu.append(grup);
    }

    cark.setAttribute(
      "aria-label",
      dilimler.length > 0
        ? `Çarktaki yapımlar: ${[...new Set(dilimler.map(tamBaslik))].join(", ")}`
        : "Şans çarkı boş"
    );
  }

  function bosGoster(mesaj) {
    const bos = document.createElement("div");
    bos.className = "rastgele-bos";
    bos.setAttribute("role", "status");
    const metin = document.createElement("p");
    metin.textContent = mesaj || "Uygun yapım yok.";
    bos.append(metin);
    sonuc.replaceChildren(bos);
  }

  function altNotuYaz(kategori, adaylar) {
    altNot.textContent = kategori?.altNot && adaylar.length > 0 ? kategori.altNot(adaylar) : "";
    altNot.hidden = altNot.textContent === "";
  }

  function carkiHazirla() {
    konfetiTemizle();
    const kategori = seciliKategori();
    const adaylar = kategori?.adaylar() || [];
    cevirDugme.disabled = adaylar.length === 0;
    altNotuYaz(kategori, adaylar);
    dilimler = adaylar.length > 0 ? dilimYapimlariniSec(adaylar).dilimler : [];
    dilimleriCiz();
    durum.textContent = "";
    if (adaylar.length === 0) bosGoster(kategori?.bosMesaj);
    else sonuc.replaceChildren();
  }

  function kategoriSec(anahtar) {
    if (donuyor) return;
    seciliAnahtar = anahtar;
    kategorileriCiz();
    carkiHazirla();
  }

  function konfetiTemizle() {
    clearTimeout(konfetiSayaci);
    konfetiKap.replaceChildren();
  }

  function donusuIptalEt() {
    if (donusIstegi) {
      donusIstegi.abort();
      donusIstegi = null;
      donuyor = false;
      bilesen.classList.remove("donuyor");
      cevirDugme.removeAttribute("aria-disabled");
      bilesen.classList.add("donusu-iptal");
      mevcutAci = 0;
      dilimGrubu.style.setProperty("--cark-aci", "0deg");
      dilimGrubu.getBoundingClientRect();
      bilesen.classList.remove("donusu-iptal");
    }
    konfetiTemizle();
  }

  function sonucuGoster(kazanan, kategori) {
    const kart = kartOlustur(kazanan, { tumYapimlar: ayarlar.tumYapimlar() });
    kart.classList.add("kart-vitrin");

    const eslesme = kategori.eslesme ? kategori.eslesme(kazanan) : null;
    if (eslesme && eslesme.eslesenler.length > 0) {
      const satir = document.createElement("p");
      satir.className = "vitrin-eslesme";
      satir.textContent = `${eslesme.eslesenler.length}/${eslesme.toplamKelime} ✓ ${eslesme.eslesenler.join(" · ")}`;
      kart.querySelector("h3").after(satir);
    }

    const tekrarDugme = document.createElement("button");
    tekrarDugme.type = "button";
    tekrarDugme.className = "dugme dugme-ana";
    tekrarDugme.textContent = "🎲 Tekrar çevir";
    tekrarDugme.addEventListener("click", () => {
      kutuyaKaydir(alan);
      cevir();
    });
    kart.querySelector(".kart-alt").append(tekrarDugme);

    sonuc.replaceChildren(kart);
    kutuyaKaydir(kart);
  }

  async function cevir() {
    if (donuyor) return;
    const kategori = seciliKategori();
    const adaylar = kategori?.adaylar() || [];
    altNotuYaz(kategori, adaylar);

    if (adaylar.length === 0) {
      dilimler = [];
      dilimleriCiz();
      cevirDugme.disabled = true;
      bosGoster(kategori?.bosMesaj);
      return;
    }

    // Durma açısını hesaplamak için kazananı önceden seç.
    konfetiTemizle();
    const kazanan = rastgeleYapimSec(adaylar, false);
    const secim = dilimYapimlariniSec(adaylar, kazanan);

    const dilimAcisi = 360 / DILIM_SAYISI;
    const sapma = (Math.random() - 0.5) * dilimAcisi * 0.6;
    const hedef = 360 - (secim.kazananSira * dilimAcisi + dilimAcisi / 2) + sapma;
    mevcutAci = mevcutAci - (mevcutAci % 360) + TAM_TUR * 360 + hedef;

    dilimler = secim.dilimler;
    dilimleriCiz();
    sonuc.replaceChildren();

    const hareketli = !hareketAzaltilsinMi();
    donuyor = true;
    const istek = new AbortController();
    donusIstegi = istek;
    bilesen.classList.add("donuyor");
    cevirDugme.setAttribute("aria-disabled", "true");
    durum.textContent = hareketli ? "Çark dönüyor…" : "";

    // SVG’nin köşeleri dar ekranda taşmasın diye yalnızca dilimleri döndür.
    dilimGrubu.style.setProperty("--cark-aci", `${mevcutAci}deg`);
    if (hareketli) await donmeninBitmesiniBekle(dilimGrubu, istek.signal);
    if (donusIstegi !== istek) return;

    donusIstegi = null;
    donuyor = false;
    bilesen.classList.remove("donuyor");
    cevirDugme.removeAttribute("aria-disabled");

    rastgeleSecimiKaydet(kazanan);
    if (hareketli) konfetiSayaci = konfetiPatlat(konfetiKap);
    durum.textContent = `🎉 Şansına çıkan: ${tamBaslik(kazanan)}, ${kazanan.yil}`;
    sonucuGoster(kazanan, kategori);
  }

  cevirDugme.addEventListener("click", cevir);

  darEkran.addEventListener("change", () => {
    if (dilimler.length > 0) dilimleriCiz();
  });

  kategorileriCiz();
  carkiHazirla();

  return {
    kategorileriYenile() {
      const donuyordu = donuyor;
      if (donuyordu) donusuIptalEt();
      const oncekiAnahtar = seciliAnahtar;
      const oncekiNot = sonNot;
      kategorileriCiz();
      if (donuyordu || seciliAnahtar !== oncekiAnahtar || sonNot !== oncekiNot || seciliAnahtar === "arama") carkiHazirla();
    },
    sifirla() {
      donusuIptalEt();
      kategorileriCiz();
      carkiHazirla();
    },
    kategoriSec,
    cevir,
    odakla() {
      cevirDugme.focus({ preventScroll: true });
    },
  };
}
