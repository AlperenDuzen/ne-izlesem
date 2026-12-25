const onerFormu = document.getElementById("oner-formu");
const basariKutusu = document.getElementById("basari");
const basariMesaj = document.getElementById("basari-mesaj");
const notAlani = document.getElementById("not");
const notSayac = document.getElementById("not-sayac");
const kayitHata = document.getElementById("kayit-hata");
let kayitSonrasiSifirla = false;
let taslakSilindi = true;
let kayitBekliyor = false;

const EPOSTA_DESENI = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DOGRULAYICILAR = {
  ad(deger) {
    if (deger === "") return "Adını yaz.";
    if (deger.length < 2) return "Ad en az 2 karakter olmalı.";
    if (deger.length > 50) return "Ad en fazla 50 karakter olabilir.";
    return "";
  },
  eposta(deger) {
    if (deger === "") return "E-posta adresini yaz.";
    if (!EPOSTA_DESENI.test(deger)) return "Geçerli bir e-posta adresi yaz.";
    if (deger.length > 100) return "E-posta en fazla 100 karakter olabilir.";
    return "";
  },
  yapimAdi(deger) {
    if (deger === "") return "Film veya dizi adını yaz.";
    if (deger.length < 2) return "Yapım adı en az 2 karakter olmalı.";
    if (deger.length > 100) return "Yapım adı en fazla 100 karakter olabilir.";
    return "";
  },
  tip() {
    return onerFormu.querySelector('input[name="tip"]:checked') ? "" : "Film veya dizi seç.";
  },
  kelimeler(deger) {
    const kelimeler = kelimeleriAyir(deger);
    if (kelimeler.length < 3) return `En az 3 kelime yaz (şu an ${kelimeler.length}).`;
    if (kelimeler.some((kelime) => kelime.length > 30)) return "Her kelime en fazla 30 karakter olabilir.";
    return "";
  },
  not(deger) {
    return deger.length > 500 ? "Not en fazla 500 karakter olabilir." : "";
  },
};

const HATA_ALANLARI = {
  ad: "ad-hata",
  eposta: "eposta-hata",
  yapimAdi: "yapim-adi-hata",
  tip: "tip-hata",
  kelimeler: "kelimeler-hata",
  not: "not-hata",
};

function kelimeleriAyir(metin) {
  const gorulenler = new Set();
  return metin
    .split(",")
    .map((kelime) => kelime.trim())
    .filter((kelime) => {
      const sade = kelime.toLocaleLowerCase("tr-TR");
      if (!sade || gorulenler.has(sade)) return false;
      gorulenler.add(sade);
      return true;
    });
}

function alanDegeri(alanAdi) {
  const alan = onerFormu.elements[alanAdi];
  return alan && typeof alan.value === "string" ? alan.value.trim() : "";
}

function alaniDogrula(alanAdi) {
  const hataMesaji = DOGRULAYICILAR[alanAdi](alanDegeri(alanAdi));
  const hataElemani = document.getElementById(HATA_ALANLARI[alanAdi]);
  hataElemani.textContent = hataMesaji;

  if (alanAdi === "tip") {
    onerFormu.querySelectorAll('input[name="tip"]').forEach((radyo) => {
      radyo.setAttribute("aria-invalid", String(hataMesaji !== ""));
    });
  } else {
    const alan = onerFormu.elements[alanAdi];
    alan.classList.toggle("gecersiz", hataMesaji !== "");
    alan.setAttribute("aria-invalid", String(hataMesaji !== ""));
  }
  return hataMesaji === "";
}

const TASLAK_ONEKI = DEPO_ANAHTARLARI.formTaslak + ":";
let taslakAnahtari = DEPO_ANAHTARLARI.formTaslak;
function yeniTaslakAnahtari() {
  const kimlik = crypto.randomUUID();
  sessionStorage.setItem("ni-taslak-kimligi", kimlik);
  return TASLAK_ONEKI + kimlik;
}
try {
  const kimlik = sessionStorage.getItem("ni-taslak-kimligi");
  taslakAnahtari = kimlik && /^[0-9a-f-]{36}$/.test(kimlik) ? TASLAK_ONEKI + kimlik : yeniTaslakAnahtari();
} catch (hata) { /* Oturum depolaması yoksa eski kayıt biçimi korunur. */ }

const taslakKurtarma = document.getElementById("taslak-kurtarma");
const kayitliTaslak = document.getElementById("kayitli-taslak");

function taslakSecenekleriniGuncelle() {
  if (!taslakKurtarma || !kayitliTaslak || taslakAnahtari === DEPO_ANAHTARLARI.formTaslak) return;
  try {
    const secenek = document.createElement("option");
    secenek.value = "";
    secenek.textContent = "Taslak seç";
    kayitliTaslak.replaceChildren(secenek);
    for (let i = 0; i < localStorage.length; i++) {
      const anahtar = localStorage.key(i);
      if (!anahtar?.startsWith(TASLAK_ONEKI) || anahtar === taslakAnahtari) continue;
      const kayit = depoyuOku(anahtar, {});
      if (!depoOkunabildiMi(kayit) || !Object.keys(kayit.deger).length) continue;
      const satir = document.createElement("option");
      satir.value = anahtar;
      satir.textContent = typeof kayit.deger.yapimAdi === "string" && kayit.deger.yapimAdi.trim()
        ? kayit.deger.yapimAdi.trim().slice(0, 100) : "İsimsiz taslak";
      kayitliTaslak.append(satir);
    }
    taslakKurtarma.hidden = kayitliTaslak.options.length < 2;
  } catch (hata) { depoUyarisiGoster(); }
}

function taslagiKaydet(degisenAlan) {
  const taslak = {
    ad: onerFormu.elements.ad.value,
    eposta: onerFormu.elements.eposta.value,
    yapimAdi: onerFormu.elements.yapimAdi.value,
    tip: onerFormu.querySelector('input[name="tip"]:checked')?.value || "",
    kelimeler: onerFormu.elements.kelimeler.value,
    not: onerFormu.elements.not.value,
  };
  const onceki = depoyuOku(taslakAnahtari, {});
  if (!depoOkunabildiMi(onceki)) {
    depoUyarisiGoster();
    return false;
  }
  const birlesikTaslak = { ...onceki.deger };
  for (const [alan, deger] of Object.entries(taslak)) {
    const eskiDeger = onceki.deger[alan];
    const eskiAlanGecerli = eskiDeger === undefined || (typeof eskiDeger === "string"
      && (alan !== "tip" || ["", "film", "dizi"].includes(eskiDeger)));
    if (alan === degisenAlan || (onceki.durum === "yok" && eskiAlanGecerli)) birlesikTaslak[alan] = deger;
  }
  return depoyaYaz(taslakAnahtari, birlesikTaslak);
}

function taslagiYukle() {
  let kayit = depoyuOku(taslakAnahtari, {});
  if (kayit.durum === "yok" && taslakAnahtari !== DEPO_ANAHTARLARI.formTaslak) {
    const eski = depoyuOku(DEPO_ANAHTARLARI.formTaslak, {});
    if (!depoOkunabildiMi(eski)) depoUyarisiGoster();
    if (eski.durum === "tamam" && depoyaYaz(taslakAnahtari, eski.deger)) {
      kayit = eski;
      const guncel = depoyuOku(DEPO_ANAHTARLARI.formTaslak, {});
      if (JSON.stringify(guncel.deger) === JSON.stringify(eski.deger)) depodanSil(DEPO_ANAHTARLARI.formTaslak);
    }
  }
  if (!depoOkunabildiMi(kayit)) depoUyarisiGoster();
  const taslak = kayit.deger;
  if (!taslak) return;
  ["ad", "eposta", "yapimAdi", "kelimeler", "not"].forEach((alanAdi) => {
    if (typeof taslak[alanAdi] === "string") onerFormu.elements[alanAdi].value = taslak[alanAdi];
  });
  if (["film", "dizi"].includes(taslak.tip)) {
    const radyo = onerFormu.querySelector(`input[name="tip"][value="${taslak.tip}"]`);
    if (radyo) radyo.checked = true;
  }
  notSayaciniGuncelle();
  taslakSecenekleriniGuncelle();
}

kayitliTaslak?.addEventListener("change", () => {
  if (!kayitliTaslak.value.startsWith(TASLAK_ONEKI)) return;
  const kayit = depoyuOku(kayitliTaslak.value, {});
  if (kayit.durum !== "tamam") return;
  try {
    const eskiAnahtar = taslakAnahtari;
    const yeniAnahtar = yeniTaslakAnahtari();
    if (!depoyaYaz(yeniAnahtar, kayit.deger)) {
      sessionStorage.setItem("ni-taslak-kimligi", eskiAnahtar.slice(TASLAK_ONEKI.length));
      return;
    }
    taslakAnahtari = yeniAnahtar;
    for (const alan of ["ad", "eposta", "yapimAdi", "kelimeler", "not"]) onerFormu.elements[alan].value = "";
    onerFormu.querySelectorAll('input[name="tip"]').forEach((radyo) => { radyo.checked = false; });
    taslagiYukle();
  } catch (hata) { depoUyarisiGoster(); }
});

function notSayaciniGuncelle() {
  notSayac.textContent = `${notAlani.value.length} / ${notAlani.maxLength}`;
}

onerFormu.addEventListener("input", (olay) => {
  taslagiKaydet(olay.target.name);
  if (olay.target === notAlani) notSayaciniGuncelle();

  const alanAdi = olay.target.name;
  if (Object.hasOwn(DOGRULAYICILAR, alanAdi)) {
    const hataElemani = document.getElementById(HATA_ALANLARI[alanAdi]);
    if (hataElemani.textContent !== "") alaniDogrula(alanAdi);
  }
});

onerFormu.addEventListener("focusout", (olay) => {
  const alanAdi = olay.target.name;
  if (Object.hasOwn(DOGRULAYICILAR, alanAdi) && alanAdi !== "tip" && olay.target.value.trim() !== "") {
    alaniDogrula(alanAdi);
  }
});

onerFormu.addEventListener("submit", (olay) => {
  olay.preventDefault();
  if (kayitBekliyor) return;
  kayitHata.textContent = "";

  const alanlar = Object.keys(DOGRULAYICILAR);
  const sonuclar = alanlar.map((alanAdi) => alaniDogrula(alanAdi));
  const ilkHataliSira = sonuclar.indexOf(false);

  if (ilkHataliSira !== -1) {
    const ilkHatali = alanlar[ilkHataliSira];
    const odaklanilacak = ilkHatali === "tip"
      ? onerFormu.querySelector('input[name="tip"]')
      : onerFormu.elements[ilkHatali];
    odaklanilacak.focus();
    return;
  }

  const oneri = {
    ad: alanDegeri("ad"),
    eposta: alanDegeri("eposta"),
    yapimAdi: alanDegeri("yapimAdi"),
    tip: onerFormu.querySelector('input[name="tip"]:checked').value,
    kelimeler: kelimeleriAyir(alanDegeri("kelimeler")),
    not: alanDegeri("not"),
    tarih: new Date().toISOString(),
  };
  function kaydet() {
    const oncekiOneriler = depoyuOku(DEPO_ANAHTARLARI.oneriler, []);
    return depoOkunabildiMi(oncekiOneriler) && depoyaYaz(DEPO_ANAHTARLARI.oneriler, [...oncekiOneriler.deger, oneri]);
  }

  function kaydiTamamla(basarili) {
    if (!basarili) {
      kayitHata.textContent = "Önerin kaydedilemedi. Tarayıcının depolama iznini kontrol et. Bilgilerin formda duruyor.";
      return;
    }
    kayitSonrasiSifirla = true;
    onerFormu.reset();
    kayitSonrasiSifirla = false;
    basariMesaj.textContent = `${oneri.ad}, “${oneri.yapimAdi}” önerin ${oneri.kelimeler.length} kelimeyle bu tarayıcıya kaydedildi.`
      + (taslakSilindi ? "" : " Önceki taslağın duruyor.");
    onerFormu.hidden = true;
    basariKutusu.hidden = false;
    basariKutusu.focus();
  }

  const sonuc = depodaSiraliIslem(DEPO_ANAHTARLARI.oneriler, kaydet);
  if (typeof sonuc?.then !== "function") { kaydiTamamla(sonuc); return; }
  kayitBekliyor = true;
  onerFormu.setAttribute("aria-busy", "true");
  const alanlarBeklerken = [...onerFormu.querySelectorAll("input, textarea, button")].filter((alan) => !alan.disabled);
  alanlarBeklerken.forEach((alan) => { alan.disabled = true; });
  sonuc.then((basarili) => {
    alanlarBeklerken.forEach((alan) => { alan.disabled = false; });
    kayitBekliyor = false;
    onerFormu.removeAttribute("aria-busy");
    kaydiTamamla(basarili);
  });
});

onerFormu.addEventListener("reset", () => {
  Object.values(HATA_ALANLARI).forEach((id) => {
    document.getElementById(id).textContent = "";
  });
  onerFormu.querySelectorAll(".gecersiz").forEach((alan) => alan.classList.remove("gecersiz"));
  onerFormu.querySelectorAll("[aria-invalid]").forEach((alan) => alan.removeAttribute("aria-invalid"));
  const oncekiTaslak = depoyuOku(taslakAnahtari, {});
  const taslakAyni = ["ad", "eposta", "yapimAdi", "kelimeler", "not"].every((alan) =>
    oncekiTaslak.deger[alan] === undefined || oncekiTaslak.deger[alan] === onerFormu.elements[alan].value)
    && (oncekiTaslak.deger.tip === undefined || oncekiTaslak.deger.tip === (onerFormu.querySelector('input[name="tip"]:checked')?.value || ""));
  taslakSilindi = (!kayitSonrasiSifirla || (depoOkunabildiMi(oncekiTaslak) && taslakAyni)) && depodanSil(taslakAnahtari);
  kayitHata.textContent = taslakSilindi ? "" : "Taslak silinemedi.";
  // Reset olayı alanlar temizlenmeden çalışır. Sayacı sonra güncelle.
  setTimeout(notSayaciniGuncelle, 0);
});

document.getElementById("yeni-oneri").addEventListener("click", () => {
  basariKutusu.hidden = true;
  onerFormu.hidden = false;
  onerFormu.elements.ad.focus();
});

taslagiYukle();
window.addEventListener("storage", (olay) => {
  if (olay.key?.startsWith(TASLAK_ONEKI)) taslakSecenekleriniGuncelle();
});
