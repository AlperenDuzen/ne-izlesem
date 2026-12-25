let listemYapimlari = [];
let listeYuklendi = false;
let yapimHaritasi = new Map();
let aktifSekme = "izlenecek";
let listeFiltrelenmis = [];
let listeGosterilen = 0;
let tamArsivYuklu = false;
const listeParcalari = new Map();
const LISTE_SAYFA_BOYUTU = 24;

const sekmeDugmeleri = document.querySelectorAll(".sekme");
const listePanel = document.getElementById("liste-panel");
const listeSonuclar = document.getElementById("liste-sonuclar");
const listeDurum = document.getElementById("liste-durum");
const bosDurum = document.getElementById("bos-durum");
const bosMesaj = document.getElementById("bos-mesaj");
const sayiIzlenecek = document.getElementById("sayi-izlenecek");
const sayiIzlendi = document.getElementById("sayi-izlendi");
const sayiIzleniyor = document.getElementById("sayi-izleniyor");
const sayiFavoriler = document.getElementById("sayi-favoriler");
const listeAra = document.getElementById("liste-ara");
const listeTip = document.getElementById("liste-tip");
const listeSira = document.getElementById("liste-sira");
const listeDosya = document.getElementById("liste-dosya");
const aktarmaDurum = document.getElementById("liste-aktarma-durum");
const listeDahaFazla = document.getElementById("liste-daha-fazla");
const listeIstatistik = document.getElementById("liste-istatistik");

function sekmeyeGec(sekmeAdi) {
  aktifSekme = sekmeAdi;
  sekmeDugmeleri.forEach((dugme) => {
    const aktifMi = dugme.dataset.sekme === sekmeAdi;
    dugme.classList.toggle("aktif", aktifMi);
    dugme.setAttribute("aria-selected", String(aktifMi));
    dugme.tabIndex = aktifMi ? 0 : -1;
    if (aktifMi) listePanel.setAttribute("aria-labelledby", dugme.id);
  });
  if (listeYuklendi) listeyiCiz();
}

function listeyiCiz() {
  const liste = listeyiGetir();
  const oncekiOdak = listeSonuclar.contains?.(document.activeElement) ? document.activeElement : null;
  const odakId = oncekiOdak?.closest(".kart")?.dataset.yapimId;
  const odakMetni = oncekiOdak?.textContent;

  // Sayaçlara yalnızca arşivdeki yapımları kat.
  const verideOlanlar = (idler) => idler.map((id) => yapimHaritasi.get(id)).filter(Boolean);
  sayiIzlenecek.textContent = String(verideOlanlar(liste.izlenecek).length);
  sayiIzlendi.textContent = String(verideOlanlar(liste.izlendi).length);
  sayiIzleniyor.textContent = String(verideOlanlar(liste.izleniyor).length);
  sayiFavoriler.textContent = String(verideOlanlar(liste.favoriler).length);
  const izlenenler = verideOlanlar(liste.izlendi);
  const izlenenFilm = izlenenler.filter((yapim) => yapim.tip === "film").length;
  listeIstatistik.textContent = `${izlenenFilm} film ve ${izlenenler.length - izlenenFilm} dizi izlendi.`;
  const sekmeYapimlari = verideOlanlar(liste[aktifSekme]);
  const gosterilemeyen = liste[aktifSekme].length - sekmeYapimlari.length;
  const ad = sadelestir(listeAra.value || "");
  const gosterilecekler = tipeGoreSuz(sekmeYapimlari, listeTip.value)
    .filter((yapim) => !ad || yapiminAdlari(yapim).some((baslik) => sadelestir(baslik).includes(ad)));
  if (listeSira.value === "imdb") gosterilecekler.sort((a, b) => b.imdb - a.imdb);
  else if (listeSira.value === "yil") gosterilecekler.sort((a, b) => b.yil - a.yil);
  else if (listeSira.value === "ad") gosterilecekler.sort((a, b) => a.baslik.localeCompare(b.baslik, "tr"));
  const kayitNotu = gosterilemeyen > 0
    ? ` ${gosterilemeyen} yapım arşivde yok. Kayıtları listende duruyor.` : "";

  listeSonuclar.replaceChildren();
  listeFiltrelenmis = gosterilecekler;
  listeGosterilen = 0;
  listeDahaFazla.hidden = true;

  if (gosterilecekler.length === 0) {
    bosDurum.hidden = false;
    bosMesaj.textContent = sekmeYapimlari.length > 0 ? "Bu filtrelere uyan kayıt yok."
      : aktifSekme === "favoriler" ? "Favorilerin boş."
      : aktifSekme === "izleniyor" ? "“İzliyorum” listesi boş."
      : aktifSekme === "izlenecek" ? "“+ Listeme ekle” ile yapım ekleyebilirsin."
      : "Henüz bir yapımı “İzledim” olarak işaretlemedin.";
    listeDurum.textContent = kayitNotu.trim();
    if (oncekiOdak) [...sekmeDugmeleri].find((d) => d.dataset.sekme === aktifSekme)?.focus();
    return;
  }

  bosDurum.hidden = true;
  listeDurum.textContent = `${gosterilecekler.length} yapım.${kayitNotu}`;
  listeSonrakiSayfa();
  if (oncekiOdak) {
    const kart = [...listeSonuclar.querySelectorAll(".kart")].find((k) => k.dataset.yapimId === odakId);
    const dugme = kart && [...kart.querySelectorAll("button")].find((d) => d.textContent === odakMetni);
    (dugme || [...sekmeDugmeleri].find((d) => d.dataset.sekme === aktifSekme))?.focus();
  }
}

function listeSonrakiSayfa() {
  const parca = listeFiltrelenmis.slice(listeGosterilen, listeGosterilen + LISTE_SAYFA_BOYUTU);
  parca.forEach((yapim) => {
    listeSonuclar.append(kartOlustur(yapim, { listeModu: true, tumYapimlar: tamArsivYuklu ? listemYapimlari : veriyiYukle }));
  });
  listeGosterilen += parca.length;
  listeDahaFazla.hidden = listeGosterilen >= listeFiltrelenmis.length;
}
listeDahaFazla.addEventListener("click", listeSonrakiSayfa);

let listeAramaSayaci = null;
listeAra.addEventListener("input", () => {
  clearTimeout(listeAramaSayaci);
  listeAramaSayaci = setTimeout(() => { if (listeYuklendi) listeyiCiz(); }, 150);
});
[listeTip, listeSira].forEach((alan) => alan.addEventListener("change", () => {
  if (listeYuklendi) listeyiCiz();
}));

document.getElementById("liste-disa-aktar").addEventListener("click", () => {
  const okuma = listeyiOku();
  if (!okuma.yazilabilir) {
    aktarmaDurum.textContent = "Liste okunamadı.";
    return;
  }
  const dosya = new Blob([JSON.stringify(okuma.liste, null, 2)], { type: "application/json" });
  const adres = URL.createObjectURL(dosya);
  const baglanti = document.createElement("a");
  baglanti.href = adres;
  baglanti.download = "ne-izlesem-listem.json";
  baglanti.click();
  setTimeout(() => URL.revokeObjectURL(adres), 1000);
  aktarmaDurum.textContent = "Liste yedeği hazır.";
});

document.getElementById("liste-ice-aktar").addEventListener("click", () => listeDosya.click());
listeDosya.addEventListener("change", async () => {
  const dosya = listeDosya.files?.[0];
  if (!dosya) return;
  try {
    if (dosya.size > 2000000) throw new Error("Dosya çok büyük.");
    const veri = JSON.parse(await dosya.text());
    if (!await listeIsleminiYap(() => listeyiBirlestir(veri))) throw new Error("Dosya biçimi veya kayıt durumu geçersiz.");
    aktarmaDurum.textContent = "Listeler birleştirildi. İzleme durumların değişmedi.";
  } catch (hata) {
    aktarmaDurum.textContent = "Liste içe aktarılamadı. Kayıtların değişmedi.";
  } finally {
    listeDosya.value = "";
  }
});

sekmeDugmeleri.forEach((dugme) => {
  dugme.addEventListener("click", () => sekmeyeGec(dugme.dataset.sekme));
  dugme.tabIndex = dugme.dataset.sekme === aktifSekme ? 0 : -1;
  dugme.addEventListener("keydown", (olay) => {
    const dugmeler = [...sekmeDugmeleri];
    const sira = dugmeler.indexOf(dugme);
    let hedef;
    if (olay.key === "Home") hedef = dugmeler[0];
    else if (olay.key === "End") hedef = dugmeler[dugmeler.length - 1];
    else if (olay.key === "ArrowRight") hedef = dugmeler[(sira + 1) % dugmeler.length];
    else if (olay.key === "ArrowLeft") hedef = dugmeler[(sira + dugmeler.length - 1) % dugmeler.length];
    else return;
    olay.preventDefault();
    sekmeyeGec(hedef.dataset.sekme);
    hedef.focus();
  });
});

document.addEventListener("liste-degisti", () => {
  if (!listeYuklendi) return;
  if (!tamArsivYuklu && listeParcaNumaralari().some((numara) => !listeParcalari.has(numara))) listemiBaslat();
  else listeyiCiz();
});

function listeParcaNumaralari() {
  const liste = listeyiGetir();
  return [...new Set(LISTE_ALANLARI.flatMap((alan) => liste[alan])
    .filter((id) => /^tt\d{7,10}$/.test(id)).map((id) => Number(id.slice(2)) % 16))];
}

async function listeParcasiniYukle(numara) {
  if (!listeParcalari.has(numara)) {
    const yanit = await fetch(`data/liste/${numara}.json`);
    if (!yanit.ok) throw new Error("Liste parçası okunamadı");
    const yapimlar = await yanit.json();
    if (!veriGecerliMi({ etiketListesi: [], yapimlar })
        || yapimlar.some((y) => Number(y.id.slice(2)) % 16 !== numara)) throw new Error("Geçersiz liste parçası");
    listeParcalari.set(numara, yapimlar);
  }
}

async function listeVerisiniYukle() {
  if (tamArsivYuklu) return;
  let numaralar = listeParcaNumaralari();
  try {
    while (numaralar.length <= 8) {
      await Promise.all(numaralar.map(listeParcasiniYukle));
      numaralar = listeParcaNumaralari();
      if (numaralar.every((numara) => listeParcalari.has(numara))) {
        listemYapimlari = [...listeParcalari.values()].flat();
        return;
      }
    }
  } catch (hata) { /* Parçalar eski veya erişilemezse kaynak arşivi kullan. */ }
  listemYapimlari = await veriyiYukle();
  tamArsivYuklu = true;
}

function listedeKayitVarMi() {
  const liste = listeyiGetir();
  return LISTE_ALANLARI.some((alan) => liste[alan].length > 0);
}

async function listemiBaslat() {
  // Liste boşsa arşivi indirme.
  if (!listedeKayitVarMi()) {
    listeYuklendi = true;
    listeyiCiz();
    return;
  }
  listeYuklendi = false;
  bosDurum.hidden = true;
  yukleniyorGoster(listeSonuclar, "Listen yükleniyor…", 3);
  try {
    await listeVerisiniYukle();
    yapimHaritasi = new Map(listemYapimlari.map((yapim) => [yapim.id, yapim]));
    listeYuklendi = true;
    listeyiCiz();
  } catch (hata) {
    console.error(hata);
    hataGoster(listeSonuclar, "Yapım bilgileri yüklenemedi.", listemiBaslat);
  }
}

listemiBaslat();
