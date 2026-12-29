/* =========================================================
   GARSON PANELİ
========================================================= */
let acik = [];        // hesabı kapanmamış bütün siparişler (canlı)
let seciliMasa = 1;
let taslak = {};      // eklenmek üzere seçilen ürünler { id: adet }

const masaninSiparisleri = no => acik.filter(s => s.masa === no);

paneliAc(["garson", "yonetici"], () => {
  el("yoneticiLink").hidden = kisi.rol !== "yonetici";
  el("urunKategori").innerHTML = `<option value="">Tüm kategoriler</option>` +
    [...new Set(TUM_URUNLER.map(u => u.kategori))].map(k => `<option>${k}</option>`).join("");
  el("urunAra").addEventListener("input", urunleriCiz);
  el("urunKategori").addEventListener("change", urunleriCiz);
  document.querySelector(".garson").addEventListener("click", tiklama);
  urunleriCiz();

  veri.acikSiparisler(liste => {
    acik = liste.sort((a, b) => a.olusturma - b.olusturma);
    hepsiniCiz();
  }, izlemeHatasi);
});

/* ---------- Çizim ---------- */
function hepsiniCiz() {
  bekleyenleriCiz();
  masalariCiz();
  hesabiCiz();
}

function bekleyenleriCiz() {
  const bekleyen = acik.filter(s => s.durum === "yeni");
  el("bekleyenSayi").textContent = bekleyen.length;
  document.title = (bekleyen.length ? `(${bekleyen.length}) ` : "") + "Garson Paneli | Simitçi Fırın";
  el("bekleyenler").innerHTML = bekleyen.map(siparisKarti).join("") ||
    `<p class="bos">Bekleyen sipariş yok.</p>`;
}

function masalariCiz() {
  el("masalar").innerHTML = Array.from({ length: MASA_SAYISI }, (_, i) => {
    const no = i + 1;
    const liste = masaninSiparisleri(no);
    const yeni = liste.some(s => s.durum === "yeni");
    const durum = yeni ? "Yeni sipariş" : liste.length ? tl(toplamTutar(liste)) : "Boş";
    return `<button data-islem="masa" data-masa="${no}" aria-pressed="${no === seciliMasa}"
      class="masa ${yeni ? "yeni" : liste.length ? "dolu" : ""}"><strong>${no}</strong><small>${durum}</small></button>`;
  }).join("");
}

function siparisKarti(s) {
  const dugmeler = {
    yeni: `<button class="btn small" data-islem="onayla" data-id="${s.id}">Onayla</button>`,
    hazirlaniyor: `<button class="btn small" data-islem="servis" data-id="${s.id}">Servis edildi</button>`,
    servis: ""
  };
  return `
    <article class="siparis">
      <div class="siparis-ust">
        <strong>Masa ${kacis(s.masa)}</strong>
        <span class="durum ${s.durum}">${DURUMLAR[s.durum]}</span>
        <span class="soluk">${saat(s.olusturma)}, ${s.kaynak === "musteri" ? "müşteri" : kacis(s.garson)}</span>
      </div>
      <ul>${satirlar(s).map(u => `
        <li><span>${u.adet} x ${kacis(u.ad)}</span><span>${tl(u.fiyat * u.adet)}</span>
          ${s.durum === "yeni" ? "" : `<button class="eksi" data-islem="eksilt" data-id="${s.id}" data-urun="${kacis(u.id)}" aria-label="${kacis(u.ad)} bir adet çıkar">−</button>`}
        </li>`).join("")}
      </ul>
      ${s.not ? `<p class="not">Not: ${kacis(s.not)}</p>` : ""}
      <div class="siparis-alt">
        ${dugmeler[s.durum]}
        <button class="ikincil" data-islem="iptal" data-id="${s.id}">İptal et</button>
      </div>
    </article>`;
}

function hesabiCiz() {
  const liste = masaninSiparisleri(seciliMasa);
  const bekleyenVar = liste.some(s => s.durum === "yeni");
  el("masaBaslik").textContent = `Masa ${seciliMasa}`;
  el("hesap").innerHTML = liste.length === 0
    ? `<p class="bos">Bu masada açık hesap yok. Aşağıdan ürün ekleyebilirsin.</p>`
    : `${liste.map(siparisKarti).join("")}
      <div class="hesap-toplam"><span>Hesap</span><strong>${tl(toplamTutar(liste))}</strong></div>
      <div class="siparis-alt">
        <button class="btn" data-islem="kapat" data-odeme="nakit" ${bekleyenVar ? "disabled" : ""}>Nakit ödendi</button>
        <button class="btn" data-islem="kapat" data-odeme="kart" ${bekleyenVar ? "disabled" : ""}>Kartla ödendi</button>
      </div>
      ${bekleyenVar ? `<p class="soluk">Hesabı kapatmak için önce bekleyen siparişi onayla veya iptal et.</p>` : ""}`;
}

function urunleriCiz() {
  const aranan = slugify(el("urunAra").value);
  const kategori = el("urunKategori").value;
  const liste = TUM_URUNLER.filter(u => u.id.includes(aranan) && (!kategori || u.kategori === kategori));
  el("urunler").innerHTML = liste.map(u => `
    <button data-islem="sec" data-id="${u.id}"><span>${u.ad}<small>${u.kategori}</small></span><strong>${tl(u.fiyat)}</strong></button>
  `).join("") || `<p class="bos">Ürün bulunamadı.</p>`;
}

function taslakSatirlari() {
  return Object.entries(taslak).map(([id, adet]) => {
    const u = URUN_HARITASI.get(id);
    return { id, ad: u.ad, kategori: u.kategori, fiyat: u.fiyat, adet };
  });
}

function taslagiCiz() {
  const liste = taslakSatirlari();
  el("taslak").hidden = liste.length === 0;
  const eskiNot = el("taslakNot")?.value || "";
  el("taslak").innerHTML = `
    ${liste.map(u => `
      <div class="taslak-satir"><span>${u.ad}</span>
        <div class="adet">
          <button data-islem="azalt" data-id="${u.id}" aria-label="${u.ad} azalt">−</button>
          <span>${u.adet}</span>
          <button data-islem="sec" data-id="${u.id}" aria-label="${u.ad} artır">+</button>
        </div></div>`).join("")}
    <div class="taslak-alt">
      <select id="taslakMasa" aria-label="Masa numarası">${masaSecenekleri(seciliMasa)}</select>
      <input id="taslakNot" maxlength="200" placeholder="Not (isteğe bağlı)" aria-label="Not" value="${kacis(eskiNot)}">
    </div>
    <button class="btn" data-islem="ekle">Siparişi ekle (${tl(liste.reduce((t, u) => t + u.fiyat * u.adet, 0))})</button>`;
}

/* ---------- İşlemler ---------- */
async function tiklama(e) {
  const dugme = e.target.closest("[data-islem]");
  if (!dugme) return;
  const { islem, id } = dugme.dataset;
  const siparis = acik.find(s => s.id === id);

  if (islem === "masa") {
    seciliMasa = Number(dugme.dataset.masa);
    masalariCiz();
    hesabiCiz();
    if (el("taslakMasa")) el("taslakMasa").value = seciliMasa;
    if (matchMedia("(max-width:900px)").matches) el("masaDetay").scrollIntoView({ behavior: "smooth" });
  }

  if (islem === "sec") { taslak[id] = Math.min(99, (taslak[id] || 0) + 1); taslagiCiz(); }
  if (islem === "azalt") { if (--taslak[id] < 1) delete taslak[id]; taslagiCiz(); }

  if (islem === "ekle") {
    const masa = Number(el("taslakMasa").value);
    dugme.disabled = true;
    const oldu = await dene(() => veri.siparisEkle({
      masa, urunler: taslakSatirlari(), not: el("taslakNot").value.trim(),
      durum: "hazirlaniyor", kaynak: "garson", garson: kisi.ad, kapali: false
    }), `Sipariş masa ${masa} hesabına eklendi`);
    dugme.disabled = false;
    if (!oldu) return;
    taslak = {};
    el("taslakNot").value = "";
    taslagiCiz();
    seciliMasa = masa;
    hepsiniCiz();
  }

  if (islem === "onayla" && siparis) {
    dugme.disabled = true;
    await dene(() => veri.guncelle(id, { urunler: satirlar(siparis), durum: "hazirlaniyor", garson: kisi.ad }),
      `Masa ${siparis.masa} siparişi onaylandı`);
    dugme.disabled = false;
  }
  if (islem === "servis") dene(() => veri.guncelle(id, { durum: "servis" }));

  if (islem === "iptal" && siparis && confirm(`Masa ${siparis.masa} siparişi iptal edilsin mi?`)) iptalEt(siparis);

  if (islem === "eksilt" && siparis) {
    const kalan = satirlar(siparis)
      .map(u => u.id === dugme.dataset.urun ? { ...u, adet: u.adet - 1 } : u)
      .filter(u => u.adet > 0);
    if (kalan.length) dene(() => veri.guncelle(id, { urunler: kalan }));
    else if (confirm("Bu son ürün. Sipariş iptal edilsin mi?")) iptalEt(siparis);
  }

  if (islem === "kapat") {
    const liste = masaninSiparisleri(seciliMasa);
    const odeme = dugme.dataset.odeme;
    if (!confirm(`Masa ${seciliMasa} hesabı ${tl(toplamTutar(liste))}, ${odeme} ödendi olarak kapatılsın mı?`)) return;
    dugme.disabled = true;
    const adisyon = crypto.randomUUID(); // aynı hesaptaki siparişleri birbirine bağlar
    await dene(() => veri.kapat(liste.map(s => ({
      id: s.id, alanlar: { sonuc: "odendi", odeme, adisyon, garson: kisi.ad }
    }))), `Masa ${seciliMasa} hesabı kapatıldı`);
    dugme.disabled = false;
  }
}

function iptalEt(siparis) {
  return dene(() => veri.kapat([{
    id: siparis.id,
    alanlar: { sonuc: "iptal", urunler: satirlar(siparis), durum: siparis.durum === "yeni" ? "hazirlaniyor" : siparis.durum, garson: kisi.ad }
  }]), "Sipariş iptal edildi");
}
