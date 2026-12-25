# Ne İzlesem?

[Canlı site](https://alperenduzen.github.io/ne-izlesem/) · [GitHub deposu](https://github.com/AlperenDuzen/ne-izlesem)

Ne İzlesem?, izlemek istediğiniz şeyi birkaç kelimeyle veya bir cümleyle tarif ederek film ve dizi bulmanızı sağlar. CEN303 Web Mobil Programlama final projesi için HTML, CSS ve JavaScript ile geliştirildi.

Arşivde **2.243 film** ve **691 dizi** olmak üzere toplam **2.934 yapım** var.

## Sayfalar

- **Ana sayfa** — Konuya göre arama yapabilir veya Şans Çarkı ile rastgele bir yapım seçebilirsiniz.
- **Keşfet** — Yapımları adına göre arayabilir, türüne göre filtreleyebilir ve IMDb puanına, yıla ya da ada göre sıralayabilirsiniz.
- **Listem** — İzleyeceğiniz ve izlediğiniz yapımları tarayıcınızda saklayabilir, listenizi JSON dosyası olarak dışarı aktarabilir ve geri yükleyebilirsiniz.
- **Film Öner** — Arşive eklenmesini istediğiniz bir filmi önerebilirsiniz. Öneri ve taslak tarayıcınızda saklanır.

## Arama nasıl çalışır?

Ana sayfada arama, yapımların etiketlerini, türlerini ve konu özetlerini tarar. Otomatik tamamlama ve eş anlamlı kelimeler aramayı kolaylaştırır. Örneğin, `uzay, -korku` yazarak korku yapımlarını dışarıda bırakabilirsiniz.

`Çöp toplayan robot` gibi bir cümle yazdığınızda arama, Türkçe kelimelerin köklerini ve ilişkili kavramları da dikkate alır. Sonuçlar önce aramayla ne kadar iyi eşleştiklerine, eşitlik halinde ağırlıklı IMDb puanına göre sıralanır.

Keşfet’te Türkçe, orijinal ve diğer adlarla arama yapabilirsiniz. Her iki sayfada da sonuçları film veya diziyle sınırlayabilirsiniz.

## Yerelde çalıştırma

1. Python 3 kurulu bir bilgisayarda terminali proje klasöründe açın.
2. `python -m http.server 8000` komutunu çalıştırın.
3. Tarayıcıda [http://localhost:8000](http://localhost:8000) adresini açın.

Site, `data/data.json` dosyasını `fetch` ile okuduğu için yerel sunucu gerekir.

## Yapay zekâ kullanımı

Arama, arşiv düzenleme ve doğrulama gibi teknik görevlerde yapay zekâ desteği aldım.

## Kullanılan veri kaynakları

- **IMDb Non-Commercial Datasets** – Puan, oy sayısı, yıl, tür ve süre bilgileri kişisel ve ticari olmayan kullanım içindir. [IMDb veri kaynakları](https://developer.imdb.com/non-commercial-datasets/)
- **Wikidata (CC0)** – Ülke, Türkçe ad, Vikipedi sayfa adı, yönetmen, oyuncu, karakter, sezon ve bölüm bilgileri. [Wikidata](https://www.wikidata.org/)
- **Wikimedia Commons** – Görselin kaynağı ve lisansı detay penceresinde gösterilir. [Wikimedia Commons](https://commons.wikimedia.org/)
- **Vikipedi REST API** – `https://tr.wikipedia.org/api/rest_v1/page/summary/{başlık}`; anahtar gerektirmez. Detay penceresinde özet ve görsel için kullanılır. Sayfa adı Wikidata'dan gelen `wiki` alanıdır, tahmin yapılmaz. Türkçe sayfası olmayan yapımlarda "Türkçe Vikipedi sayfası yok" notu ve İngilizce sayfaya bağlantı (`wikiEn`) gösterilir. İçerik CC BY-SA lisanslıdır.
- **Google Fonts** – Bricolage Grotesque, Inter.

<details>
<summary>Türk yapımlarının konu özetleri için başvurulan kaynaklar</summary>

| Başlık | Yıl | Kaynak |
|---|---|---|
| Hüzün Üçgeni | 2022 | [Kaynak](<https://tr.wikipedia.org/wiki/H%C3%BCz%C3%BCn_%C3%9C%C3%A7geni>) |
| Dağ II | 2016 | [Kaynak](<https://tr.wikipedia.org/wiki/Da%C4%9F_II>) |
| Leyla ile Mecnun | 2011 | [Kaynak](<https://tr.wikipedia.org/wiki/Leyla_ile_Mecnun_%28dizi%29>) |
| Babam ve Oğlum | 2005 | [Kaynak](<https://tr.wikipedia.org/wiki/Babam_ve_O%C4%9Flum>) |
| The Water Diviner | 2014 | [Kaynak](<https://tr.wikipedia.org/wiki/Son_Umut_%28film%2C_2014%29>) |
| Eşkıya | 1996 | [Kaynak](<https://tr.wikipedia.org/wiki/E%C5%9Fk%C4%B1ya_%28film%29>) |
| Reis | 2017 | [Kaynak](<https://tr.wikipedia.org/wiki/Reis_%28film%29>) |
| G.O.R.A. | 2004 | [Kaynak](<https://tr.wikipedia.org/wiki/G.O.R.A.>) |
| 7. Koğuştaki Mucize | 2019 | [Kaynak](<https://tr.wikipedia.org/wiki/7._Ko%C4%9Fu%C5%9Ftaki_Mucize>) |
| Duvara Karşı | 2004 | [Kaynak](<https://tr.wikipedia.org/wiki/Duvara_Kar%C5%9F%C4%B1>) |
| Kış Uykusu | 2014 | [Kaynak](<https://en.wikipedia.org/wiki/Winter_Sleep_%28film%29>) |
| Fetih 1453 | 2012 | [Kaynak](<https://tr.wikipedia.org/wiki/Fetih_1453>) |
| Şahsiyet | 2018 | [Kaynak](<https://tr.wikipedia.org/wiki/%C5%9Eahsiyet_%28dizi%29>) |
| Enes Batur Hayal mi Gerçek mi? | 2018 | [Kaynak](<https://tr.wikipedia.org/wiki/Enes_Batur_Hayal_mi_Ger%C3%A7ek_mi%3F>) |
| Bir Zamanlar Anadolu'da | 2011 | [Kaynak](<https://en.wikipedia.org/wiki/Once_Upon_a_Time_in_Anatolia>) |
| A.R.O.G | 2008 | [Kaynak](<https://tr.wikipedia.org/wiki/A.R.O.G>) |
| Ayla | 2017 | [Kaynak](<https://tr.wikipedia.org/wiki/Ayla_%28film%29>) |
| Rise of Empires: Ottoman | 2020 | [Kaynak](<https://en.wikipedia.org/wiki/Rise_of_Empires%3A_Ottoman>) |
| Hababam Sınıfı | 1975 | [Kaynak](<https://tr.wikipedia.org/wiki/Hababam_S%C4%B1n%C4%B1f%C4%B1_%28film%29>) |
| Celal ile Ceren | 2013 | [Kaynak](<https://tr.wikipedia.org/wiki/Celal_ile_Ceren>) |
| Ezel | 2009 | [Kaynak](<https://www.beyazperde.com/diziler/dizi-9533/>) |
| Mustang | 2015 | [Kaynak](<https://en.wikipedia.org/wiki/Mustang_%28film%29>) |
| Vizontele | 2001 | [Kaynak](<https://tr.wikipedia.org/wiki/Vizontele>) |
| Diriliş: Ertuğrul | 2014 | [Kaynak](<https://tr.wikipedia.org/wiki/Dirili%C5%9F_Ertu%C4%9Frul>) |
| Nereye Gidiyorsun Aida? | 2020 | [Kaynak](<https://en.wikipedia.org/wiki/Quo_Vadis%2C_Aida%3F>) |
| Arif V 216 | 2018 | [Kaynak](<https://tr.wikipedia.org/wiki/Arif_V_216>) |
| Yahşi Batı | 2009 | [Kaynak](<https://tr.wikipedia.org/wiki/Yah%C5%9Fi_Bat%C4%B1>) |
| Organize İşler | 2005 | [Kaynak](<https://tr.wikipedia.org/wiki/Organize_%C4%B0%C5%9Fler>) |
| Av Mevsimi | 2010 | [Kaynak](<https://tr.wikipedia.org/wiki/Av_Mevsimi>) |
| Cumali Ceber: Allah Seni Alsın | 2017 | [Kaynak](<https://tr.wikipedia.org/wiki/Cumali_Ceber%3A_Allah_Seni_Als%C4%B1n>) |
| Gibi | 2021 | [Kaynak](<https://tr.wikipedia.org/wiki/Gibi>) |
| Hakan: Muhafız | 2018 | [Kaynak](<https://tr.wikipedia.org/wiki/Hakan%3A_Muhaf%C4%B1z>) |
| Pek Yakında | 2014 | [Kaynak](<https://tr.wikipedia.org/wiki/Pek_Yak%C4%B1nda>) |
| Nefes: Vatan Sağolsun | 2009 | [Kaynak](<https://en.wikipedia.org/wiki/Breath_%282009_film%29>) |
| Hokkabaz | 2006 | [Kaynak](<https://tr.wikipedia.org/wiki/Hokkabaz_%28film%29>) |
| Behzat Ç. Bir Ankara Polisiyesi | 2010 | [Kaynak](<https://tr.wikipedia.org/wiki/Behzat_%C3%87._Bir_Ankara_Polisiyesi>) |
| Yaşamın Kıyısında | 2007 | [Kaynak](<https://tr.wikipedia.org/wiki/Ya%C5%9Fam%C4%B1n_K%C4%B1y%C4%B1s%C4%B1nda_%28film%2C_2007%29>) |
| Ölümlü Dünya | 2018 | [Kaynak](<https://tr.wikipedia.org/wiki/%C3%96l%C3%BCml%C3%BC_D%C3%BCnya_%28film%2C_2018%29>) |
| Bir Başkadır | 2020 | [Kaynak](<https://www.netflix.com/tr/title/81106900>) |
| Aşk Laftan Anlamaz | 2016 | [Kaynak](<https://tr.wikipedia.org/wiki/A%C5%9Fk_Laftan_Anlamaz>) |
| Recep İvedik | 2008 | [Kaynak](<https://tr.wikipedia.org/wiki/Recep_%C4%B0vedik_%28film%29>) |
| Hababam Sınıfı Sınıfta Kaldı | 1975 | [Kaynak](<https://tr.wikipedia.org/wiki/Hababam_S%C4%B1n%C4%B1f%C4%B1_S%C4%B1n%C4%B1fta_Kald%C4%B1_%28film%29>) |
| Ahlat Ağacı | 2018 | [Kaynak](<https://tr.wikipedia.org/wiki/Ahlat_A%C4%9Fac%C4%B1>) |
| Her Şey Çok Güzel Olacak | 1998 | [Kaynak](<https://tr.wikipedia.org/wiki/Her_%C5%9Eey_%C3%87ok_G%C3%BCzel_Olacak>) |
| Aile Arasında | 2017 | [Kaynak](<https://en.wikipedia.org/wiki/Aile_Aras%C4%B1nda>) |
| Bambaşka Biri | 2023 | [Kaynak](<https://en.wikipedia.org/wiki/Bamba%C5%9Fka_Biri>) |
| Halka | 2019 | [Kaynak](<https://www.hurriyet.com.tr/kelebek/televizyon/suc-orgutuyle-savas-basliyor-41083172>) |
| Kelebeğin Rüyası | 2013 | [Kaynak](<https://tr.wikipedia.org/wiki/Kelebe%C4%9Fin_R%C3%BCyas%C4%B1>) |
| Kod Adı: K.O.Z. | 2015 | [Kaynak](<https://tr.wikipedia.org/wiki/Kod_Ad%C4%B1%3A_K.O.Z.>) |
| Kurtlar Vadisi | 2003 | [Kaynak](<https://tr.wikipedia.org/wiki/Kurtlar_Vadisi_%28dizi%29>) |
| Osmanlı Subayı | 2017 | [Kaynak](<https://tr.wikipedia.org/wiki/Osmanl%C4%B1_Subay%C4%B1>) |
| Kaybedenler Kulübü | 2011 | [Kaynak](<https://tr.wikipedia.org/wiki/Kaybedenler_Kul%C3%BCb%C3%BC>) |
| Rüzgara Bırak | 2025 | [Kaynak](<https://www.beyazperde.com/filmler/film-1000017127/>) |
| Thank You, Next | 2024 | [Kaynak](<https://www.cumhuriyet.com.tr/tv-rehberi/kimler-geldi-kimler-gecti-dizisinin-konusu-ne-oyunculari-kim-kimler-2200071>) |
| Zeytin Ağacı | 2022 | [Kaynak](<https://en.wikipedia.org/wiki/Zeytin_A%C4%9Fac%C4%B1>) |
| Tosun Paşa | 1976 | [Kaynak](<https://tr.wikipedia.org/wiki/Tosun_Pa%C5%9Fa_%28film%2C_1976%29>) |
| Sen Çal Kapımı | 2020 | [Kaynak](<https://en.wikipedia.org/wiki/Sen_%C3%87al_Kap%C4%B1m%C4%B1>) |
| Dağ | 2012 | [Kaynak](<https://tr.wikipedia.org/wiki/Da%C4%9F_%28film%29>) |
| Issız Adam | 2008 | [Kaynak](<https://tr.wikipedia.org/wiki/Iss%C4%B1z_Adam>) |
| Kabadayı | 2007 | [Kaynak](<https://tr.wikipedia.org/wiki/Kabaday%C4%B1_%28film%29>) |
| Atiye | 2019 | [Kaynak](<https://tr.wikipedia.org/wiki/Atiye_%28dizi%29>) |
| Düğün Dernek | 2013 | [Kaynak](<https://tr.wikipedia.org/wiki/D%C3%BC%C4%9F%C3%BCn_Dernek>) |
| Recep İvedik 2 | 2009 | [Kaynak](<https://tr.wikipedia.org/wiki/Recep_%C4%B0vedik_2>) |
| Uzak | 2002 | [Kaynak](<https://tr.wikipedia.org/wiki/Uzak_%28film%2C_2002%29>) |
| Pardon | 2005 | [Kaynak](<https://tr.wikipedia.org/wiki/Pardon>) |
| Çukur | 2017 | [Kaynak](<https://tr.wikipedia.org/wiki/%C3%87ukur_%28dizi%29>) |
| Güneşin Kızları | 2015 | [Kaynak](<https://en.wikipedia.org/wiki/G%C3%BCne%C5%9Fin_K%C4%B1zlar%C4%B1>) |
| Üç Maymun | 2008 | [Kaynak](<https://tr.wikipedia.org/wiki/%C3%9C%C3%A7_Maymun>) |
| Avrupa Yakası | 2004 | [Kaynak](<https://en.wikipedia.org/wiki/Avrupa_Yakas%C4%B1>) |
| Recep İvedik 3 | 2010 | [Kaynak](<https://tr.wikipedia.org/wiki/Recep_%C4%B0vedik_3>) |
| İçerde (dizi) | 2016 | [Kaynak](<https://tr.wikipedia.org/wiki/%C4%B0%C3%A7erde>) |
| Temmuz'da | 2000 | [Kaynak](<https://tr.wikipedia.org/wiki/Temmuz%27da>) |
| Şahmaran | 2023 | [Kaynak](<https://en.wikipedia.org/wiki/Shahmaran_%28TV_series%29>) |
| Masumiyet | 1997 | [Kaynak](<https://tr.wikipedia.org/wiki/Masumiyet_%28film%29>) |
| Eyyvah Eyvah | 2010 | [Kaynak](<https://tr.wikipedia.org/wiki/Eyyvah_Eyvah>) |
| Çöpçüler Kralı | 1977 | [Kaynak](<https://tr.wikipedia.org/wiki/%C3%87%C3%B6p%C3%A7%C3%BCler_Kral%C4%B1>) |
| Fi | 2017 | [Kaynak](<https://en.wikipedia.org/wiki/Fi_%28TV_series%29>) |
| Süt Kardeşler | 1976 | [Kaynak](<https://tr.wikipedia.org/wiki/S%C3%BCt_Karde%C5%9Fler>) |
| Hababam Sınıfı Uyanıyor | 1976 | [Kaynak](<https://tr.wikipedia.org/wiki/Hababam_S%C4%B1n%C4%B1f%C4%B1_Uyan%C4%B1yor_%28film%29>) |
| Muhteşem Yüzyıl | 2011 | [Kaynak](<https://tr.wikipedia.org/wiki/Muhte%C5%9Fem_Y%C3%BCzy%C4%B1l>) |
| Azize | 2019 | [Kaynak](<https://www.hurriyet.com.tr/kelebek/televizyon/azize-dizisinden-ilk-fragman-geldi-azize-dizisinin-oyunculari-kimdir-41344449>) |
| Ali Baba ve Yedi Cüceler | 2015 | [Kaynak](<https://tr.wikipedia.org/wiki/Ali_Baba_ve_7_C%C3%BCceler>) |
| İşler Güçler | 2012 | [Kaynak](<https://tr.wikipedia.org/wiki/%C4%B0%C5%9Fler_G%C3%BC%C3%A7ler>) |
| Masum | 2017 | [Kaynak](<https://www.dailysabah.com/arts-culture/2017/01/23/masum-turkeys-first-online-streaming-series-ready-to-roll/amp>) |
| Medcezir | 2013 | [Kaynak](<https://tr.wikipedia.org/wiki/Medcezir_%28dizi%29>) |
| Müslüm | 2018 | [Kaynak](<https://tr.wikipedia.org/wiki/M%C3%BCsl%C3%BCm_%28film%29>) |
| Siyah İnci | 2017 | [Kaynak](<https://www.theglobalagency.tv/black-pearl>) |
| Cinayet Süsü | 2019 | [Kaynak](<https://www.beyazperde.com/filmler/film-269285/>) |
| İstanbul Kırmızısı | 2017 | [Kaynak](<https://tr.wikipedia.org/wiki/%C4%B0stanbul_K%C4%B1rm%C4%B1z%C4%B1s%C4%B1_%28film%29>) |
| Kelebekler | 2018 | [Kaynak](<https://en.wikipedia.org/wiki/Butterflies_%282018_film%29>) |
| Kader | 2006 | [Kaynak](<https://tr.wikipedia.org/wiki/Kader_%28film%29>) |
| Organize İşler Sazan Sarmalı | 2019 | [Kaynak](<https://tr.wikipedia.org/wiki/Organize_%C4%B0%C5%9Fler_Sazan_Sarmal%C4%B1>) |
| Aşk Tesadüfleri Sever | 2011 | [Kaynak](<https://en.wikipedia.org/wiki/Love_Likes_Coincidences>) |
| 15/07 Şafak Vakti | 2021 | [Kaynak](<https://tr.wikipedia.org/wiki/15/07_%C5%9Eafak_Vakti>) |
| Recep İvedik 4 | 2014 | [Kaynak](<https://tr.wikipedia.org/wiki/Recep_%C4%B0vedik_4>) |
| Hababam Sınıfı Tatilde | 1977 | [Kaynak](<https://tr.wikipedia.org/wiki/Hababam_S%C4%B1n%C4%B1f%C4%B1_Tatilde>) |
| Aşk 101 | 2020 | [Kaynak](<https://en.wikipedia.org/wiki/Love_101_%28TV_series%29>) |
| Kuru Otlar Üstüne | 2023 | [Kaynak](<https://tr.wikipedia.org/wiki/Kuru_Otlar_%C3%9Cst%C3%BCne>) |
| Şabanoğlu Şaban | 1977 | [Kaynak](<https://tr.wikipedia.org/wiki/%C5%9Eaban_O%C4%9Flu_%C5%9Eaban>) |
| Cesur ve Güzel | 2016 | [Kaynak](<https://tr.wikipedia.org/wiki/Cesur_ve_G%C3%BCzel_%28dizi%2C_2016%29>) |
| Recep İvedik 5 | 2017 | [Kaynak](<https://tr.wikipedia.org/wiki/Recep_%C4%B0vedik_5>) |
| Kurtlar Vadisi Irak | 2006 | [Kaynak](<https://tr.wikipedia.org/wiki/Kurtlar_Vadisi_Irak>) |
| Unutursam Fısılda | 2014 | [Kaynak](<https://tr.wikipedia.org/wiki/Unutursam_F%C4%B1s%C4%B1lda>) |
| Vizontele Tuuba | 2003 | [Kaynak](<https://tr.wikipedia.org/wiki/Vizontele_Tuuba>) |
| İkimizin Yerine | 2016 | [Kaynak](<https://tr.wikipedia.org/wiki/%C4%B0kimizin_Yerine>) |
| Bizim Hikaye | 2015 | [Kaynak](<https://tr.wikipedia.org/wiki/Bizim_Hikaye_%28film%29>) |
| Bana Masal Anlatma | 2015 | [Kaynak](<https://tr.wikipedia.org/wiki/Bana_Masal_Anlatma>) |
| İftarlık Gazoz | 2016 | [Kaynak](<https://tr.wikipedia.org/wiki/%C4%B0ftarl%C4%B1k_Gazoz>) |
| Gemide | 1998 | [Kaynak](<https://tr.wikipedia.org/wiki/Gemide>) |
| Barda | 2007 | [Kaynak](<https://tr.wikipedia.org/wiki/Barda>) |
| Eyyvah Eyvah 2 | 2011 | [Kaynak](<https://tr.wikipedia.org/wiki/Eyyvah_Eyvah_2>) |
| Kolpaçino | 2009 | [Kaynak](<https://tr.wikipedia.org/wiki/Kolpa%C3%A7ino%3A_Bir_%C5%9Eehir_Efsanesi>) |
| Mucize | 2015 | [Kaynak](<https://tr.wikipedia.org/wiki/Mucize_%28film%29>) |
| Cep Herkülü: Naim Süleymanoğlu | 2019 | [Kaynak](<https://en.wikipedia.org/wiki/Pocket_Hercules%3A_Naim_Suleymanoglu>) |
| Behzat Ç.: Ankara Yanıyor... | 2013 | [Kaynak](<https://tr.wikipedia.org/wiki/Behzat_%C3%87._Ankara_Yan%C4%B1yor>) |
| İncir Reçeli | 2011 | [Kaynak](<https://tr.wikipedia.org/wiki/%C4%B0ncir_Re%C3%A7eli>) |
| Limonata | 2015 | [Kaynak](<https://tr.wikipedia.org/wiki/Limonata_%28film%29>) |
| İklimler | 2006 | [Kaynak](<https://en.wikipedia.org/wiki/Climates_%28film%29>) |
| Kurak Günler | 2022 | [Kaynak](<https://en.wikipedia.org/wiki/Burning_Days>) |
| Kağıttan Hayatlar | 2021 | [Kaynak](<https://tr.wikipedia.org/wiki/Ka%C4%9F%C4%B1ttan_Hayatlar>) |
| Takva | 2006 | [Kaynak](<https://tr.wikipedia.org/wiki/Takva_%28film%29>) |
| Sarmaşık | 2015 | [Kaynak](<https://tr.wikipedia.org/wiki/Sarma%C5%9F%C4%B1k_%28film%29>) |
| Vavien | 2009 | [Kaynak](<https://www.beyazperde.com/filmler/film-186512/>) |
| Baskın | 2015 | [Kaynak](<https://en.wikipedia.org/wiki/Baskin_%28film%29>) |
| Karakomik Filmler: 2 Arada | 2019 | [Kaynak](<https://www.imdb.com/title/tt8456098/>) |
| İtirazım Var | 2014 | [Kaynak](<https://tr.wikipedia.org/wiki/%C4%B0tiraz%C4%B1m_Var>) |
| Hacivat Karagöz Neden Öldürüldü? | 2006 | [Kaynak](<https://tr.wikipedia.org/wiki/Hacivat_Karag%C3%B6z_Neden_%C3%96ld%C3%BCr%C3%BCld%C3%BC%3F>) |
| Bizim İçin Şampiyon | 2018 | [Kaynak](<https://tr.wikipedia.org/wiki/Bizim_%C4%B0%C3%A7in_%C5%9Eampiyon>) |
| Çalgı Çengi | 2011 | [Kaynak](<https://tr.wikipedia.org/wiki/%C3%87alg%C4%B1_%C3%87engi>) |
| Neredesin Firuze | 2004 | [Kaynak](<https://tr.wikipedia.org/wiki/Neredesin_Firuze>) |
| Devrim Arabaları | 2008 | [Kaynak](<https://tr.wikipedia.org/wiki/Devrim_Arabalar%C4%B1>) |
| Delibal | 2015 | [Kaynak](<https://tr.wikipedia.org/wiki/Delibal>) |
| Ağır Roman | 1997 | [Kaynak](<https://tr.wikipedia.org/wiki/A%C4%9F%C4%B1r_Roman>) |
| Sınav | 2006 | [Kaynak](<https://tr.wikipedia.org/wiki/S%C4%B1nav_%28film%29>) |
| Düğün Dernek 2: Sünnet | 2015 | [Kaynak](<https://tr.wikipedia.org/wiki/D%C3%BC%C4%9F%C3%BCn_Dernek_2%3A_S%C3%BCnnet>) |
| Dedemin İnsanları | 2011 | [Kaynak](<https://tr.wikipedia.org/wiki/Dedemin_%C4%B0nsanlar%C4%B1>) |
| Yeraltı | 2012 | [Kaynak](<https://tr.wikipedia.org/wiki/Yeralt%C4%B1_%28film%2C_2012%29>) |
| Soyut Disavurumcu Bir Dostlugun Anatomisi Veyahut Yan Yana | 2025 | [Kaynak](<https://tr.wikipedia.org/wiki/Yan_Yana>) |
| Tabutta Rövaşata | 1996 | [Kaynak](<https://tr.wikipedia.org/wiki/Tabutta_R%C3%B6va%C5%9Fata>) |
| Ölümlü Dünya 2 | 2023 | [Kaynak](<https://www.beyazperde.com/filmler/film-318337/>) |
| Azizler | 2021 | [Kaynak 1](<https://en.wikipedia.org/wiki/Stuck_Apart>), [Kaynak 2](<https://media.netflix.com/en/only-on-netflix/81345777>) |
| Do Not Disturb | 2023 | [Kaynak](<https://www.beyazperde.com/filmler/film-309678/>) |
| Güneşi Gördüm | 2009 | [Kaynak](<https://tr.wikipedia.org/wiki/G%C3%BCne%C5%9Fi_G%C3%B6rd%C3%BCm>) |
| Bi Küçük Eylül Meselesi | 2014 | [Kaynak](<https://tr.wikipedia.org/wiki/Bi_K%C3%BC%C3%A7%C3%BCk_Eyl%C3%BCl_Meselesi>) |
| Karakomik Filmler: Kaçamak | 2019 | [Kaynak](<https://www.beyazperde.com/filmler/film-265538/>) |
| Sen Aydınlatırsın Geceyi | 2013 | [Kaynak](<https://tr.wikipedia.org/wiki/Sen_Ayd%C4%B1nlat%C4%B1rs%C4%B1n_Geceyi>) |
| Cebimdeki Yabancı | 2018 | [Kaynak](<https://tr.wikipedia.org/wiki/Cebimdeki_Yabanc%C4%B1>) |
| Gönül Yarası | 2005 | [Kaynak](<https://tr.wikipedia.org/wiki/G%C3%B6n%C3%BCl_Yaras%C4%B1_%28film%29>) |
| Aşk Filmlerinin Unutulmaz Yönetmeni | 1990 | [Kaynak](<https://tr.wikipedia.org/wiki/A%C5%9Fk_Filmlerinin_Unutulmaz_Y%C3%B6netmeni>) |
| Gölge Oyunu | 1993 | [Kaynak 1](<https://en.wikipedia.org/wiki/The_Shadow_Play_(1992_film)>), [Kaynak 2](<https://www.beyazperde.com/filmler/film-186819/>) |
| Yol Ayrımı | 2017 | [Kaynak](<https://www.beyazperde.com/filmler/film-256075/>) |
| Amerikalı | 1993 | [Kaynak](<https://tr.wikipedia.org/wiki/Amerikal%C4%B1_%28film%29>) |

</details>
