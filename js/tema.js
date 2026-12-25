// Açılışta beyaz ekran parlamasın diye temayı sayfa çizilmeden uygula.
(function temayiUygula() {
  let kayitliTema = null;
  try {
    kayitliTema = localStorage.getItem("ni-tema");
  } catch (hata) {
  }

  if (!["acik", "karanlik"].includes(kayitliTema)) kayitliTema = null;
  const sistemKaranlikMi = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;

  if (kayitliTema === "karanlik" || (kayitliTema === null && sistemKaranlikMi)) {
    document.documentElement.classList.add("karanlik");
  }
})();
