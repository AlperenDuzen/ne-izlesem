const KESFET_SAYFA_BOYUTU = 24;

let kesfetYapimlari = [];
let filtrelenmisYapimlar = [];
let kesfetGosterilen = 0;
let kesfetYuklendi = false;
const kesfetAdOnbellegi = new WeakMap();

const kesfetAra = document.getElementById("kesfet-ara");
const tipFiltre = document.getElementById("tip-filtre");
const turFiltre = document.getElementById("tur-filtre");
const siralamaSecimi = document.getElementById("siralama");
const kesfetDurum = document.getElementById("kesfet-durum");
const kesfetSonuclar = document.getElementById("kesfet-sonuclar");
const kesfetDahaFazla = document.getElementById("kesfet-daha-fazla");
const ileriAlanlar = ["yil-min", "yil-max", "puan-min", "puan-max", "sure-min", "sure-max", "ulke-filtre", "etiket-filtre", "izleme-filtre", "mini-filtre", "anime-filtre", "yerli-filtre"];
const ileriFiltreler = Object.fromEntries(ileriAlanlar.map((id) => [id, document.getElementById(id)]));
const ekTurler = document.getElementById("ek-turler");
const aktifFiltreler = document.getElementById("aktif-filtreler");
let kesfetUlkeleri = new Map();
let kesfetSureleri = new Map();
let aktarilanIdler = null;
let aktarilanArama = "";
const aktarimKaldir = document.getElementById("arama-havuzunu-kaldir");

const SIRALAMALAR = {
  imdb: (a, b) => b.imdb - a.imdb,
  yeni: (a, b) => b.yil - a.yil || b.imdb - a.imdb,
  eski: (a, b) => a.yil - b.yil || b.imdb - a.imdb,
  ad: (a, b) => a.baslik.localeCompare(b.baslik, "tr"),
  populer: (a, b) => (b.oy || 0) - (a.oy || 0),
  "sure-kisa": (a, b) => kesfetSureleri.get(a.id) - kesfetSureleri.get(b.id) || b.imdb - a.imdb,
  "sure-uzun": (a, b) => kesfetSureleri.get(b.id) - kesfetSureleri.get(a.id) || b.imdb - a.imdb,
};

function secenekleriDoldur(secim, degerler, baslangic) {
  secim.replaceChildren();
  for (const [deger, metin] of [["", baslangic], ...degerler.map((deger) => [deger, deger])]) {
    const secenek = document.createElement("option");
    secenek.value = deger;
    secenek.textContent = metin;
    secim.append(secenek);
  }
}

function turSecenekleriniDoldur() {
  const oncekiTur = turFiltre.value;
  const turler = new Set();
  kesfetYapimlari.forEach((yapim) => yapim.turler.forEach((tur) => turler.add(tur)));
  const hepsi = document.createElement("option");
  hepsi.value = "hepsi";
  hepsi.textContent = "Tüm türler";
  turFiltre.replaceChildren(hepsi);

  [...turler]
    .sort((a, b) => a.localeCompare(b, "tr"))
    .forEach((tur) => {
      const secenek = document.createElement("option");
      secenek.value = tur;
      secenek.textContent = tur;
      turFiltre.append(secenek);
    });
  turFiltre.value = turler.has(oncekiTur) ? oncekiTur : "hepsi";
  ekTurler.replaceChildren();
  [...turler].sort((a, b) => a.localeCompare(b, "tr")).forEach((tur) => {
    const etiket = document.createElement("label");
    const kutu = document.createElement("input");
    kutu.type = "checkbox";
    kutu.value = tur;
    kutu.addEventListener("change", filtreleriUygula);
    etiket.append(kutu, " " + tur);
    ekTurler.append(etiket);
  });
  const etiketler = [...new Set(kesfetYapimlari.flatMap((y) => y.etiketler))].sort((a, b) => a.localeCompare(b, "tr"));
  secenekleriDoldur(ileriFiltreler["etiket-filtre"], etiketler, "Tüm etiketler");
}

function filtreDegerleriniOku() {
  const alan = (id) => ileriFiltreler[id]?.value || "";
  const sayi = (id, alt, ust) => {
    if (ileriFiltreler[id]?.validity?.badInput) return NaN;
    const deger = alan(id);
    if (deger === "") return null;
    const sayisal = Number(deger);
    return Number.isFinite(sayisal) && sayisal >= alt && sayisal <= ust
      && (!(id.startsWith("yil-") || id.startsWith("sure-")) || Number.isInteger(sayisal)) ? sayisal : NaN;
  };
  const turler = [...new Set([turFiltre.value === "hepsi" ? "" : turFiltre.value,
    ...(typeof ekTurler.querySelectorAll === "function" ? [...ekTurler.querySelectorAll("input:checked")].map((kutu) => kutu.value) : [])].filter(Boolean))];
  const etiketler = [alan("etiket-filtre"), ileriFiltreler["mini-filtre"]?.checked ? "mini dizi" : "",
    ileriFiltreler["anime-filtre"]?.checked ? "anime" : "", ileriFiltreler["yerli-filtre"]?.checked ? "türk yapımı" : ""].filter(Boolean);
  const kosullar = { tip: tipFiltre.value, turler, etiketler, enErkenYil: sayi("yil-min", 1880, 2100),
    enGecYil: sayi("yil-max", 1880, 2100), enDusukPuan: sayi("puan-min", 0, 10), enYuksekPuan: sayi("puan-max", 0, 10) };
  const ulke = alan("ulke-filtre");
  const izleme = alan("izleme-filtre");
  return { kosullar, ulke, izleme, enKisa: sayi("sure-min", 1, 10000), enUzun: sayi("sure-max", 1, 10000) };
}

function filtreleriUygula() {
  clearTimeout(aramaZamanlayici);
  aramaZamanlayici = null;
  if (!kesfetYuklendi) return;
  const arananAd = sadelestir(kesfetAra.value);
  const { kosullar, ulke, izleme, enKisa, enUzun } = filtreDegerleriniOku();
  const sureFiltreli = enKisa !== null || enUzun !== null || siralamaSecimi.value.startsWith("sure-");
  const aralikHatasi = [kosullar.enErkenYil, kosullar.enGecYil, kosullar.enDusukPuan, kosullar.enYuksekPuan, enKisa, enUzun].some(Number.isNaN)
    || (kosullar.enErkenYil != null && kosullar.enGecYil != null && kosullar.enErkenYil > kosullar.enGecYil)
    || (kosullar.enDusukPuan != null && kosullar.enYuksekPuan != null && kosullar.enDusukPuan > kosullar.enYuksekPuan)
    || (enKisa !== null && enUzun !== null && enKisa > enUzun);
  if (aralikHatasi) kosullar.celiski = true;
  const liste = izleme ? listeyiGetir() : null;
  const istenenIdler = izleme && izleme !== "listede-degil" ? new Set(liste[izleme] || []) : null;
  const listedeOlanlar = izleme === "listede-degil" ? new Set(LISTE_DURUMLARI.flatMap((alan) => liste[alan])) : null;
  const adaylar = kesfetYapimlari.filter((yapim) => kosullaraUyuyorMu(yapim, kosullar)
    && (!sureFiltreli || (yapim.tip === "film" && kesfetSureleri.has(yapim.id)
      && (enKisa === null || kesfetSureleri.get(yapim.id) >= enKisa)
      && (enUzun === null || kesfetSureleri.get(yapim.id) <= enUzun)))
    && (!aktarilanIdler || aktarilanIdler.has(yapim.id))
    && ulkeKosulunaUyuyorMu(kesfetUlkeleri.get(yapim.imdbId || yapim.id), ulke)
    && (!istenenIdler || istenenIdler.has(yapim.id))
    && (!listedeOlanlar || !listedeOlanlar.has(yapim.id)));
  filtrelenmisYapimlar = adaylar.filter((yapim) => {
      if (arananAd === "") return true;
      if (!kesfetAdOnbellegi.has(yapim)) kesfetAdOnbellegi.set(yapim, yapiminAdlari(yapim).map(sadelestir));
      return kesfetAdOnbellegi.get(yapim).some((ad) => ad.includes(arananAd));
    });
  if (arananAd && filtrelenmisYapimlar.length === 0) {
    filtrelenmisYapimlar = adlaEslesenler(adaylar, arananAd).map((eslesme) => eslesme.yapim);
  }
  filtrelenmisYapimlar.sort(SIRALAMALAR[siralamaSecimi.value] || SIRALAMALAR.imdb);
  const notlar = [
    aktarilanArama ? "Arama: " + aktarilanArama : "",
    arananAd ? "Ad: " + kesfetAra.value.trim() : "",
    kosullar.tip === "film" ? "Film" : kosullar.tip === "dizi" ? "Dizi" : "",
    ...kosullar.turler, ...kosullar.etiketler, ulke,
    izleme ? ileriFiltreler["izleme-filtre"].selectedOptions?.[0]?.textContent || izleme : "",
    kosullar.enErkenYil !== null || kosullar.enGecYil !== null ? `Yıl ${kosullar.enErkenYil ?? "…"}–${kosullar.enGecYil ?? "…"}` : "",
    kosullar.enDusukPuan !== null || kosullar.enYuksekPuan !== null ? `IMDb ${kosullar.enDusukPuan ?? "…"}–${kosullar.enYuksekPuan ?? "…"}` : "",
    sureFiltreli ? `Film süresi ${enKisa ?? "…"}–${enUzun ?? "…"} dk` : "",
  ].filter(Boolean);
  aktifFiltreler.textContent = notlar.length ? notlar.join(" · ") : "Tüm arşiv";

  kesfetGosterilen = 0;
  kesfetSonuclar.replaceChildren();
  if (kesfetCarki && carkPencere.open) {
    carkBilgisiniGuncelle();
    kesfetCarki.sifirla();
  }

  if (filtrelenmisYapimlar.length === 0) {
    kesfetDurum.textContent = aralikHatasi ? "Yıl, IMDb puanı ve süre aralıklarını kontrol et."
      : "Bu filtrelere uyan yapım yok.";
    kesfetDahaFazla.hidden = true;
    return;
  }

  kesfetDurum.textContent = `${filtrelenmisYapimlar.length} yapım`;
  kesfetSonrakiSayfa();
}

function kesfetSonrakiSayfa() {
  const parca = filtrelenmisYapimlar.slice(kesfetGosterilen, kesfetGosterilen + KESFET_SAYFA_BOYUTU);
  parca.forEach((yapim) => kesfetSonuclar.append(kartOlustur(yapim, { tumYapimlar: kesfetYapimlari })));
  kesfetGosterilen += parca.length;
  kesfetDahaFazla.hidden = kesfetGosterilen >= filtrelenmisYapimlar.length;
}

// Her tuşta tüm arşivi taramamak için yazmaya ara verilmesini bekle.
let aramaZamanlayici = null;
kesfetAra.addEventListener("input", () => {
  clearTimeout(aramaZamanlayici);
  aramaZamanlayici = setTimeout(filtreleriUygula, 200);
});

[tipFiltre, turFiltre, siralamaSecimi].forEach((secim) => secim.addEventListener("change", filtreleriUygula));
Object.values(ileriFiltreler).forEach((alan) => alan.addEventListener("change", filtreleriUygula));
["yil-min", "yil-max", "puan-min", "puan-max", "sure-min", "sure-max"].forEach((id) => ileriFiltreler[id].addEventListener("input", () => {
  clearTimeout(aramaZamanlayici);
  aramaZamanlayici = setTimeout(filtreleriUygula, 150);
}));
function aktarimiTemizle() {
  aktarilanArama = "";
  aktarilanIdler = null;
  aktarimKaldir.hidden = true;
  if (window.location && typeof history !== "undefined") {
    const adres = new URL(window.location.href);
    adres.searchParams.delete("ara");
    adres.searchParams.delete("cumle");
    adres.searchParams.delete("tip");
    history.replaceState(null, "", adres);
  }
}
aktarimKaldir.addEventListener("click", () => { aktarimiTemizle(); filtreleriUygula(); });
document.getElementById("filtre-sifirla").addEventListener("click", () => {
  aktarimiTemizle();
  kesfetAra.value = "";
  tipFiltre.value = "hepsi";
  turFiltre.value = "hepsi";
  siralamaSecimi.value = "imdb";
  for (const alan of Object.values(ileriFiltreler)) {
    if (alan.type === "checkbox") alan.checked = false;
    else alan.value = "";
  }
  ekTurler.querySelectorAll("input").forEach((kutu) => { kutu.checked = false; });
  tipTercihiniKaydet("hepsi");
  filtreleriUygula();
});
document.addEventListener("liste-degisti", () => {
  if (ileriFiltreler["izleme-filtre"].value) filtreleriUygula();
});

tipFiltre.value = tipTercihiniOku();
tipFiltre.addEventListener("change", () => tipTercihiniKaydet(tipFiltre.value));

document.getElementById("filtreler").addEventListener("submit", (olay) => olay.preventDefault());

kesfetDahaFazla.addEventListener("click", kesfetSonrakiSayfa);

const carkPencere = document.getElementById("cark-pencere");
const carkPencereBilgi = document.getElementById("cark-pencere-bilgi");
const kesfetRastgele = document.getElementById("kesfet-rastgele");
let kesfetCarki = null;

function carkBilgisiniGuncelle() {
  carkPencereBilgi.textContent = `${filtrelenmisYapimlar.length} yapım arasından`;
}

kesfetRastgele.addEventListener("click", () => {
  if (!kesfetYuklendi || carkPencere.open) return;
  if (aramaZamanlayici !== null) filtreleriUygula();
  carkBilgisiniGuncelle();

  if (!kesfetCarki) {
    kesfetCarki = sansCarkiOlustur(document.getElementById("kesfet-cark-kap"), {
      kategoriler: () => [
        {
          anahtar: "liste",
          ad: "Bu liste",
          adaylar: () => filtrelenmisYapimlar,
          bosMesaj: kesfetYapimlari.length === 0
            ? "Arşiv henüz yüklenmedi. Biraz sonra tekrar dene."
            : "Bu filtrelere uyan yapım yok.",
        },
      ],
      tumYapimlar: () => kesfetYapimlari,
    });
  } else {
    kesfetCarki.sifirla();
  }

  carkPencere.showModal();
  kesfetCarki.odakla();
});

document.getElementById("cark-pencere-kapat").addEventListener("click", () => carkPencere.close());
carkPencere.addEventListener("close", () => {
  if (!carkPencere.open) kesfetCarki?.sifirla();
});
carkPencere.addEventListener("click", (olay) => {
  if (olay.target === carkPencere) carkPencere.close();
});

async function kesfetiBaslat() {
  kesfetYuklendi = false;
  kesfetRastgele.disabled = true;
  kesfetDahaFazla.hidden = true;
  yukleniyorGoster(kesfetSonuclar, "Arşiv yükleniyor…", 6);
  try {
    kesfetYapimlari = await veriyiYukle();
    turSecenekleriniDoldur();
    aktarilanAramayiUygula();
    kesfetYuklendi = true;
    kesfetRastgele.disabled = false;
    filtreleriUygula();
    sureleriYukle().then(({ filmler }) => {
      kesfetSureleri = filmler;
      if (!filmler.size) return;
      for (const id of ["sure-min", "sure-max"]) ileriFiltreler[id].disabled = false;
      for (const secenek of siralamaSecimi.querySelectorAll("option")) {
        if (secenek.value.startsWith("sure-")) secenek.disabled = false;
      }
    });
    ulkeleriYukle().then((harita) => {
      kesfetUlkeleri = harita;
      const ulkeFiltresi = ileriFiltreler["ulke-filtre"];
      const ulkeler = [...new Set(kesfetYapimlari.flatMap((yapim) => harita.get(yapim.imdbId || yapim.id) || []))]
        .sort((a, b) => a.localeCompare(b, "tr"));
      secenekleriDoldur(ulkeFiltresi, ulkeler, ulkeler.length ? "Tüm ülkeler" : "Ülke bilgisi yok");
      ulkeFiltresi.disabled = ulkeler.length === 0;
    });
  } catch (hata) {
    console.error(hata);
    hataGoster(kesfetSonuclar, "Arşiv yüklenemedi. Bağlantını kontrol et.", kesfetiBaslat);
  }
}

function aktarilanAramayiUygula() {
  if (!window.location) return;
  const adres = new URLSearchParams(window.location.search);
  const tip = adres.get("tip");
  if (TIP_SECENEKLERI.includes(tip)) tipFiltre.value = tip;
  else if (adres.has("ara") || adres.has("cumle")) tipFiltre.value = "hepsi";
  const etiketler = (adres.get("ara") || "").split(",").slice(0, 20).map((deger) => ({
    metin: deger.replace(/^-/, "").trim().slice(0, 40), haric: deger.startsWith("-"),
  })).filter((etiket) => etiket.metin.length >= 2 && sadelestir(etiket.metin));
  const cumle = (adres.get("cumle") || "").trim().slice(0, 300);
  if (!cumle && !etiketler.some((etiket) => !etiket.haric)) return;
  let sonuclar;
  if (cumle) {
    const haricler = etiketler.filter((etiket) => etiket.haric).map((etiket) => ({ metin: etiket.metin }));
    const haricIdler = new Set(haricler.length ? yapimlariAra(kesfetYapimlari, haricler).map((s) => s.yapim.id) : []);
    sonuclar = cumleyleAra(aramaDiziniOlustur(kesfetYapimlari),
      [cumle, ...etiketler.filter((etiket) => !etiket.haric).map((etiket) => etiket.metin)].join(" "),
      { suz: (y) => (tipFiltre.value === "hepsi" || y.tip === tipFiltre.value) && !haricIdler.has(y.id) });
  } else sonuclar = yapimlariAra(tipeGoreSuz(kesfetYapimlari, tipFiltre.value), etiketler);
  aktarilanIdler = new Set(sonuclar.map((s) => s.yapim.id));
  aktarilanArama = [cumle, ...etiketler.map((e) => (e.haric ? "−" : "") + e.metin)].filter(Boolean).join(" · ");
  aktarimKaldir.hidden = false;
}

kesfetiBaslat();
