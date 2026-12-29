/* =========================================================
   GARSON PANELİ
   Ekranlar adresle değişir: #masalar, #siparisler, #masa/5
========================================================= */
let acik = [];          // hesabı kapanmamış bütün siparişler (canlı)
let seciliMasa = null;
let suzgec = "tumu";    // masa planındaki süzgeç
let kategori = TUM_URUNLER[0].kategori;
let taslak = {};        // gönderilmemiş ürünler { id: adet }

const masaninSiparisleri = no => acik.filter(s => s.masa === no);

paneliAc(["garson", "yonetici"], () => {
  el("yoneticiLink").hidden = kisi.rol !== "yonetici";
  el("urunAra").addEventListener("input", urunleriCiz);
  document.body.addEventListener("click", tiklama);
  window.addEventListener("hashchange", ekraniAc);
  setInterval(masaPlaniniCiz, 60000); // "12 dk" yazıları ilerlesin
  ekraniAc();

  veri.acikSiparisler(liste => {
    acik = liste.sort((a, b) => a.olusturma - b.olusturma);
    masaPlaniniCiz();
    siparisleriCiz();
    adisyonuCiz();
  }, izlemeHatasi);
});

/* ---------- Ekranlar ---------- */
function ekraniAc() {
  const [ad, no] = location.hash.slice(1).split("/");
  if (ad === "adisyon") return; // telefondaki "adisyona git" bağlantısı, ekran aynı kalır
  const ekran = ["siparisler", "masa"].includes(ad) ? ad : "masalar";
  ["masalar", "siparisler", "masa"].forEach(e => { el(e).hidden = e !== ekran; });
  sekmeyiIsaretle(ekran === "siparisler" ? "siparisler" : "masalar");

  if (ekran === "masa") {
    if (seciliMasa !== Number(no)) {
      taslak = {}; // başka masanın taslağı bu masaya karışmasın
      el("taslakNot").value = "";
    }
    seciliMasa = Number(no);
    el("urunAra").value = "";
    urunleriCiz();
    taslagiCiz();
    adisyonuCiz();
  }
  window.scrollTo(0, 0);
}

/* ---------- Masa planı ---------- */
// Üstten görünüş: ortada masa, çevresinde sandalyeler
function masaSimgesi(kisi) {
  const sandalye = aci => `<g transform="rotate(${aci} 40 40)"><rect x="32" y="8" width="16" height="11" rx="3"/><rect x="30" y="3" width="20" height="4" rx="2"/></g>`;
  const acilar = kisi > 2 ? [0, 90, 180, 270] : [0, 180];
  return `<svg viewBox="0 0 80 80" aria-hidden="true">${acilar.map(sandalye).join("")}<rect x="23" y="23" width="34" height="34" rx="5"/></svg>`;
}

function masaDurumu(no) {
  const liste = masaninSiparisleri(no);
  if (liste.some(s => s.durum === "yeni")) return "bekleyen";
  return liste.length ? "dolu" : "bos";
}

function masaPlaniniCiz() {
  // Listeden kaldırılmış ama açık hesabı olan masalar da görünsün
  const eski = [...new Set(acik.map(s => s.masa))].filter(no => !MASALAR.some(m => m.no === no));
  const masalar = [...MASALAR, ...eski.map(no => ({ no, ad: masaAdi(no), kisi: 2 }))]
    .map(m => ({ ...m, durum: masaDurumu(m.no) }));

  const suzgecler = { tumu: "Tümü", dolu: "Dolu", bekleyen: "Onay bekleyen", bos: "Boş" };
  el("suzgec").innerHTML = Object.entries(suzgecler).map(([anahtar, ad]) => {
    const sayi = anahtar === "tumu" ? masalar.length : masalar.filter(m => m.durum === anahtar).length;
    return `<button data-islem="suz" data-suzgec="${anahtar}" aria-pressed="${suzgec === anahtar}">${ad} ${sayi}</button>`;
  }).join("");

  const gorunen = masalar.filter(m => suzgec === "tumu" || m.durum === suzgec);
  el("masaPlani").innerHTML = gorunen.map(m => {
    const liste = masaninSiparisleri(m.no);
    const dakika = liste.length ? Math.max(0, Math.floor((Date.now() - liste[0].olusturma) / 60000)) : 0;
    const sure = dakika < 1 ? "Şimdi" : dakika < 60 ? `${dakika} dk` : `${Math.floor(dakika / 60)} sa ${dakika % 60} dk`;
    const alt = { bos: "Boş", dolu: tl(toplamTutar(liste)), bekleyen: "Yeni sipariş" }[m.durum];
    return `<a class="masa-kutu ${m.durum}" href="#masa/${m.no}">
      ${masaSimgesi(m.kisi)}
      <strong>${kacis(m.ad)}</strong>
      <span>${alt}</span>
      ${liste.length ? `<time>${sure}</time>` : ""}
    </a>`;
  }).join("") || `<p class="bos">Bu durumda masa yok.</p>`;
}

/* ---------- Bütün siparişler ---------- */
function siparisleriCiz() {
  const bekleyen = acik.filter(s => s.durum === "yeni").length;
  el("bekleyenSayi").textContent = bekleyen;
  el("bekleyenSayi").hidden = !bekleyen;
  document.title = (bekleyen ? `(${bekleyen}) ` : "") + "Garson | Simitçi Fırın";

  el("siparisSutunlari").innerHTML = Object.entries(DURUMLAR).map(([durum, ad]) => {
    const liste = acik.filter(s => s.durum === durum);
    return `<section><h2>${ad} <span>${liste.length}</span></h2>
      ${liste.map(s => `<article class="fis ${durum}">
        <a href="#masa/${kacis(s.masa)}">${kacis(masaAdi(s.masa))}</a>
        ${siparisIci(s)}</article>`).join("") || `<p class="bos">Sipariş yok.</p>`}
    </section>`;
  }).join("");
}

// Bir siparişin satırları ve düğmeleri; hem fişte hem adisyonda kullanılır
function siparisIci(s) {
  const ilerlet = {
    yeni: `<button class="ana-dugme" data-islem="onayla" data-id="${s.id}">Onayla</button>`,
    hazirlaniyor: `<button class="ana-dugme" data-islem="servis" data-id="${s.id}">Servis edildi</button>`,
    servis: ""
  }[s.durum];
  return `
    <p class="kunye">${saat(s.olusturma)}, ${s.kaynak === "musteri" ? "müşteri verdi" : `${kacis(s.garson)} ekledi`}</p>
    <ul>${satirlar(s).map(u => `
      <li><b>${u.adet}</b><span>${kacis(u.ad)}</span><span>${tl(u.fiyat * u.adet)}</span>
        ${s.durum === "yeni" ? "" : `<button class="eksi" data-islem="eksilt" data-id="${s.id}" data-urun="${kacis(u.id)}" aria-label="${kacis(u.ad)}, bir adet çıkar">−</button>`}</li>`).join("")}
    </ul>
    ${s.not ? `<p class="not">${kacis(s.not)}</p>` : ""}
    <div class="siparis-dugmeler">${ilerlet}<button class="sade-dugme" data-islem="iptal" data-id="${s.id}">İptal et</button></div>`;
}

/* ---------- Masa ekranı: ürünler ---------- */
function urunleriCiz() {
  const aranan = slugify(el("urunAra").value);
  el("kategoriler").innerHTML = [...new Set(TUM_URUNLER.map(u => u.kategori))].map(k =>
    `<button data-islem="kategori" data-kategori="${k}" aria-pressed="${!aranan && k === kategori}">${k}</button>`).join("");

  const liste = TUM_URUNLER.filter(u => aranan ? u.id.includes(aranan) : u.kategori === kategori);
  el("urunler").innerHTML = liste.map(u => `
    <button data-islem="sec" data-id="${u.id}">
      <img src="${u.gorsel}" alt="" loading="lazy">
      <span>${u.ad.replaceAll("/", "/<wbr>")}</span><strong>${tl(u.fiyat)}</strong>
      ${taslak[u.id] ? `<b class="adet-isareti">${taslak[u.id]}</b>` : ""}
    </button>`).join("") || `<p class="bos">Bu isimde ürün yok.</p>`;
}

/* ---------- Masa ekranı: adisyon ---------- */
function adisyonuCiz() {
  if (seciliMasa === null) return;
  const liste = masaninSiparisleri(seciliMasa);
  const toplam = toplamTutar(liste);
  const bekleyenVar = liste.some(s => s.durum === "yeni");

  el("masaBaslik").textContent = masaAdi(seciliMasa);
  el("adisyonListe").innerHTML = liste.map(s => `
    <section class="adisyon-siparis ${s.durum}"><h2>${DURUMLAR[s.durum]}</h2>${siparisIci(s)}</section>`).join("") ||
    `<p class="bos">Masada açık hesap yok. Ürünlere dokunarak sipariş ekle.</p>`;
  el("adisyonAlt").innerHTML = liste.length ? `
    <div class="toplam"><span>Toplam</span><strong>${tl(toplam)}</strong></div>
    <button class="ode-dugme" data-islem="odeme" ${bekleyenVar ? "disabled" : ""}>Ödeme al</button>
    ${bekleyenVar ? `<p>Ödeme almak için önce bekleyen siparişi onayla veya iptal et.</p>` : ""}` : "";
  adisyonLinkiniYaz();
}

function adisyonLinkiniYaz() {
  const yeni = Object.values(taslak).reduce((t, a) => t + a, 0);
  el("adisyonaGit").textContent = yeni ? `${yeni} yeni ürünü gör` : `Adisyon, ${tl(toplamTutar(masaninSiparisleri(seciliMasa)))}`;
}

function taslakSatirlari() {
  return Object.entries(taslak).map(([id, adet]) => {
    const u = URUN_HARITASI.get(id);
    return { id, ad: u.ad, kategori: u.kategori, fiyat: u.fiyat, adet };
  });
}

function taslagiCiz() {
  const liste = taslakSatirlari();
  el("taslak").hidden = !liste.length;
  el("taslakListe").innerHTML = liste.map(u => `
    <div class="taslak-satir"><span>${u.ad}</span><span>${tl(u.fiyat * u.adet)}</span>
      <div><button data-islem="azalt" data-id="${u.id}" aria-label="${u.ad} azalt">−</button><b>${u.adet}</b>
      <button data-islem="sec" data-id="${u.id}" aria-label="${u.ad} artır">+</button></div>
    </div>`).join("");
  adisyonLinkiniYaz();
}

/* ---------- İşlemler ---------- */
async function tiklama(e) {
  if (e.target.closest("#adisyonaGit")) {
    e.preventDefault();
    el("adisyon").scrollIntoView({ behavior: "smooth" });
    return;
  }
  const dugme = e.target.closest("[data-islem]");
  if (!dugme) return;
  const { islem, id } = dugme.dataset;
  const siparis = acik.find(s => s.id === id);

  if (islem === "suz") { suzgec = dugme.dataset.suzgec; masaPlaniniCiz(); }
  if (islem === "kategori") {
    kategori = dugme.dataset.kategori;
    el("urunAra").value = "";
    urunleriCiz();
  }

  if (islem === "sec" || islem === "azalt") {
    const adet = (taslak[id] || 0) + (islem === "sec" ? 1 : -1);
    if (adet > 0) taslak[id] = Math.min(99, adet);
    else delete taslak[id];
    urunleriCiz();
    taslagiCiz();
  }

  if (islem === "ekle") {
    dugme.disabled = true;
    const oldu = await dene(() => veri.siparisEkle({
      masa: seciliMasa, urunler: taslakSatirlari(), not: el("taslakNot").value.trim(),
      durum: "hazirlaniyor", kaynak: "garson", garson: kisi.ad, kapali: false
    }), "Sipariş gönderildi");
    dugme.disabled = false;
    if (!oldu) return;
    taslak = {};
    el("taslakNot").value = "";
    urunleriCiz();
    taslagiCiz();
  }

  if (islem === "onayla" && siparis) {
    dugme.disabled = true;
    await dene(() => veri.guncelle(id, { urunler: satirlar(siparis), durum: "hazirlaniyor", garson: kisi.ad }), "Sipariş onaylandı");
    dugme.disabled = false;
  }
  if (islem === "servis") dene(() => veri.guncelle(id, { durum: "servis" }));
  if (islem === "iptal" && siparis) iptalEt(siparis);

  if (islem === "eksilt" && siparis) {
    const kalan = satirlar(siparis)
      .map(u => u.id === dugme.dataset.urun ? { ...u, adet: u.adet - 1 } : u)
      .filter(u => u.adet > 0);
    if (kalan.length) dene(() => veri.guncelle(id, { urunler: kalan }));
    else iptalEt(siparis);
  }

  if (islem === "odeme") odemeAl();
}

async function odemeAl() {
  const masa = seciliMasa;
  const liste = masaninSiparisleri(masa);
  const odeme = await sor(`${tl(toplamTutar(liste))}`, `${masaAdi(masa)} hesabı nasıl ödendi?`,
    [{ ad: "Nakit", deger: "nakit" }, { ad: "Kart", deger: "kart" }]);
  if (!odeme) return;
  const adisyon = crypto.randomUUID(); // aynı hesaptaki siparişleri birbirine bağlar
  const oldu = await dene(() => veri.kapat(liste.map(s => ({
    id: s.id, alanlar: { sonuc: "odendi", odeme, adisyon, garson: kisi.ad }
  }))), `${masaAdi(masa)} hesabı kapandı`);
  if (oldu) location.hash = "masalar";
}

async function iptalEt(siparis) {
  const evet = await sor("Sipariş iptal edilsin mi?", `${masaAdi(siparis.masa)}, ${tl(tutar(siparis))}`,
    [{ ad: "İptal et", deger: true, sinif: "tehlike-dugme" }]);
  if (!evet) return;
  dene(() => veri.kapat([{
    id: siparis.id,
    alanlar: { sonuc: "iptal", urunler: satirlar(siparis), durum: siparis.durum === "yeni" ? "hazirlaniyor" : siparis.durum, garson: kisi.ad }
  }]), "Sipariş iptal edildi");
}
