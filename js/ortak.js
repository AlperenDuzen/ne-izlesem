const DEPO_ANAHTARLARI = {
  tema: "ni-tema",
  liste: "ni-liste",
  formTaslak: "ni-form-taslak",
  oneriler: "ni-oneriler",
  tip: "ni-tip",
};

// Okuma hatasında mevcut kaydın üzerine yazma.
function depoyuOku(anahtar, varsayilanDeger) {
  let hamVeri;
  try {
    hamVeri = localStorage.getItem(anahtar);
  } catch (hata) {
    return { durum: "hata", deger: varsayilanDeger };
  }
  if (hamVeri === null) return { durum: "yok", deger: varsayilanDeger };
  try {
    const deger = JSON.parse(hamVeri);
    if (ayniTipteMi(deger, varsayilanDeger)) return { durum: "tamam", deger };
  } catch (hata) {
  }
  return { durum: "bozuk", deger: varsayilanDeger };
}

function depoOkunabildiMi(okuma) {
  return okuma.durum === "tamam" || okuma.durum === "yok";
}

function depodanOku(anahtar, varsayilanDeger) {
  const okuma = depoyuOku(anahtar, varsayilanDeger);
  if (!depoOkunabildiMi(okuma)) depoUyarisiGoster();
  return okuma.deger;
}

function ayniTipteMi(deger, ornek) {
  if (ornek === null) return true;
  if (Array.isArray(ornek)) return Array.isArray(deger);
  if (typeof ornek === "object") return deger !== null && typeof deger === "object" && !Array.isArray(deger);
  return typeof deger === typeof ornek;
}

function depoyaYaz(anahtar, deger) {
  try {
    const hamVeri = JSON.stringify(deger);
    if (typeof hamVeri !== "string") throw new TypeError("Geçersiz kayıt");
    localStorage.setItem(anahtar, hamVeri);
    return true;
  } catch (hata) {
    console.warn("localStorage'a yazılamadı:", hata);
    depoUyarisiGoster();
    return false;
  }
}

function depodanSil(anahtar) {
  try {
    localStorage.removeItem(anahtar);
    return true;
  } catch (hata) {
    depoUyarisiGoster();
    return false;
  }
}

let depoUyarisiGosterildi = false;

function depoUyarisiGoster() {
  if (depoUyarisiGosterildi || !document.body) return;
  depoUyarisiGosterildi = true;

  const uyari = document.createElement("div");
  uyari.className = "depo-uyari";
  uyari.setAttribute("role", "alert");
  const metin = document.createElement("p");
  metin.textContent = "Bazı kayıtlar okunamadı veya kaydedilemedi. Tarayıcının depolama iznini ve boş alanı kontrol et.";
  const kapat = document.createElement("button");
  kapat.type = "button";
  kapat.className = "depo-uyari-kapat";
  kapat.textContent = "×";
  kapat.setAttribute("aria-label", "Uyarıyı kapat");
  kapat.addEventListener("click", () => uyari.remove());
  uyari.append(metin, kapat);
  if (typeof uyari.showPopover === "function") uyari.popover = "manual";

  // Açık pencerenin dışı tıklanamaz. Uyarıyı pencerenin içine taşı.
  function uyariyiYerlestir() {
    if (!uyari.isConnected && uyari.dataset.kapatildi) return;
    const acikPencere = document.querySelector("dialog[open]");
    (acikPencere || document.body).append(uyari);
    if (uyari.popover && !uyari.matches(":popover-open")) {
      try {
        uyari.showPopover();
      } catch (hata) {
        uyari.removeAttribute("popover");
      }
    }
    if (acikPencere) acikPencere.addEventListener("close", uyariyiYerlestir, { once: true });
  }
  kapat.addEventListener("click", () => {
    uyari.dataset.kapatildi = "evet";
  });
  uyariyiYerlestir();
}

const TIP_SECENEKLERI = ["hepsi", "film", "dizi"];

function tipTercihiniOku() {
  const tip = depodanOku(DEPO_ANAHTARLARI.tip, "hepsi");
  return TIP_SECENEKLERI.includes(tip) ? tip : "hepsi";
}

function tipTercihiniKaydet(tip) {
  if (TIP_SECENEKLERI.includes(tip)) depoyaYaz(DEPO_ANAHTARLARI.tip, tip);
}

function tipeGoreSuz(yapimlar, tip) {
  return tip === "film" || tip === "dizi" ? yapimlar.filter((yapim) => yapim.tip === tip) : yapimlar;
}

// Eski kayıtlarda yalnızca iki durum var. Yeni alanları gerektiğinde ekle.
const LISTE_DURUMLARI = ["izlenecek", "izleniyor", "izlendi"];
const LISTE_ALANLARI = [...LISTE_DURUMLARI, "favoriler"];

function listeyiOku() {
  const okuma = depoyuOku(DEPO_ANAHTARLARI.liste, {});
  const kaynak = okuma.deger;
  const alanlarGecerli = LISTE_ALANLARI.every((alan) =>
    kaynak[alan] === undefined || Array.isArray(kaynak[alan])
  );
  const kimlikleriAl = (alan) => [...new Set((Array.isArray(kaynak[alan]) ? kaynak[alan] : [])
    .filter((id) => typeof id === "string" && id.trim() !== ""))];
  const gorulenler = new Set();
  const liste = {};
  for (const alan of LISTE_DURUMLARI) {
    liste[alan] = kimlikleriAl(alan).filter((id) => !gorulenler.has(id));
    liste[alan].forEach((id) => gorulenler.add(id));
  }
  liste.favoriler = kimlikleriAl("favoriler");
  const yazilabilir = depoOkunabildiMi(okuma) && alanlarGecerli;
  if (!yazilabilir) depoUyarisiGoster();
  return { kaynak, liste, yazilabilir };
}

function listeyiGetir() {
  return listeyiOku().liste;
}

function listeyiKaydet(liste) {
  if (!depoyaYaz(DEPO_ANAHTARLARI.liste, liste)) return false;
  listeSayaciniGuncelle();
  document.dispatchEvent(new CustomEvent("liste-degisti"));
  return true;
}

// Sekmeler aynı kaydı ezmesin diye yazma işlemlerini sıraya al.
let depoKilitSozu = null;

function depoKilitVeritabani() {
  if (!depoKilitSozu) depoKilitSozu = new Promise((coz, reddet) => {
    const istek = indexedDB.open("ni-yerel-islemler", 1);
    istek.onupgradeneeded = () => istek.result.createObjectStore("kilit");
    istek.onerror = istek.onblocked = () => reddet(new Error("Yerel işlem kilidi açılamadı"));
    istek.onsuccess = () => {
      const db = istek.result;
      db.onversionchange = () => { db.close(); depoKilitSozu = null; };
      coz(db);
    };
  }).catch((hata) => { depoKilitSozu = null; throw hata; });
  return depoKilitSozu;
}

// Web Locks yoksa sekmeleri IndexedDB ile sıraya al.
async function alternatifDepoKilidi(anahtar, islem) {
  try {
    const db = await depoKilitVeritabani();
    return await new Promise((coz, reddet) => {
      const oturum = db.transaction("kilit", "readwrite");
      let sonuc = false;
      let basladi = false;
      const istek = oturum.objectStore("kilit").get(anahtar);
      istek.onsuccess = () => {
        try { sonuc = islem(); basladi = true; }
        catch (hata) { oturum.abort(); }
      };
      oturum.oncomplete = () => coz(sonuc);
      // IndexedDB kapansa da tamamlanan localStorage yazısı geçerli.
      oturum.onabort = oturum.onerror = () => {
        if (basladi) coz(sonuc);
        else reddet(new Error("Yerel işlem tamamlanamadı"));
      };
    });
  } catch (hata) {
    depoUyarisiGoster();
    return false;
  }
}

function depodaSiraliIslem(anahtar, islem) {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    let basladi = false;
    return navigator.locks.request(anahtar, () => { basladi = true; return islem(); }).catch(() => {
      if (!basladi && typeof indexedDB !== "undefined") return alternatifDepoKilidi(anahtar, islem);
      depoUyarisiGoster();
      return false;
    });
  }
  if (typeof indexedDB !== "undefined") return alternatifDepoKilidi(anahtar, islem);
  return islem();
}

function listeIsleminiYap(islem) {
  return depodaSiraliIslem(DEPO_ANAHTARLARI.liste, islem);
}

function hangiListede(yapimId) {
  const liste = listeyiGetir();
  return LISTE_DURUMLARI.find((alan) => liste[alan].includes(yapimId)) || null;
}

function listeyeTasi(yapimId, hedefListe) {
  if (typeof yapimId !== "string" || !yapimId.trim() || ![null, ...LISTE_DURUMLARI].includes(hedefListe)) return false;
  const okuma = listeyiOku();
  if (!okuma.yazilabilir) return false;
  // Arşivde olmayan kimlikleri ve bilinmeyen alanları koru.
  const liste = { ...okuma.kaynak };
  for (const alan of LISTE_DURUMLARI) {
    if (alan !== "izleniyor" || Array.isArray(liste[alan]) || hedefListe === alan) {
      liste[alan] = (liste[alan] || []).filter((id) => id !== yapimId);
    }
  }
  if (hedefListe) {
    liste[hedefListe].unshift(yapimId);
  }
  return listeyiKaydet(liste);
}

function favoriyiDegistir(yapimId) {
  if (typeof yapimId !== "string" || !yapimId.trim()) return false;
  const okuma = listeyiOku();
  if (!okuma.yazilabilir) return false;
  const favoriler = okuma.kaynak.favoriler || [];
  const yeni = favoriler.includes(yapimId) ? favoriler.filter((id) => id !== yapimId) : [yapimId, ...favoriler];
  return listeyiKaydet({ ...okuma.kaynak, favoriler: yeni });
}

function listeyiBirlestir(gelen) {
  if (!gelen || typeof gelen !== "object" || Array.isArray(gelen)) return false;
  if (!LISTE_ALANLARI.some((alan) => Object.hasOwn(gelen, alan))) return false;
  if (LISTE_ALANLARI.some((alan) => gelen[alan] !== undefined &&
    (!Array.isArray(gelen[alan]) || gelen[alan].length > 20000 || gelen[alan].some((id) => typeof id !== "string" || !/^tt\d{7,10}$/.test(id))))) return false;
  const okuma = listeyiOku();
  if (!okuma.yazilabilir) return false;
  const yeni = { ...okuma.kaynak };
  const gorulenler = new Set(LISTE_DURUMLARI.flatMap((alan) => okuma.liste[alan]));
  for (const alan of LISTE_DURUMLARI) {
    if (!gelen[alan]) continue;
    yeni[alan] = [...(yeni[alan] || [])];
    for (const id of gelen[alan]) {
      if (gorulenler.has(id)) continue;
      yeni[alan].push(id);
      gorulenler.add(id);
    }
  }
  if (gelen.favoriler) yeni.favoriler = [...new Set([...(yeni.favoriler || []), ...gelen.favoriler])];
  return listeyiKaydet(yeni);
}

function listeSayaciniGuncelle() {
  const liste = listeyiGetir();
  const toplam = liste.izlenecek.length + liste.izleniyor.length;
  document.querySelectorAll("[data-liste-sayac]").forEach((sayac) => {
    sayac.textContent = toplam > 0 ? String(toplam) : "";
  });
}

function menuyuHazirla() {
  const menuDugme = document.getElementById("menu-dugme");
  const anaMenu = document.getElementById("ana-menu");
  if (!menuDugme || !anaMenu) return;

  function menuyuAyarla(acikMi) {
    anaMenu.classList.toggle("acik", acikMi);
    menuDugme.setAttribute("aria-expanded", String(acikMi));
    menuDugme.setAttribute("aria-label", acikMi ? "Menüyü kapat" : "Menüyü aç");
  }

  menuDugme.addEventListener("click", () => {
    menuyuAyarla(!anaMenu.classList.contains("acik"));
  });

  anaMenu.querySelectorAll("a").forEach((baglanti) => {
    baglanti.addEventListener("click", () => menuyuAyarla(false));
  });

  document.addEventListener("keydown", (olay) => {
    if (olay.key === "Escape" && anaMenu.classList.contains("acik")) {
      menuyuAyarla(false);
      menuDugme.focus();
    }
  });
}

function ustBariHazirla() {
  const ustBar = document.querySelector(".site-ust");
  if (!ustBar) return;

  function durumuGuncelle() {
    ustBar.classList.toggle("kaydirildi", window.scrollY > 8);
  }
  window.addEventListener("scroll", durumuGuncelle, { passive: true });
  durumuGuncelle();
}

function temaDugmesiniHazirla() {
  const temaDugme = document.getElementById("tema-dugme");
  if (!temaDugme) return;

  function dugmeyiGuncelle() {
    const karanlikMi = document.documentElement.classList.contains("karanlik");
    temaDugme.querySelector(".tema-ikon").textContent = karanlikMi ? "☀️" : "🌙";
    temaDugme.setAttribute("aria-label", karanlikMi ? "Açık moda geç" : "Karanlık moda geç");
  }

  temaDugme.addEventListener("click", () => {
    const karanlikMi = document.documentElement.classList.toggle("karanlik");
    try {
      localStorage.setItem(DEPO_ANAHTARLARI.tema, karanlikMi ? "karanlik" : "acik");
    } catch (hata) {
      depoUyarisiGoster();
    }
    dugmeyiGuncelle();
  });

  dugmeyiGuncelle();
}

let veriSozu = null;
let ulkeSozu = null;
let sureSozu = null;

function sureleriYukle() {
  if (!sureSozu) sureSozu = (async () => {
    const yanit = await fetch("data/sureler.json");
    if (!yanit.ok) throw new Error("Süre bilgisi okunamadı");
    const veri = await yanit.json();
    const haritalar = ["filmler", "diziBirincilSureleri"].map((alan) => {
      if (!veri[alan] || typeof veri[alan] !== "object" || Array.isArray(veri[alan])) throw new Error("Geçersiz süre");
      const kayitlar = Object.entries(veri[alan]);
      if (kayitlar.some(([id, dk]) => !/^tt\d{7,10}$/.test(id) || !Number.isInteger(dk) || dk < 1 || dk > 10000)) {
        throw new Error("Geçersiz süre kaydı");
      }
      return new Map(kayitlar);
    });
    return { filmler: haritalar[0], diziler: haritalar[1] };
  })().catch(() => { sureSozu = null; return { filmler: new Map(), diziler: new Map() }; });
  return sureSozu;
}

// Başlık ve yıl tutsa da ortak Vikipedi sayfası tek yapımı doğrulamaz.
const ORTAK_VIKI_BASLIKLARI = new Set(["karakomikfilmler"]);
const ULKE_EK_BILGILERI = Object.freeze({
  tt5622316: ["Amerika Birleşik Devletleri", "https://www.filmaffinity.com/us/film771480.html"],
  tt0852863: ["Amerika Birleşik Devletleri", "https://tv.apple.com/kn/show/phineas-and-ferb/umc.cmc.7drszvnx2vrwbtsv8nrf5tolv"],
  tt28459771: ["Brezilya", "https://www.adorocinema.com/filmes/filme-320665/"],
});

function ulkeKosulunaUyuyorMu(ulkeler, ulke) {
  if (!ulke) return true;
  const alternatifler = {
    "Almanya": ["Batı Almanya", "Doğu Almanya", "Weimar Cumhuriyeti"],
    "Birleşik Krallık": ["İngiltere", "İskoçya", "Galler", "Kuzey İrlanda"],
  };
  return (ulkeler || []).some((kayit) => kayit === ulke || alternatifler[ulke]?.includes(kayit));
}

function ulkeleriYukle() {
  if (!ulkeSozu) ulkeSozu = (async () => {
    const yanit = await fetch("data/ulkeler.json");
    if (!yanit.ok) throw new Error("Ülke bilgisi okunamadı");
    const veri = await yanit.json();
    if (!veri || typeof veri !== "object" || Array.isArray(veri)) throw new Error("Geçersiz ülke verisi");
    const harita = new Map();
    for (const [id, ulkeler] of Object.entries(veri)) {
      if (!/^tt\d{7,10}$/.test(id) || !Array.isArray(ulkeler) || ulkeler.some((ulke) => typeof ulke !== "string" || !ulke.trim())) {
        throw new Error("Geçersiz ülke kaydı");
      }
      harita.set(id, ulkeler);
    }
    for (const [id, [ulke]] of Object.entries(ULKE_EK_BILGILERI)) {
      if (!harita.get(id)?.length) harita.set(id, [ulke]);
    }
    return harita;
  })().catch(() => { ulkeSozu = null; return new Map(); });
  return ulkeSozu;
}

function veriGecerliMi(veri) {
  const metinListesiMi = (liste) => Array.isArray(liste) && liste.every((deger) => typeof deger === "string");
  if (!veri || !metinListesiMi(veri.etiketListesi) || !Array.isArray(veri.yapimlar) || veri.yapimlar.length === 0) {
    return false;
  }
  const kimlikler = new Set();
  return veri.yapimlar.every((yapim) => {
    if (!yapim || typeof yapim.id !== "string" || !/^tt\d{7,10}$/.test(yapim.id) || kimlikler.has(yapim.id)) return false;
    kimlikler.add(yapim.id);
    return ["film", "dizi"].includes(yapim.tip)
      && [yapim.baslik, yapim.orijinalBaslik, yapim.konu].every((metin) => typeof metin === "string" && metin.trim())
      && Number.isInteger(yapim.yil) && yapim.yil >= 1880 && yapim.yil <= 2100
      && Number.isFinite(yapim.imdb) && yapim.imdb >= 0 && yapim.imdb <= 10
      && (yapim.imdbId === undefined || yapim.imdbId === yapim.id)
      && (yapim.oy === undefined || (Number.isFinite(yapim.oy) && yapim.oy >= 0))
      && metinListesiMi(yapim.turler) && metinListesiMi(yapim.etiketler)
      && (yapim.digerAdlar === undefined || metinListesiMi(yapim.digerAdlar))
      && ["turkceBaslik", "imdbId", "wiki", "wikiEn"].every((alan) =>
        yapim[alan] === undefined || typeof yapim[alan] === "string");
  });
}

async function veriyiYukle() {
  if (!veriSozu) {
    veriSozu = (async () => {
      const yanit = await fetch("data/data.json");
      if (!yanit.ok) {
        throw new Error(`Veri dosyası okunamadı (HTTP ${yanit.status})`);
      }
      const veri = await yanit.json();
      if (!veriGecerliMi(veri)) {
        throw new Error("Veri dosyasının biçimi beklenenden farklı.");
      }
      const wikiBasliklari = new Set();
      for (const yapim of veri.yapimlar) {
        if (!yapim.wiki) continue;
        const baslik = kabaAd(yapim.wiki);
        if (wikiBasliklari.has(baslik)) ORTAK_VIKI_BASLIKLARI.add(baslik);
        wikiBasliklari.add(baslik);
      }
      if (typeof etiketListesiniAyarla === "function") etiketListesiniAyarla(veri.etiketListesi);
      if (typeof puanOrtalamasiniAyarla === "function") puanOrtalamasiniAyarla(veri.yapimlar);
      return veri.yapimlar;
    })();
    // Yeniden denemede başarısız isteği kullanma.
    veriSozu.catch(() => {
      veriSozu = null;
    });
  }
  return veriSozu;
}

function yukleniyorGoster(kapsayici, mesaj, kartSayisi = 0) {
  kapsayici.replaceChildren();

  const durum = document.createElement("p");
  durum.className = "gizli";
  durum.setAttribute("role", "status");
  durum.textContent = mesaj;
  kapsayici.append(durum);

  if (kartSayisi > 0) {
    for (let i = 0; i < kartSayisi; i++) {
      const kart = document.createElement("div");
      kart.className = "iskelet-kart";
      kart.setAttribute("aria-hidden", "true");
      ["iskelet iskelet-kisa", "iskelet iskelet-baslik", "iskelet", "iskelet iskelet-orta"].forEach((sinif) => {
        const satir = document.createElement("span");
        satir.className = sinif;
        kart.append(satir);
      });
      kapsayici.append(kart);
    }
    return;
  }

  const satirlar = document.createElement("div");
  satirlar.className = "iskelet-satirlar";
  satirlar.setAttribute("aria-hidden", "true");
  ["iskelet", "iskelet", "iskelet iskelet-orta"].forEach((sinif) => {
    const satir = document.createElement("span");
    satir.className = sinif;
    satirlar.append(satir);
  });
  kapsayici.append(satirlar);
}

function hataGoster(kapsayici, mesaj, tekrarDene) {
  kapsayici.replaceChildren();
  const kutu = document.createElement("div");
  kutu.className = "hata-kutusu";
  kutu.setAttribute("role", "alert");

  const metin = document.createElement("p");
  metin.textContent = mesaj;
  kutu.append(metin);

  if (tekrarDene) {
    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.className = "dugme dugme-kucuk";
    dugme.textContent = "Tekrar dene";
    dugme.addEventListener("click", tekrarDene);
    kutu.append(dugme);
  }
  kapsayici.append(kutu);
}

function turAnahtari(tur) {
  return tur
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "-");
}

function kabaAd(metin) {
  return String(metin)
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function basligiYaz(kap, yapim) {
  kap.append(yapim.baslik);
  if (yapim.turkceBaslik) {
    const turkce = document.createElement("span");
    turkce.className = "turkce-baslik";
    turkce.textContent = `(${yapim.turkceBaslik})`;
    kap.append(" ", turkce);
  }
}

function tamBaslik(yapim) {
  return yapim.turkceBaslik ? `${yapim.baslik} (${yapim.turkceBaslik})` : yapim.baslik;
}

function kartOlustur(yapim, secenekler = {}) {
  const kart = document.createElement("article");
  kart.className = "kart";
  kart.dataset.yapimId = yapim.id;
  if (yapim.turler.length > 0) kart.dataset.tur = turAnahtari(yapim.turler[0]);

  const ust = document.createElement("div");
  ust.className = "kart-ust";
  const tipRozet = document.createElement("span");
  tipRozet.className = "tip-rozet";
  tipRozet.textContent = yapim.tip === "dizi" ? "Dizi" : "Film";
  ust.append(tipRozet);

  const eslesmeVar = secenekler.eslesenler && secenekler.eslesenler.length > 0;
  if (eslesmeVar) {
    const eslesmeRozet = document.createElement("span");
    eslesmeRozet.className = "eslesme-rozet";
    eslesmeRozet.textContent = `${secenekler.eslesenler.length}/${secenekler.toplamKelime} ✓`;
    eslesmeRozet.setAttribute("aria-label", `${secenekler.toplamKelime} kelimeden ${secenekler.eslesenler.length} tanesi eşleşti`);
    ust.append(eslesmeRozet);
  }

  const puan = document.createElement("span");
  puan.className = "imdb-puan";
  puan.textContent = yapim.imdb.toFixed(1);
  puan.setAttribute("aria-label", `IMDb puanı ${yapim.imdb.toFixed(1)}`);
  ust.append(puan);

  const baslik = document.createElement("h3");
  basligiYaz(baslik, yapim);
  const yil = document.createElement("span");
  yil.className = "kart-yil";
  yil.textContent = String(yapim.yil);
  baslik.append(" ", yil);

  const kapak = document.createElement("div");
  kapak.className = "kart-kapak";
  kapak.append(ust, baslik);
  kart.append(kapak);
  const afis = typeof dogrulanmisAfis === "function" ? dogrulanmisAfis(yapim) : null;
  if (afis) {
    kapak.classList.add("afisli");
    const gorselKap = document.createElement("div");
    gorselKap.className = "kart-afis";
    const yerTutucu = document.createElement("span");
    yerTutucu.textContent = "Afiş";
    gorselKap.append(yerTutucu);
    kapak.append(gorselKap);
    afisGorseliniEkle(gorselKap, afis, yapim, "kart-afis-gorsel");
    const kaynak = afisKaynaginiOlustur(afis);
    kaynak.classList.add("kart-afis-kaynak");
    kart.append(kaynak);
  }

  const turler = document.createElement("ul");
  turler.className = "tur-haplari";
  turler.setAttribute("aria-label", "Türler");
  yapim.turler.forEach((tur) => {
    const madde = document.createElement("li");
    madde.textContent = tur;
    turler.append(madde);
  });

  const konu = document.createElement("p");
  konu.className = "kart-konu";
  konu.textContent = yapim.konu;

  kart.append(turler, konu);

  if (eslesmeVar) {
    const eslesmeListesi = document.createElement("ul");
    eslesmeListesi.className = "eslesmeler";
    eslesmeListesi.setAttribute("aria-label", "Eşleşen kelimeler");
    secenekler.eslesenler.forEach((kelime) => {
      const madde = document.createElement("li");
      madde.textContent = "✓ " + kelime;
      eslesmeListesi.append(madde);
    });
    kart.append(eslesmeListesi);
  }

  const alt = document.createElement("div");
  alt.className = "kart-alt";

  const detayDugme = document.createElement("button");
  detayDugme.type = "button";
  detayDugme.className = "dugme dugme-ikincil";
  detayDugme.textContent = "Detay";
  detayDugme.addEventListener("click", () => detayAc(yapim, secenekler.tumYapimlar));
  alt.append(detayDugme);

  if (secenekler.listeModu) {
    alt.append(...listeModuDugmeleri(yapim));
  } else {
    alt.append(listeDugmesiOlustur(yapim));
  }
  alt.append(favoriDugmesiOlustur(yapim));

  kart.append(alt);
  return kart;
}

function listeDugmesiOlustur(yapim) {
  const dugme = document.createElement("button");
  dugme.type = "button";
  dugme.className = "dugme dugme-ikincil";
  dugme.dataset.listeYapim = yapim.id;

  dugme.addEventListener("click", () => listeIsleminiYap(() =>
    listeyeTasi(yapim.id, hangiListede(yapim.id) ? null : "izlenecek")));

  listeDugmesiniGuncelle(dugme, hangiListede(yapim.id));
  return dugme;
}

function listeDugmesiniGuncelle(dugme, durum) {
  dugme.classList.toggle("listede", durum !== null);
  if (durum === "izlenecek") dugme.textContent = "✓ Listemde";
  else if (durum === "izleniyor") dugme.textContent = "▶ İzliyorum";
  else if (durum === "izlendi") dugme.textContent = "✓ İzledim";
  else dugme.textContent = "+ Listeme ekle";
  dugme.setAttribute("aria-pressed", String(durum !== null));
}

// Silinen kartları bellekte tutmamak için tek dinleyici kullan.
function listeDugmeleriniGuncelle() {
  const liste = listeyiGetir();
  const izlenecek = new Set(liste.izlenecek);
  const izleniyor = new Set(liste.izleniyor);
  const izlendi = new Set(liste.izlendi);
  const favoriler = new Set(liste.favoriler);
  document.querySelectorAll("[data-liste-yapim]").forEach((dugme) => {
    const id = dugme.dataset.listeYapim;
    listeDugmesiniGuncelle(dugme, izlenecek.has(id) ? "izlenecek" : izleniyor.has(id) ? "izleniyor" : izlendi.has(id) ? "izlendi" : null);
  });
  document.querySelectorAll("[data-favori-yapim]").forEach((dugme) =>
    favoriDugmesiniGuncelle(dugme, favoriler.has(dugme.dataset.favoriYapim)));
}

function favoriDugmesiniGuncelle(dugme, favoriMi) {
  dugme.textContent = favoriMi ? "♥" : "♡";
  dugme.setAttribute("aria-pressed", String(favoriMi));
  dugme.setAttribute("aria-label", favoriMi ? "Favorilerden çıkar" : "Favorilere ekle");
  dugme.title = favoriMi ? "Favorilerden çıkar" : "Favorilere ekle";
}

function favoriDugmesiOlustur(yapim) {
  const dugme = document.createElement("button");
  dugme.type = "button";
  dugme.className = "dugme dugme-ikincil favori-dugme";
  dugme.dataset.favoriYapim = yapim.id;
  favoriDugmesiniGuncelle(dugme, listeyiGetir().favoriler.includes(yapim.id));
  dugme.addEventListener("click", () => listeIsleminiYap(() => favoriyiDegistir(yapim.id)));
  return dugme;
}

function listeModuDugmeleri(yapim) {
  const durum = hangiListede(yapim.id);

  const tasiDugme = document.createElement("button");
  tasiDugme.type = "button";
  tasiDugme.className = "dugme dugme-ana";
  tasiDugme.textContent = durum === "izlendi" ? "↺ Tekrar izleyeceğim" : "✓ İzledim";
  tasiDugme.addEventListener("click", () => {
    listeIsleminiYap(() => listeyeTasi(yapim.id, durum === "izlendi" ? "izlenecek" : "izlendi"));
  });
  const izleniyorDugme = document.createElement("button");
  izleniyorDugme.type = "button";
  izleniyorDugme.className = "dugme dugme-ikincil";
  izleniyorDugme.textContent = durum === "izleniyor" ? "İzleyeceğim" : "İzliyorum";
  izleniyorDugme.addEventListener("click", () => listeIsleminiYap(() => listeyeTasi(yapim.id, durum === "izleniyor" ? "izlenecek" : "izleniyor")));

  const kaldirDugme = document.createElement("button");
  kaldirDugme.type = "button";
  kaldirDugme.className = "dugme dugme-ikincil";
  kaldirDugme.textContent = durum ? "Kaldır" : "+ İzleyeceğim";
  if (durum) kaldirDugme.setAttribute("aria-label", "İzleme listesinden kaldır");
  kaldirDugme.addEventListener("click", () => listeIsleminiYap(() => listeyeTasi(yapim.id, durum ? null : "izlenecek")));

  return [tasiDugme, izleniyorDugme, kaldirDugme];
}

async function vikipediSayfasiGetir(dil, sayfaAdi, istek = new AbortController()) {
  const adres = `https://${dil}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(sayfaAdi.replaceAll(" ", "_"))}`;
  const sayac = setTimeout(() => istek.abort(), 8000);

  try {
    const yanit = await fetch(adres, { signal: istek.signal });
    if (yanit.status === 404) return null;
    if (!yanit.ok) throw new Error(`Vikipedi yanıt vermedi (HTTP ${yanit.status})`);
    const veri = await yanit.json();
    // Anlam ayrımı sayfasıysa başka başlık dene.
    if (!veri || veri.type === "disambiguation") return null;
    return veri;
  } finally {
    clearTimeout(sayac);
  }
}

function httpsAdresi(adres) {
  try {
    const url = new URL(adres);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch (hata) {
    return null;
  }
}

function izinliAdres(adres, sunucu, yol = "/") {
  const uygun = httpsAdresi(adres);
  if (!uygun) return null;
  const url = new URL(uygun);
  return url.hostname === sunucu && !url.port && url.pathname.startsWith(yol) ? uygun : null;
}

function wikimediaGorselAdresi(adres) {
  return izinliAdres(adres, "upload.wikimedia.org", "/wikipedia/commons/")
    || izinliAdres(adres, "thumb.wikimedia.org", "/wikipedia/commons/");
}

function afisKaynaginiOlustur(afis) {
  const kaynak = document.createElement("p");
  kaynak.className = "kaynak-not";
  kaynak.textContent = [afis.sahip, afis.lisans].filter(Boolean).join(" · ") + " ";
  const adres = izinliAdres(afis.kaynak, "commons.wikimedia.org", "/wiki/File:");
  if (adres) {
    const baglanti = document.createElement("a");
    baglanti.href = adres;
    baglanti.target = "_blank";
    baglanti.rel = "noopener";
    baglanti.textContent = "Görsel kaynağı ↗";
    kaynak.append(baglanti);
  }
  const lisans = izinliAdres(afis.lisansAdresi, "creativecommons.org")
    || izinliAdres(afis.lisansAdresi, "commons.wikimedia.org", "/wiki/Template:PD-")
    || izinliAdres(afis.lisansAdresi, "www.loc.gov", "/item/");
  if (lisans) {
    const baglanti = document.createElement("a");
    baglanti.href = lisans;
    baglanti.target = "_blank";
    baglanti.rel = "noopener";
    baglanti.textContent = " Kullanım koşulları ↗";
    kaynak.append(baglanti);
  }
  return kaynak;
}

function afisGorseliniEkle(kap, afis, yapim, sinif = "detay-gorsel") {
  const adres = wikimediaGorselAdresi(afis.gorsel);
  if (!adres) return false;
  const gorsel = document.createElement("img");
  gorsel.className = sinif;
  gorsel.alt = `${tamBaslik(yapim)} (${yapim.yil}) afişi`;
  gorsel.loading = "lazy";
  gorsel.decoding = "async";
  gorsel.referrerPolicy = "no-referrer";
  if (Number.isFinite(afis.genislik) && afis.genislik > 0 && Number.isFinite(afis.yukseklik) && afis.yukseklik > 0) {
    gorsel.width = afis.genislik;
    gorsel.height = afis.yukseklik;
  }
  const not = kap.querySelector("span");
  const kapakBaslik = kap.querySelector(".alternatif-kapak-baslik");
  gorsel.addEventListener("load", () => {
    if (not) not.hidden = true;
    if (kapakBaslik) kapakBaslik.hidden = true;
  }, { once: true });
  gorsel.addEventListener("error", () => {
    gorsel.remove();
    if (not) { not.hidden = false; not.textContent = "Afiş yüklenemedi"; }
    if (kapakBaslik) kapakBaslik.hidden = false;
  }, { once: true });
  gorsel.src = adres;
  kap.append(gorsel);
  return true;
}

async function commonsGorseliniDogrula(adres, istek) {
  const gorsel = wikimediaGorselAdresi(adres);
  if (!gorsel) return null;
  try {
    const parcalar = new URL(gorsel).pathname.split("/");
    const dosya = decodeURIComponent(parcalar.includes("thumb") ? parcalar.at(-2) : parcalar.at(-1));
    return await commonsDosyasiniDogrula(dosya, istek, gorsel);
  } catch (hata) { return null; }
}

async function commonsDosyasiniDogrula(dosya, istek, gorsel = null) {
  if (typeof dosya !== "string" || !/\.(?:jpe?g|png|webp)$/i.test(dosya) || /[|\r\n]/.test(dosya)) return null;
  try {
    const sorgu = new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*",
      prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "320",
      iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist",
      titles: "File:" + dosya });
    const sinyal = AbortSignal.any([istek.signal, AbortSignal.timeout(4000)]);
    const yanit = await fetch("https://commons.wikimedia.org/w/api.php?" + sorgu, { signal: sinyal });
    if (!yanit.ok) return null;
    const veri = await yanit.json();
    const bilgi = veri.query?.pages?.[0]?.imageinfo?.[0];
    const meta = bilgi?.extmetadata;
    const lisans = meta?.LicenseShortName?.value;
    const sahip = String(meta?.Artist?.value || "").replace(/<[^>]*>/g, "").trim();
    const kaynak = izinliAdres(bilgi?.descriptionurl, "commons.wikimedia.org", "/wiki/File:");
    const lisansAdresi = izinliAdres(meta?.LicenseUrl?.value, "creativecommons.org");
    const orijinal = wikimediaGorselAdresi(bilgi?.url);
    if (!kaynak || !orijinal || typeof lisans !== "string") return null;
    const lisansYolu = lisansAdresi ? new URL(lisansAdresi).pathname : "";
    const acikLisans = /^CC BY(?:-SA)?\s+\d/i.test(lisans) && /^\/licenses\/by(?:-sa)?\//i.test(lisansYolu) && sahip;
    const cc0 = /^CC0/i.test(lisans) && lisansYolu.startsWith("/publicdomain/zero/");
    const kamuMali = /^(?:Public domain|PDM)/i.test(lisans) && lisansYolu.startsWith("/publicdomain/mark/");
    if (!acikLisans && !cc0 && !kamuMali) return null;
    const kaynakDosya = decodeURIComponent(new URL(orijinal).pathname.split("/").at(-1));
    if (kaynakDosya.replaceAll("_", " ") !== dosya.replaceAll("_", " ")) return null;
    const resimAdresi = gorsel || wikimediaGorselAdresi(bilgi.thumburl);
    if (!resimAdresi) return null; // Tam boy görseli otomatik indirme.
    return { gorsel: resimAdresi, kaynak, lisans, lisansAdresi, sahip,
      genislik: bilgi.thumbwidth, yukseklik: bilgi.thumbheight };
  } catch (hata) {
    return null; // Lisansı doğrulanmazsa yalnızca özeti göster.
  }
}

// Başlık veya yıl uyuşmazsa özeti gösterme.
// Türkçe sayfa yoksa yalnızca İngilizce sayfanın bağlantısını ver.
async function vikipediOzetiGetir(yapim, istek = new AbortController()) {
  const ortakSayfa = yapim.wiki && ORTAK_VIKI_BASLIKLARI.has(kabaAd(yapim.wiki));
  if (yapim.wiki && !ortakSayfa) {
    const [sayfa, yerelDetay] = await Promise.all([vikipediSayfasiGetir("tr", yapim.wiki, istek),
      typeof yerelYapimBilgisiGetir === "function" ? yerelYapimBilgisiGetir(yapim) : null]);
    const beklenenAd = kabaAd(yapim.wiki);
    const sayfaAdi = sayfa?.titles?.normalized || sayfa?.title;
    const ayniAd = !sayfaAdi || [beklenenAd, ...[yapim.baslik, yapim.turkceBaslik, yapim.orijinalBaslik].filter(Boolean).map(kabaAd)].includes(kabaAd(sayfaAdi));
    const yil = String(sayfa?.description || "").match(/\b(?:19|20)\d{2}\b/);
    const kimlikUyumlu = yerelDetay !== false && (!yerelDetay?.qid || !sayfa?.wikibase_item || yerelDetay.qid === sayfa.wikibase_item);
    if (kimlikUyumlu && ayniAd && (!yil || Number(yil[0]) === yapim.yil) && typeof sayfa?.extract === "string" && sayfa.extract.trim()) {
      return {
        turkce: true,
        ozet: sayfa.extract,
        gorsel: wikimediaGorselAdresi(sayfa.thumbnail?.source),
        // Görsel yüklenirken metin kaymasın diye yer ayır.
        gorselGenislik: sayfa.thumbnail?.width,
        gorselYukseklik: sayfa.thumbnail?.height,
        adres: izinliAdres(sayfa.content_urls?.desktop?.page, "tr.wikipedia.org", "/wiki/")
          || `https://tr.wikipedia.org/wiki/${encodeURIComponent(yapim.wiki.replaceAll(" ", "_"))}`,
      };
    }
  }
  const ingilizceAdres = yapim.wikiEn
    ? `https://en.wikipedia.org/wiki/${encodeURIComponent(yapim.wikiEn.replaceAll(" ", "_"))}`
    : null;
  return { turkce: false, ingilizceAdres, ortakSayfa };
}

let detayVikiIstegi = null;
let detayZenginIstegi = null;
const vikiOnbellegi = new Map();
const VIKI_ONBELLEK_SINIRI = 32;

function detayIsteginiIptalEt() {
  detayVikiIstegi?.abort();
  detayVikiIstegi = null;
}

function detayAc(yapim, tumYapimlar) {
  const pencere = document.getElementById("detay");
  const icerik = document.getElementById("detay-icerik");
  if (!pencere || !icerik) return;

  detayIsteginiIptalEt();
  detayZenginIstegi?.abort();
  icerik.replaceChildren();

  const ust = document.createElement("div");
  ust.className = "detay-ust";
  const bilgi = document.createElement("div");
  bilgi.className = "detay-bilgi";

  const baslik = document.createElement("h2");
  baslik.id = "detay-baslik";
  baslik.tabIndex = -1;
  basligiYaz(baslik, yapim);

  const meta = document.createElement("p");
  meta.className = "detay-meta";
  const metaParcalari = [
    yapim.tip === "dizi" ? "Dizi" : "Film",
    String(yapim.yil),
    `★ IMDb ${yapim.imdb.toFixed(1)}`,
    yapim.turler.join(", "),
  ].filter((parca) => parca !== "");
  metaParcalari.forEach((parca) => {
    const span = document.createElement("span");
    span.textContent = parca;
    meta.append(span);
  });

  bilgi.append(baslik);
  const gosterilenAdlar = [yapim.baslik, yapim.turkceBaslik].filter(Boolean).map(kabaAd);
  if (yapim.orijinalBaslik && !gosterilenAdlar.includes(kabaAd(yapim.orijinalBaslik))) {
    const orijinal = document.createElement("p");
    orijinal.className = "detay-orijinal";
    orijinal.textContent = `Orijinal adı: ${yapim.orijinalBaslik}`;
    bilgi.append(orijinal);
  }
  bilgi.append(meta);
  const afis = document.createElement("div");
  afis.className = "detay-afis";
  afis.dataset.tur = turAnahtari(yapim.turler[0] || "Dram");
  const afisNotu = document.createElement("span");
  afisNotu.textContent = "Alternatif kapak";
  afisNotu.className = "alternatif-kapak-not";
  const kapakBaslik = document.createElement("strong");
  kapakBaslik.className = "alternatif-kapak-baslik";
  kapakBaslik.setAttribute("aria-hidden", "true");
  kapakBaslik.textContent = yapim.baslik;
  afis.dataset.desen = String(Number(yapim.id.at(-1)) % 3);
  afis.append(kapakBaslik, afisNotu);
  ust.append(afis, bilgi);
  const sabitAfis = typeof dogrulanmisAfis === "function" ? dogrulanmisAfis(yapim) : null;
  if (sabitAfis && afisGorseliniEkle(afis, sabitAfis, yapim)) bilgi.append(afisKaynaginiOlustur(sabitAfis));
  ulkeleriYukle().then((harita) => {
    if (!bilgi.isConnected) return;
    const ulkeler = harita.get(yapim.imdbId || yapim.id);
    if (ulkeler?.length) {
      const ulke = document.createElement("span");
      ulke.textContent = ulkeler.join(" · ");
      meta.append(ulke);
        const ek = ULKE_EK_BILGILERI[yapim.id];
        if (ek) {
          const kaynak = document.createElement("a");
          kaynak.href = ek[1];
          kaynak.target = "_blank";
          kaynak.rel = "noopener noreferrer";
          kaynak.textContent = "Ülke kaynağı ↗";
          meta.append(kaynak);
        }
    }
  });
  sureleriYukle().then(({ filmler, diziler }) => {
    if (!bilgi.isConnected) return;
    const dakika = (yapim.tip === "film" ? filmler : diziler).get(yapim.id);
    if (!dakika) return;
    const sure = document.createElement("span");
    sure.textContent = yapim.tip === "film" ? `${dakika} dk (IMDb)` : `IMDb süresi: ${dakika} dk`;
    meta.append(sure);
  });

  const konuBolum = detayBolumuOlustur("Konusu");
  const konu = document.createElement("p");
  konu.textContent = yapim.konu;
  konuBolum.append(konu);
  const ekKonu = typeof aramaEkBilgisi === "function" ? aramaEkBilgisi(yapim) : null;
  if (ekKonu) {
    const ek = document.createElement("p");
    ek.textContent = ekKonu.konu;
    const kaynak = document.createElement("a");
    kaynak.href = ekKonu.kaynak;
    kaynak.target = "_blank";
    kaynak.rel = "noopener noreferrer";
    kaynak.textContent = "Konu kaynağı ↗";
    konuBolum.append(ek, kaynak);
  }

  const etiketBolum = detayBolumuOlustur("Anahtar kelimeler");
  const etiketListesi = document.createElement("ul");
  etiketListesi.className = "etiket-listesi";
  yapim.etiketler.forEach((etiket) => {
    const madde = document.createElement("li");
    madde.textContent = etiket;
    etiketListesi.append(madde);
  });
  etiketBolum.append(etiketListesi);

  const vikiBolum = detayBolumuOlustur("Vikipedi özeti");
  const vikiKapsayici = document.createElement("div");
  vikiBolum.append(vikiKapsayici);

  icerik.append(ust, konuBolum, etiketBolum, vikiBolum);
  const ekBilgiBolum = detayBolumuOlustur("Yapım bilgileri");
  const ekBilgi = document.createElement("div");
  ekBilgiBolum.append(ekBilgi);
  icerik.append(ekBilgiBolum);

  // Listem’de arşivin tamamını yalnızca benzer yapımlar için yükle.
  if (typeof benzerleriBul === "function" && (Array.isArray(tumYapimlar) || typeof tumYapimlar === "function")) {
    const benzerBolum = detayBolumuOlustur("Benzer yapımlar");
    const benzerleriGoster = (arsiv) => {
      if (typeof tumYapimlar === "function" && !benzerBolum.isConnected) return;
      const benzerler = benzerleriBul(yapim, arsiv, 4);
      if (!benzerler.length) { benzerBolum.remove(); return; }
      const eskiListe = benzerBolum.querySelector(".benzer-durum");
      eskiListe?.remove();
      const benzerListe = document.createElement("ul");
      benzerListe.className = "benzer-liste";
      benzerler.forEach((benzer) => {
        const madde = document.createElement("li");
        const dugme = document.createElement("button");
        dugme.type = "button";
        const ad = document.createElement("span");
        basligiYaz(ad, benzer);
        const yil = document.createElement("span");
        yil.className = "kart-yil";
        yil.textContent = String(benzer.yil);
        ad.append(" ", yil);
        const puan = document.createElement("span");
        puan.className = "imdb-puan";
        puan.textContent = benzer.imdb.toFixed(1);
        dugme.append(ad, puan);
        dugme.addEventListener("click", () => detayAc(benzer, arsiv));
        madde.append(dugme);
        benzerListe.append(madde);
      });
      benzerBolum.append(benzerListe);
      if (!benzerBolum.isConnected) icerik.append(benzerBolum);
    };
    if (typeof tumYapimlar === "function") {
      const durum = document.createElement("p");
      durum.className = "kaynak-not benzer-durum";
      durum.textContent = "Benzer yapımlar yükleniyor…";
      benzerBolum.append(durum);
      icerik.append(benzerBolum);
      tumYapimlar().then(benzerleriGoster).catch(() => {
        if (benzerBolum.isConnected) durum.textContent = "Benzer yapımlar yüklenemedi.";
      });
    } else {
      benzerleriGoster(tumYapimlar);
    }
  }

  const dugmeler = document.createElement("div");
  dugmeler.className = "detay-dugmeler";
  dugmeler.append(listeDugmesiOlustur(yapim), favoriDugmesiOlustur(yapim));
  const imdbLink = document.createElement("a");
  imdbLink.className = "dugme dugme-ikincil";
  imdbLink.target = "_blank";
  imdbLink.rel = "noopener";
  imdbLink.textContent = "IMDb'de aç ↗";
  imdbLink.href = yapim.imdbId
    ? `https://www.imdb.com/title/${encodeURIComponent(yapim.imdbId)}/`
    : `https://www.imdb.com/find/?q=${encodeURIComponent(yapim.orijinalBaslik)}`;
  dugmeler.append(imdbLink);
  icerik.append(dugmeler);

  if (!pencere.open) pencere.showModal();
  pencere.scrollTop = 0;
  baslik.focus({ preventScroll: true });

  vikipediBolumunuDoldur(yapim, vikiKapsayici, ust);
  detayZenginBilgiyiDoldur(yapim, ekBilgi);
}

async function detayZenginBilgiyiDoldur(yapim, kap) {
  if (typeof zenginYapimBilgisiGetir !== "function") { kap.textContent = "Ek bilgi yok."; return; }
  const istek = new AbortController();
  detayZenginIstegi = istek;
  const guncel = () => detayZenginIstegi === istek && !istek.signal.aborted && kap.isConnected;
  const durum = document.createElement("p");
  durum.className = "kaynak-not";
  durum.setAttribute("role", "status");
  durum.textContent = "Yapım bilgileri aranıyor…";
  kap.append(durum);
  try {
    const veri = await zenginYapimBilgisiGetir(yapim, istek);
    if (!guncel()) return;
    kap.replaceChildren();
    if (!veri) { durum.textContent = "Yapım bilgileri doğrulanamadı."; kap.append(durum); return; }
    const alanlar = [
      [yapim.tip === "film" ? "Süre" : "Süre (Wikidata)", veri.sure ? `${Math.round(veri.sure)} dk` : null],
      ["Sezon", veri.sezon], ["Bölüm", veri.bolum],
      ["Yönetmen", veri.yonetmenler.join(", ")], ["Oyuncular (seçili)", veri.oyuncular.join(", ")],
      ["Karakterler (seçili)", (veri.karakterler || []).join(", ")],
    ].filter(([, deger]) => deger != null && deger !== "");
    if (alanlar.length) {
      const liste = document.createElement("dl");
      liste.className = "detay-ozellikler";
      for (const [ad, deger] of alanlar) {
        const terim = document.createElement("dt");
        const bilgi = document.createElement("dd");
        terim.textContent = ad;
        bilgi.textContent = String(deger);
        liste.append(terim, bilgi);
      }
      kap.append(liste);
    } else { durum.textContent = "Süre veya kadro bilgisi eksik."; kap.append(durum); }
    const kaynak = document.createElement("p");
    kaynak.className = "kaynak-not";
    kaynak.textContent = "IMDb kimliğiyle eşleşen ";
    const link = document.createElement("a");
    link.href = "https://www.wikidata.org/wiki/" + veri.qid;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Wikidata kaydı ↗";
    kaynak.append(link);
      if (veri.kaynakTarihi) kaynak.append(" · Yerel veri (" + veri.kaynakTarihi + ")");
    kap.append(kaynak);
  } catch (hata) {
    if (guncel()) durum.textContent = "Yapım bilgileri yüklenemedi.";
  }
}

function detayBolumuOlustur(baslikMetni) {
  const bolum = document.createElement("section");
  bolum.className = "detay-bolum";
  const baslik = document.createElement("h3");
  baslik.textContent = baslikMetni;
  bolum.append(baslik);
  return bolum;
}

async function vikipediBolumunuDoldur(yapim, kapsayici, ustAlan) {
  detayIsteginiIptalEt();
  const istek = new AbortController();
  detayVikiIstegi = istek;
  const guncelMi = () => detayVikiIstegi === istek && kapsayici.isConnected
    && document.getElementById("detay")?.open;
  yukleniyorGoster(kapsayici, "Vikipedi özeti yükleniyor…");
  try {
    let sonuc = vikiOnbellegi.get(yapim.id);
    if (!sonuc) sonuc = await vikipediOzetiGetir(yapim, istek);
    if (!guncelMi()) return;
    if (istek.signal.aborted) throw new DOMException("Vikipedi zaman aşımı", "AbortError");
    if (sonuc.turkce) {
      vikiOnbellegi.delete(yapim.id);
      vikiOnbellegi.set(yapim.id, sonuc);
      if (vikiOnbellegi.size > VIKI_ONBELLEK_SINIRI) vikiOnbellegi.delete(vikiOnbellegi.keys().next().value);
    }
    kapsayici.replaceChildren();

    if (!sonuc.turkce) {
      const not = document.createElement("p");
      not.className = "kaynak-not";
      not.textContent = sonuc.ortakSayfa ? "Türkçe Vikipedi sayfası birden fazla yapımı anlatıyor. "
        : "Türkçe Vikipedi özeti yok. ";
      if (sonuc.ingilizceAdres) {
        const link = document.createElement("a");
        link.href = sonuc.ingilizceAdres;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "İngilizce Vikipedi ↗";
        not.append(link);
      }
      kapsayici.append(not);
      return;
    }

    const ozet = document.createElement("p");
    ozet.textContent = sonuc.ozet;
    const kaynak = document.createElement("p");
    kaynak.className = "kaynak-not";
    kaynak.textContent = "Kaynak: Vikipedi (CC BY-SA) ";
    if (sonuc.adres) {
      const link = document.createElement("a");
      link.href = sonuc.adres;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = "Sayfayı aç ↗";
      kaynak.append(link);
    }
    kapsayici.append(ozet, kaynak);

    if (sonuc.gorsel) {
      const gorselBilgisi = sonuc.gorselBilgisi || await commonsGorseliniDogrula(sonuc.gorsel, istek);
      if (!guncelMi() || !gorselBilgisi) return;
      sonuc.gorselBilgisi = gorselBilgisi;
      const gorsel = document.createElement("img");
      gorsel.className = "detay-gorsel";
      gorsel.alt = `${tamBaslik(yapim)}, ${yapim.yil} için Vikipedi görseli`;
      gorsel.loading = "lazy";
      gorsel.decoding = "async";
      gorsel.referrerPolicy = "no-referrer";
      if (Number.isFinite(sonuc.gorselGenislik) && sonuc.gorselGenislik > 0
        && Number.isFinite(sonuc.gorselYukseklik) && sonuc.gorselYukseklik > 0) {
        gorsel.width = sonuc.gorselGenislik;
        gorsel.height = sonuc.gorselYukseklik;
      }
      const afis = ustAlan.querySelector(".detay-afis");
      const gorselKaynak = document.createElement("p");
      gorselKaynak.className = "kaynak-not";
      gorselKaynak.textContent = [gorselBilgisi.sahip, gorselBilgisi.lisans].filter(Boolean).join(" · ") + " ";
      const dosyaLink = document.createElement("a");
      dosyaLink.href = gorselBilgisi.kaynak;
      dosyaLink.target = "_blank";
      dosyaLink.rel = "noopener";
      dosyaLink.textContent = "Görsel kaynağı ↗";
      gorselKaynak.append(dosyaLink);
      if (gorselBilgisi.lisansAdresi) {
        const lisansLink = document.createElement("a");
        lisansLink.href = gorselBilgisi.lisansAdresi;
        lisansLink.target = "_blank";
        lisansLink.rel = "noopener";
        lisansLink.textContent = " Lisans ↗";
        gorselKaynak.append(lisansLink);
      }
      gorsel.addEventListener("error", () => { gorsel.remove(); gorselKaynak.remove(); }, { once: true });
      gorsel.src = gorselBilgisi.gorsel;
      if (afis) {
        const sekil = document.createElement("figure");
        sekil.className = "viki-gorsel";
        sekil.append(gorsel);
        kapsayici.append(sekil);
      }
      else ustAlan.prepend(gorsel);
      kapsayici.append(gorselKaynak);
    }
  } catch (hata) {
    if (!guncelMi()) return;
    const mesaj = istek.signal.aborted || hata.name === "AbortError"
      ? "Vikipedi yanıt vermedi. Bağlantını kontrol et."
      : "Vikipedi'ye ulaşılamıyor.";
    hataGoster(kapsayici, mesaj, () => vikipediBolumunuDoldur(yapim, kapsayici, ustAlan));
  }
}

function detayPenceresiniHazirla() {
  const pencere = document.getElementById("detay");
  const kapatDugme = document.getElementById("detay-kapat");
  if (!pencere || !kapatDugme) return;

  kapatDugme.addEventListener("click", () => pencere.close());

  pencere.addEventListener("click", (olay) => {
    if (olay.target === pencere) pencere.close();
  });
  pencere.addEventListener("close", () => {
    if (pencere.open) return;
    detayIsteginiIptalEt();
    detayZenginIstegi?.abort();
    document.getElementById("detay-icerik")?.replaceChildren();
  });
}

// Hareket azaltılmışsa veya destek yoksa bölümleri gizleme.

function kaydirincaBelirmeyiKur() {
  const ogeler = document.querySelectorAll("[data-belir]");
  const hareketAzaltilmis = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (ogeler.length === 0 || hareketAzaltilmis || !("IntersectionObserver" in window)) return;

  const gozlemci = new IntersectionObserver(
    (girdiler) => {
      girdiler.forEach((girdi) => {
        if (girdi.isIntersecting) {
          girdi.target.classList.add("gorundu");
          gozlemci.unobserve(girdi.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  ogeler.forEach((oge) => {
    oge.classList.add("belir-bekliyor");
    gozlemci.observe(oge);
  });
}

document.addEventListener("liste-degisti", listeDugmeleriniGuncelle);
window.addEventListener("storage", (olay) => {
  if (olay.key === DEPO_ANAHTARLARI.liste || olay.key === null) {
    listeSayaciniGuncelle();
    document.dispatchEvent(new CustomEvent("liste-degisti"));
  }
});
menuyuHazirla();
kaydirincaBelirmeyiKur();
ustBariHazirla();
temaDugmesiniHazirla();
detayPenceresiniHazirla();
listeSayaciniGuncelle();
