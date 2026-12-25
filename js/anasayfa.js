const SAYFA_BASINA_SONUC = 12;
const EN_FAZLA_KELIME = 20;
const EN_UZUN_KELIME = 40;
const EN_UZUN_CUMLE = 300; // HTML’deki maxlength ile aynı olmalı.
const DIZIN_PARCA_BOYU = 20;
const VIRGUL_AYIRACI = /(?<!\d),|,(?!\d|$)/;

const RUH_HALLERI = {
  eglence: ["kafa dağıtmalık", "eğlenceli"], gizem: ["kafa yakan", "ters köşe", "zihin oyunları"],
  duygu: ["ağlatan", "duygusal"], gerilim: ["gerilimli", "karanlık"], uzay: ["uzay", "bilim kurgu"], yerli: ["türk yapımı"],
};

const DEMO_KELIMELERI = ["hacker", "aksiyon"];

const CARK_TURLERI = ["Komedi", "Korku", "Bilim Kurgu", "Dram", "Aksiyon", "Animasyon"];
const CARK_ARAMA_ADAYI = 24;

const TIP_ADLARI = { hepsi: "yapım", film: "film", dizi: "dizi" };

let seciliTip = tipTercihiniOku();
let tumYapimlar = [];
let etiketSozlugu = [];
let seciliEtiketler = [];
let aramaCumlesi = "";
let aramaDizini = null;
let dizinKurucusu = null;
let sonAramaSonuclari = [];
let sonAramaKelimeSayisi = 0;
let gosterilenSonucSayisi = 0;
let seciliOneriSirasi = -1;
let aramaTurleri = new Set();
let sonAramaHesabi = null;
let sonHaricHesabi = null;

const aramaFormu = document.getElementById("arama-formu");
const anahtarInput = document.getElementById("anahtar-input");
const seciliListe = document.getElementById("secili-etiketler");
const oneriListesi = document.getElementById("oneri-listesi");
const aramaHata = document.getElementById("arama-hata");
const etiketKutusu = document.getElementById("etiket-kutusu");
const tipSecici = document.getElementById("tip-secici");
const ruhHaliKutusu = document.getElementById("ruh-hali");
const sonuclarBolumu = document.getElementById("sonuclar-bolumu");
const sonuclarKapsayici = document.getElementById("sonuclar");
const sonucDurum = document.getElementById("sonuc-durum");
const dahaFazlaDugme = document.getElementById("daha-fazla");
const rastgeleDugme = document.getElementById("rastgele-dugme");
const carkBolumu = document.getElementById("sans-carki");
const carkKap = document.getElementById("cark-kap");
let sansCarki = null;

function etiketEkle(hamMetin) {
  let metin = hamMetin.trim().replace(/\s+/g, " ");
  if (metin === "") return false;

  const haric = metin.startsWith("-");
  if (haric) metin = metin.slice(1).trim();
  if (metin.length < 2 || !sadelestir(metin)) {
    hataYaz("Kelime en az 2 harf olmalı.");
    return false;
  }
  if (metin.length > EN_UZUN_KELIME) {
    hataYaz(`Kelime en fazla ${EN_UZUN_KELIME} harf olabilir.`);
    return false;
  }

  const zatenVar = seciliEtiketler.some((etiket) => sadelestir(etiket.metin) === sadelestir(metin));
  if (zatenVar) {
    hataYaz(`"${metin}" zaten listede.`);
    return false;
  }
  if (seciliEtiketler.length >= EN_FAZLA_KELIME) {
    hataYaz(`En fazla ${EN_FAZLA_KELIME} kelime ekleyebilirsin.`);
    return false;
  }

  seciliEtiketler.push({ metin: metin.toLocaleLowerCase("tr-TR"), haric });
  hataYaz("");
  etiketleriCiz();
  return true;
}

function etiketSil(sira) {
  seciliEtiketler.splice(sira, 1);
  etiketleriCiz();
  anahtarInput.focus();
}

// “Bilim kurgu” etikettir. Listede olmayan çok kelimeli ifadeler cümle sayılır.
function cumleMi(hamMetin) {
  const metin = hamMetin.trim();
  if (metin.startsWith("-")) return false;
  if (VIRGUL_AYIRACI.test(metin) && !dogalVirgulMu(metin)) return false;
  if (metin.split(/\s+/).length < 2) return false;
  const sade = sadelestir(metin);
  return !etiketListesi.has(sade) && !aramaTurleri.has(sade);
}

function dogalVirgulMu(metin) {
  // Cümledeki, yapım adındaki ve ondalık sayılardaki virgülleri koru.
  const parcalar = metin.split(VIRGUL_AYIRACI);
  return parcalar.some((parca) => parca.trim().split(/\s+/).length > 3)
    || sorguNiyetiniCoz(metin).kosulVar
    || tumYapimlar.some((yapim) => yapiminAdlari(yapim).some((ad) => ad.includes(",") && sadelestir(ad).startsWith(sadelestir(metin))));
}

function cumleyiAyarla(hamMetin) {
  if (!sadelestir(hamMetin) || hamMetin.length > EN_UZUN_CUMLE) {
    hataYaz(`Geçerli bir cümle yaz. En fazla ${EN_UZUN_CUMLE} karakter.`);
    return false;
  }
  aramaCumlesi = hamMetin.trim().replace(/\s+/g, " ");
  hataYaz("");
  etiketleriCiz();
  return true;
}

function cumleyiSil() {
  aramaCumlesi = "";
  etiketleriCiz();
  anahtarInput.focus();
}

function yaziliMetniEkle() {
  const metin = anahtarInput.value;
  if (metin.trim() === "") return true;
  const eklendi = cumleMi(metin) ? cumleyiAyarla(metin) : etiketEkle(metin);
  if (!eklendi) return false;
  anahtarInput.value = "";
  return true;
}

function etiketleriCiz() {
  if (!sonuclarBolumu.hidden && tumYapimlar.length > 0) {
    sonuclarBolumu.hidden = true;
    sonuclarKapsayici.replaceChildren();
    sonAramaSonuclari = [];
    gosterilenSonucSayisi = 0;
    dahaFazlaDugme.hidden = true;
    adresiGuncelle({ aramaDahil: false });
  }
  seciliListe.replaceChildren();
  if (aramaCumlesi) {
    seciliListe.append(etiketElemaniOlustur({ metin: aramaCumlesi, cumle: true }, cumleyiSil));
  }
  seciliEtiketler.forEach((etiket, sira) => {
    seciliListe.append(etiketElemaniOlustur(etiket, () => etiketSil(sira)));
  });
  etiketKutusu.scrollTop = etiketKutusu.scrollHeight;
  if (sansCarki) sansCarki.kategorileriYenile();
}

function etiketElemaniOlustur(etiket, silinince) {
  const madde = document.createElement("li");
  madde.className = "etiket";
  madde.classList.toggle("haric", Boolean(etiket.haric));
  madde.classList.toggle("cumle-etiketi", Boolean(etiket.cumle));

  const yazi = document.createElement("span");
  if (etiket.cumle) yazi.textContent = `💬 ${etiket.metin}`;
  else yazi.textContent = etiket.haric ? `hariç: ${etiket.metin}` : etiket.metin;
  madde.append(yazi);

  if (silinince) {
    const silDugme = document.createElement("button");
    silDugme.type = "button";
    silDugme.className = "etiket-sil";
    silDugme.textContent = "×";
    silDugme.setAttribute("aria-label", etiket.cumle ? "Cümleyi kaldır" : `${etiket.metin} kelimesini kaldır`);
    silDugme.addEventListener("click", silinince);
    madde.append(silDugme);
  }
  return madde;
}

function hataYaz(mesaj) {
  aramaHata.textContent = mesaj;
}

function onerileriGoster() {
  const yazilan = anahtarInput.value;
  const haricMi = yazilan.trim().startsWith("-");
  const oneriler = etiketOnerileri(etiketSozlugu, yazilan.trim());

  oneriListesi.replaceChildren();
  seciliOneriSirasi = -1;
  anahtarInput.removeAttribute("aria-activedescendant");

  if (oneriler.length === 0) {
    oneriListesi.hidden = true;
    anahtarInput.setAttribute("aria-expanded", "false");
    return;
  }

  oneriler.forEach((kayit, sira) => {
    const madde = document.createElement("li");
    madde.setAttribute("role", "option");
    madde.setAttribute("aria-selected", "false");
    madde.id = `oneri-${sira}`;
    madde.dataset.deger = (haricMi ? "-" : "") + kayit.etiket;

    const ad = document.createElement("span");
    ad.textContent = (haricMi ? "hariç: " : "") + kayit.etiket;
    const sayi = document.createElement("span");
    sayi.className = "oneri-sayi";
    sayi.textContent = `${kayit.adet} yapım`;
    madde.append(ad, sayi);

    // Öneriyi, kutu odağını kaybetmeden seç.
    madde.addEventListener("mousedown", (olay) => {
      olay.preventDefault();
      oneriyiSec(madde.dataset.deger);
    });
    oneriListesi.append(madde);
  });

  oneriListesi.hidden = false;
  anahtarInput.setAttribute("aria-expanded", "true");
}

function onerileriGizle() {
  oneriListesi.hidden = true;
  anahtarInput.setAttribute("aria-expanded", "false");
  anahtarInput.removeAttribute("aria-activedescendant");
  seciliOneriSirasi = -1;
}

function oneriyiSec(deger) {
  if (etiketEkle(deger)) anahtarInput.value = "";
  onerileriGizle();
  anahtarInput.focus();
}

function oneriVurgula(yon) {
  const maddeler = oneriListesi.querySelectorAll("li");
  if (oneriListesi.hidden || maddeler.length === 0) return;

  seciliOneriSirasi = seciliOneriSirasi === -1
    ? (yon < 0 ? maddeler.length - 1 : 0)
    : (seciliOneriSirasi + yon + maddeler.length) % maddeler.length;
  maddeler.forEach((madde, sira) => {
    const secili = sira === seciliOneriSirasi;
    madde.classList.toggle("secili", secili);
    madde.setAttribute("aria-selected", String(secili));
  });
  anahtarInput.setAttribute("aria-activedescendant", maddeler[seciliOneriSirasi].id);
}

function tipHavuzu() {
  return tipeGoreSuz(tumYapimlar, seciliTip);
}

function tipSeciciyiGuncelle() {
  tipSecici.querySelectorAll('input[name="tip"]').forEach((secenek) => {
    secenek.checked = secenek.value === seciliTip;
  });
}

function tipiDegistir(yeniTip) {
  if (!TIP_SECENEKLERI.includes(yeniTip)) return;
  seciliTip = yeniTip;
  tipTercihiniKaydet(seciliTip);
  tipSeciciyiGuncelle();
  if (!sonuclarBolumu.hidden && aramaVarMi()) aramayiYap({ kaydir: false, taslagiEkle: false });
  else adresiGuncelle({ aramaDahil: false });
  if (sansCarki) sansCarki.kategorileriYenile();
}

function aramaVarMi() {
  return aramaCumlesi !== "" || seciliEtiketler.some((etiket) => !etiket.haric);
}

function dizinKurucusunuGetir() {
  if (!dizinKurucusu) dizinKurucusu = aramaDiziniKurucusu(tumYapimlar, DIZIN_PARCA_BOYU);
  return dizinKurucusu;
}

function aramaDiziniGetir() {
  if (!aramaDizini) aramaDizini = dizinKurucusunuGetir().bitir();
  return aramaDizini;
}

// Sayfa donmasın diye dizini parça parça kur.
// Arama erken başlarsa kalan kısmı hemen tamamla.
function diziniBostaKur() {
  const bostaCalistir = window.requestIdleCallback?.bind(window) || ((gorev) => setTimeout(gorev, 50));

  function parcaKur(zaman) {
    if (aramaDizini) return;
    do {
      if (dizinKurucusunuGetir().adim()) { aramaDizini = dizinKurucusu.bitir(); return; }
    } while (zaman?.timeRemaining() > 10);
    bostaCalistir(parcaKur);
  }
  bostaCalistir(parcaKur);
}

function istenmeyenIdler() {
  const haricler = haricKelimeler();
  const anahtar = JSON.stringify(haricler);
  if (sonHaricHesabi?.anahtar === anahtar && sonHaricHesabi.veri === tumYapimlar) return sonHaricHesabi.idler;
  const idler = new Set(haricler.length ? yapimlariAra(tumYapimlar,
    haricler.map((metin) => ({ metin, haric: false }))).map((sonuc) => sonuc.yapim.id) : []);
  sonHaricHesabi = { anahtar, veri: tumYapimlar, idler };
  return idler;
}

function aramaSonuclariniHesapla() {
  const anahtar = JSON.stringify([seciliTip, aramaCumlesi, seciliEtiketler]);
  if (sonAramaHesabi?.anahtar === anahtar && sonAramaHesabi.veri === tumYapimlar) return sonAramaHesabi.hesap;
  const hesap = aramayiHesapla();
  sonAramaHesabi = { anahtar, veri: tumYapimlar, hesap };
  return hesap;
}

function aramayiHesapla() {
  if (!aramaCumlesi) {
    return {
      sonuclar: yapimlariAra(tipHavuzu(), seciliEtiketler),
      kelimeSayisi: seciliEtiketler.filter((etiket) => !etiket.haric).length,
    };
  }

  const ekKelimeler = seciliEtiketler.filter((etiket) => !etiket.haric).map((etiket) => etiket.metin);
  const sorgu = [aramaCumlesi, ...ekKelimeler].join(" ");
  const niyet = sorguNiyetiniCoz(sorgu);
  const istenmeyenler = istenmeyenIdler();
  return {
    sonuclar: cumleyleAra(aramaDiziniGetir(), sorgu, {
      suz: (yapim) => (seciliTip === "hepsi" || yapim.tip === seciliTip) && !istenmeyenler.has(yapim.id),
    }),
    kelimeSayisi: Math.max(1, cumleyiCoz(niyet.metin).length),
  };
}

function aramayiYap({ kaydir = true, taslagiEkle = true } = {}) {
  if (taslagiEkle && !yaziliMetniEkle()) return;
  onerileriGizle();

  if (!aramaVarMi()) {
    hataYaz("Aramak istediğin bir kelime ya da cümle yaz.");
    anahtarInput.focus();
    return;
  }
  if (tumYapimlar.length === 0) {
    hataYaz("Arşiv henüz yüklenmedi. Biraz sonra tekrar dene.");
    return;
  }

  hataYaz("");
  const hesap = aramaSonuclariniHesapla();
  sonAramaSonuclari = hesap.sonuclar;
  sonAramaKelimeSayisi = hesap.kelimeSayisi;
  gosterilenSonucSayisi = 0;
  sonuclarKapsayici.replaceChildren();
  sonuclarBolumu.hidden = false;

  adresiGuncelle();

  if (sonAramaSonuclari.length === 0) {
    sonucBulunamadi();
  } else {
    const adet = `${sonAramaSonuclari.length} ${TIP_ADLARI[seciliTip]}`;
    sonucDurum.textContent = aramaCumlesi
      ? `💬 Cümle araması · ${adet}`
      : `🏷️ Kelime araması · ${adet}`;
    sonrakiSayfayiGoster();
  }

  if (kaydir) sonuclarBolumu.scrollIntoView({ behavior: hareketAzaltilsinMi() ? "auto" : "smooth", block: "start" });
}

function sonrakiSayfayiGoster() {
  const toplamKelime = sonAramaKelimeSayisi;
  const yeniSonuclar = sonAramaSonuclari.slice(gosterilenSonucSayisi, gosterilenSonucSayisi + SAYFA_BASINA_SONUC);

  yeniSonuclar.forEach((sonuc) => {
    sonuclarKapsayici.append(
      kartOlustur(sonuc.yapim, { eslesenler: sonuc.eslesenler, toplamKelime, tumYapimlar })
    );
  });

  gosterilenSonucSayisi += yeniSonuclar.length;
  dahaFazlaDugme.hidden = gosterilenSonucSayisi >= sonAramaSonuclari.length;
}

function sonucBulunamadi() {
  sonucDurum.textContent = "";
  dahaFazlaDugme.hidden = true;

  const kutu = document.createElement("div");
  kutu.className = "bos-durum";
  const mesaj = document.createElement("p");
  const tipIpucu = seciliTip === "hepsi" ? "" : `“Hepsi”ni de deneyebilirsin. `;
  const neyle = aramaCumlesi ? "Bu cümleye" : "Bu kelimelere";
  const niyet = aramaCumlesi ? sorguNiyetiniCoz(aramaCumlesi) : null;
  const tipCeliskisi = niyet?.kosullar.tip && niyet.kosullar.tip !== "hepsi" && seciliTip !== "hepsi" && niyet.kosullar.tip !== seciliTip;
  mesaj.textContent = tipCeliskisi
    ? "Aramanla seçtiğin tür uyuşmuyor. “Hepsi”ni seçip tekrar dene."
    : `${neyle} uyan ${TIP_ADLARI[seciliTip]} yok. ${tipIpucu}Şu kelimelerden birini dene.`;
  const oneriler = document.createElement("div");
  oneriler.className = "secim-satiri";

  etiketSozlugu.slice(0, 8).forEach((kayit) => {
    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.textContent = kayit.etiket;
    dugme.addEventListener("click", () => {
      seciliEtiketler = [{ metin: kayit.etiket, haric: false }];
      aramaCumlesi = "";
      etiketleriCiz();
      aramayiYap();
    });
    oneriler.append(dugme);
  });

  kutu.append(mesaj, oneriler);
  sonuclarKapsayici.append(kutu);
}

function adresiGuncelle({ aramaDahil = true } = {}) {
  const parametre = aramaDahil ? seciliEtiketler.map((etiket) => (etiket.haric ? "-" : "") + etiket.metin).join(",") : "";
  const yeniAdres = new URL(window.location.href);
  if (parametre) yeniAdres.searchParams.set("ara", parametre);
  else yeniAdres.searchParams.delete("ara");
  if (aramaDahil && aramaCumlesi) yeniAdres.searchParams.set("cumle", aramaCumlesi);
  else yeniAdres.searchParams.delete("cumle");
  yeniAdres.searchParams.set("tip", seciliTip);
  history.replaceState(null, "", yeniAdres);
  const kesfetAdresi = new URL("kesfet.html", yeniAdres);
  for (const alan of ["ara", "cumle", "tip"]) {
    if (yeniAdres.searchParams.has(alan)) kesfetAdresi.searchParams.set(alan, yeniAdres.searchParams.get(alan));
  }
  document.getElementById("kesfet-gec").href = kesfetAdresi.href;
}

function adrestekiTipiUygula() {
  const adres = new URLSearchParams(window.location.search);
  const tip = adres.get("tip");
  if (TIP_SECENEKLERI.includes(tip)) {
    seciliTip = tip;
    tipTercihiniKaydet(tip);
  } else if (adres.has("ara") || adres.has("cumle")) {
    // Eski bağlantılarda tip yoksa “Hepsi” seçilir.
    seciliTip = "hepsi";
  }
  tipSeciciyiGuncelle();
}

function adrestekiAramayiCalistir() {
  const adres = new URLSearchParams(window.location.search);
  const parametre = adres.get("ara");
  const cumle = (adres.get("cumle") || "").slice(0, EN_UZUN_CUMLE);
  if (parametre) parametre.split(",").forEach((parca) => etiketEkle(parca));
  if (cumle.trim()) cumleyiAyarla(cumle);
  if (aramaVarMi()) aramayiYap();
}

function ruhHalleriniCiz() {
  ruhHaliKutusu.querySelectorAll("[data-ruh-hali]").forEach((dugme) => {
    dugme.addEventListener("click", () => {
      seciliEtiketler = RUH_HALLERI[dugme.dataset.ruhHali].map((kelime) => ({ metin: kelime, haric: false }));
      aramaCumlesi = "";
      etiketleriCiz();
      aramayiYap();
    });
  });
}

function haricKelimeler() {
  return seciliEtiketler.filter((etiket) => etiket.haric).map((etiket) => etiket.metin);
}

function haricleriCikar(yapimlar) {
  const istenmeyenler = istenmeyenIdler();
  if (istenmeyenler.size === 0) return yapimlar;
  return yapimlar.filter((yapim) => !istenmeyenler.has(yapim.id));
}

function carkNotu() {
  const notlar = [];
  if (seciliTip === "film") notlar.push("Sadece filmler");
  if (seciliTip === "dizi") notlar.push("Sadece diziler");
  const haricler = haricKelimeler();
  if (haricler.length > 0) notlar.push(`${haricler.map((metin) => `−${metin}`).join(", ")} hariç`);
  return notlar.join(" · ");
}

function carkKategorileri() {
  const havuz = tipHavuzu();
  const ad = TIP_ADLARI[seciliTip];
  const verideOlanTurler = new Set();
  havuz.forEach((yapim) => yapim.turler.forEach((tur) => verideOlanTurler.add(tur)));
  const haricEk = haricKelimeler().length > 0 ? " Hariç tuttuğun kelimeleri kaldır." : "";

  const kategoriler = [
    {
      anahtar: "hepsi",
      ad: "Her şey",
      adaylar: () => haricleriCikar(havuz),
      bosMesaj: `Uygun ${ad} yok.${haricEk}`,
    },
  ];

  if (aramaVarMi()) {
    let eslesmeler = new Map();
    let kelimeSayisi = 0;
    kategoriler.push({
      anahtar: "arama",
      ad: "🔎 Aramama uyanlar",
      oncelikli: true,
      adaylar: () => {
        const hesap = aramaSonuclariniHesapla();
        const enIyiler = hesap.sonuclar.slice(0, CARK_ARAMA_ADAYI);
        eslesmeler = new Map(enIyiler.map((sonuc) => [sonuc.yapim, sonuc.eslesenler]));
        kelimeSayisi = hesap.kelimeSayisi;
        return enIyiler.map((sonuc) => sonuc.yapim);
      },
      eslesme: (yapim) => ({ eslesenler: eslesmeler.get(yapim) || [], toplamKelime: kelimeSayisi }),
      altNot: (adaylar) =>
        adaylar.length >= CARK_ARAMA_ADAYI
          ? `İlk ${CARK_ARAMA_ADAYI} sonuç arasından`
          : `${adaylar.length} ${ad} arasından`,
      bosMesaj: `Aramana uyan ${ad} yok. Başka bir kelime dene.`,
    });
  }

  CARK_TURLERI.filter((tur) => verideOlanTurler.has(tur)).forEach((tur) => {
    kategoriler.push({
      anahtar: `tur-${tur}`,
      ad: tur,
      adaylar: () => haricleriCikar(havuz.filter((yapim) => yapim.turler.includes(tur))),
      bosMesaj: `"${tur}" türünde ${ad} yok.${haricEk}`,
    });
  });
  return kategoriler;
}

function carkaGit() {
  hataYaz("");
  if (!sansCarki) {
    hataYaz("Arşiv henüz yüklenmedi. Biraz sonra tekrar dene.");
    return;
  }
  if (!yaziliMetniEkle()) return;
  onerileriGizle();

  if (aramaVarMi()) sansCarki.kategoriSec("arama");
  carkBolumu.scrollIntoView({ behavior: hareketAzaltilsinMi() ? "auto" : "smooth", block: "start" });
  sansCarki.odakla();
}

const demoYazi = document.getElementById("demo-yazi");
const demoEtiketler = document.getElementById("demo-etiketler");
const demoDurum = document.getElementById("demo-durum");
const demoSonuclar = document.getElementById("demo-sonuclar");
const demoTekrarDugme = document.getElementById("demo-tekrar");
let demoCalismaNo = 0; // Yeni demo başlayınca eskiyi durdur.

function bekle(milisaniye) {
  return new Promise((coz) => setTimeout(coz, hareketAzaltilsinMi() ? 0 : milisaniye));
}

async function demoyuOynat() {
  const buCalisma = ++demoCalismaNo;
  const iptalMi = () => buCalisma !== demoCalismaNo;

  demoYazi.textContent = "";
  demoEtiketler.replaceChildren();
  demoSonuclar.replaceChildren();
  demoDurum.textContent = "Kelimeler yazılıyor…";

  const yazilanlar = [];
  for (const kelime of DEMO_KELIMELERI) {
    for (const harf of kelime) {
      await bekle(110);
      if (iptalMi()) return;
      demoYazi.textContent += harf;
    }
    await bekle(400);
    if (iptalMi()) return;
    demoYazi.textContent = "";
    yazilanlar.push({ metin: kelime, haric: false });
    demoEtiketler.append(etiketElemaniOlustur(yazilanlar[yazilanlar.length - 1]));
  }

  demoDurum.textContent = "Eşleşmeler aranıyor…";
  await bekle(700);
  if (iptalMi()) return;

  const sonuclar = yapimlariAra(tumYapimlar, yazilanlar).slice(0, 3);
  demoDurum.textContent = `"${DEMO_KELIMELERI.join(", ")}" için ilk 3 sonuç`;
  sonuclar.forEach((sonuc) => {
    demoSonuclar.append(
      kartOlustur(sonuc.yapim, { eslesenler: sonuc.eslesenler, toplamKelime: yazilanlar.length, tumYapimlar })
    );
  });
}

function demoyuHazirla() {
  demoTekrarDugme.addEventListener("click", demoyuOynat);

  const gozlemci = typeof IntersectionObserver === "function" ? new IntersectionObserver(
    (girdiler) => {
      if (girdiler.some((girdi) => girdi.isIntersecting)) {
        gozlemci.disconnect();
        demoyuOynat();
      }
    },
    { threshold: 0.3 }
  ) : null;
  if (gozlemci) gozlemci.observe(document.getElementById("demo"));
  else demoyuOynat();

  // Adres aynıysa hashchange çalışmaz.
  document.querySelectorAll('a[href$="#nasil-calisir"]').forEach((baglanti) => {
    baglanti.addEventListener("click", () => {
      gozlemci?.disconnect();
      demoyuOynat();
    });
  });
}

anahtarInput.addEventListener("input", () => {
  if (VIRGUL_AYIRACI.test(anahtarInput.value) && !dogalVirgulMu(anahtarInput.value)) {
    const parcalar = anahtarInput.value.split(VIRGUL_AYIRACI);
    anahtarInput.value = parcalar.pop();
    parcalar.forEach((parca) => etiketEkle(parca));
  }
  onerileriGoster();
});

anahtarInput.addEventListener("keydown", (olay) => {
  if (olay.key === "Enter") {
    olay.preventDefault();
    const seciliMadde = oneriListesi.querySelector("li.secili");
    if (seciliMadde) {
      oneriyiSec(seciliMadde.dataset.deger);
    } else if (cumleMi(anahtarInput.value)) {
      aramayiYap();
    } else if (anahtarInput.value.trim() !== "") {
      if (etiketEkle(anahtarInput.value)) anahtarInput.value = "";
      onerileriGizle();
    } else {
      aramayiYap();
    }
  } else if (olay.key === "Backspace" && anahtarInput.value === "") {
    if (seciliEtiketler.length > 0) etiketSil(seciliEtiketler.length - 1);
    else if (aramaCumlesi) cumleyiSil();
  } else if (olay.key === "ArrowDown") {
    olay.preventDefault();
    oneriVurgula(1);
  } else if (olay.key === "ArrowUp") {
    olay.preventDefault();
    oneriVurgula(-1);
  } else if (olay.key === "Escape") {
    onerileriGizle();
  }
});

anahtarInput.addEventListener("blur", onerileriGizle);

etiketKutusu.addEventListener("click", (olay) => {
  if (olay.target === etiketKutusu) anahtarInput.focus();
});

tipSecici.addEventListener("change", (olay) => tipiDegistir(olay.target.value));

aramaFormu.addEventListener("submit", (olay) => {
  olay.preventDefault();
  aramayiYap();
});

dahaFazlaDugme.addEventListener("click", sonrakiSayfayiGoster);

rastgeleDugme.addEventListener("click", carkaGit);

async function anaSayfayiBaslat() {
  adrestekiTipiUygula();
  ruhHalleriniCiz();
  demoDurum.textContent = "Arşiv yükleniyor…";

  try {
    tumYapimlar = await veriyiYukle();
    aramaTurleri = new Set([...new Set(tumYapimlar.flatMap((yapim) => yapim.turler))].map(sadelestir));
    etiketSozlugu = etiketSozluguOlustur(tumYapimlar);
    sansCarki = sansCarkiOlustur(carkKap, {
      kategoriler: carkKategorileri,
      not: carkNotu,
      tumYapimlar: () => tumYapimlar,
    });
    demoDurum.textContent = "Örnek arama başlıyor…";
    demoyuHazirla();
    adrestekiAramayiCalistir();
    diziniBostaKur();
  } catch (hata) {
    console.error(hata);
    sonuclarBolumu.hidden = false;
    hataGoster(sonuclarKapsayici, "Arşiv yüklenemedi.", () => location.reload());
    hataGoster(carkKap, "Çark yüklenemedi.", () => location.reload());
    demoDurum.textContent = "Örnek arama yüklenemedi.";
  }
}

anaSayfayiBaslat();
