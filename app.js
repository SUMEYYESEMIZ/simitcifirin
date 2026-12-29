/* =========================================================
   DURUM (STATE) VE SABİTLER
========================================================= */
const state = {
  products: [],
  activeCategorySlug: "all",
  q: "",             // arama metni
  sort: "varsayilan" // sıralama seçimi
};

// Kategoriler: menü butonları ve kategori kartları buradan üretilir
const KATEGORILER = [
  { ad: "Kahvaltı",             gorsel: "kahvalti" },
  { ad: "Sıcaklar",             gorsel: "sicaklar" },
  { ad: "Fit Kahvaltılar",      gorsel: "fit" },
  { ad: "Tost Çeşitleri",       gorsel: "tost" },
  { ad: "Soğuk Sandviçler",     gorsel: "sandvic" },
  { ad: "Simit Çeşitleri",      gorsel: "simit" },
  { ad: "Börek Çeşitleri",      gorsel: "borek" },
  { ad: "Poğaça Çeşitleri",     gorsel: "pogaca" },
  { ad: "Açma Çeşitleri",       gorsel: "acma" },
  { ad: "Fırından Lezzetler",   gorsel: "firindan" },
  { ad: "Kurabiye",             gorsel: "kurabiye" },
  { ad: "Sütlü Tatlılar",       gorsel: "sutlu" },
  { ad: "Tek Kişilik Pastalar", gorsel: "pasta" },
  { ad: "Pastalar",             gorsel: "pastalar" },
  { ad: "Şerbetli Tatlılar",    gorsel: "serbetli" },
  { ad: "Kahve",                gorsel: "kahve" },
  { ad: "Sıcak İçecekler",      gorsel: "sicak-icecekler" },
  { ad: "Soğuk İçecekler",      gorsel: "soguk-icecek" }
];

// Ana sayfada gösterilecek en sevilen ürünler (ad ile eşleşir)
const POPULAR = [
  "Çıtır Simit",
  "Kaşarlı Tost (garnitürlü)",
  "Sütlaç",
  "Americano",
  "Kıymalı Kol Böreği",
  "Bahçıvan Sandviç"
];

/* =========================================================
   YARDIMCI FONKSİYONLAR
========================================================= */
// "Sıcak İçecekler" -> "sicak-icecekler"
function slugify(s) {
  return (s || "")
    .normalize("NFD")                 // harf ile işaretini ayır (ş -> s + işaret)
    .toLocaleLowerCase("tr")
    .replace(/[\u0300-\u036f]/g, "")  // işaretleri sil
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// 1200 -> "1.200 TL"
function tl(sayi) {
  return sayi.toLocaleString("tr-TR") + " TL";
}

/* =========================================================
   BAŞLANGIÇ
========================================================= */
// Her ürüne sepet ve filtre için bir id ve kategori adresi ekle
state.products = URUNLER.map(urun => ({
  ...urun,
  id: slugify(urun.kategori + " " + urun.ad),
  katSlug: slugify(urun.kategori)
}));

document.getElementById("year").textContent = new Date().getFullYear();
setupChipbar();
initDrawer();
sepetiBaslat();
router();

window.addEventListener("hashchange", () => {
  closeMenu();
  sepetPaneli(false);
  router();
  window.scrollTo(0, 0);
});

/* =========================================================
   YÖNLENDİRİCİ (ROUTER)
   Adresteki #/... kısmına göre ilgili sayfayı çizer
========================================================= */
function router() {
  const [sayfa, kategori] = location.hash.replace("#", "").split("/").filter(Boolean);

  state.q = "";
  state.sort = "varsayilan";
  state.activeCategorySlug = (sayfa === "menu" && kategori) || "all";

  if (sayfa === "menu") renderMenu();
  else if (sayfa === "pasta-siparisi") renderPastaFormu();
  else if (sayfa === "contact") renderContact();
  else renderHome();

  syncChipbarActive(sayfa);
}

/* =========================================================
   KATEGORİ BUTONLARI VE MOBİL ÇEKMECE
========================================================= */
function setupChipbar() {
  const butonlar = [{ ad: "Tümü", slug: "all" }]
    .concat(KATEGORILER.map(k => ({ ad: k.ad, slug: slugify(k.ad) })))
    .map(k => `<a class="chip" data-cat="${k.slug}" href="#/menu${k.slug === "all" ? "" : "/" + k.slug}">${k.ad.toLocaleUpperCase("tr")}</a>`)
    .join("");

  document.querySelector(".chipbar").innerHTML = butonlar;
  document.querySelector(".chip-list").innerHTML = butonlar;
}

function syncChipbarActive(sayfa) {
  document.querySelectorAll(".chip").forEach(chip => {
    const aktif = sayfa === "menu" && chip.dataset.cat === state.activeCategorySlug;
    chip.classList.toggle("active", aktif);
  });
}

function setMenu(acik) {
  const drawer = document.getElementById("chipDrawer");
  const btn = document.getElementById("menuToggle");
  drawer.classList.toggle("open", acik);
  drawer.inert = !acik;
  btn.classList.toggle("is-open", acik);
  btn.setAttribute("aria-expanded", acik);
  document.getElementById("backdrop").hidden = !acik;
  document.body.style.overflow = acik ? "hidden" : "";
}

function closeMenu() {
  if (document.getElementById("chipDrawer").classList.contains("open")) setMenu(false);
}

function initDrawer() {
  const drawer = document.getElementById("chipDrawer");
  document.getElementById("menuToggle").addEventListener("click", () => {
    setMenu(!drawer.classList.contains("open"));
  });
  // Zaten açık olan sayfanın linkine basılınca da kapansın
  drawer.addEventListener("click", e => { if (e.target.closest("a")) closeMenu(); });

  const hepsiniKapat = () => { closeMenu(); sepetPaneli(false); };
  document.getElementById("backdrop").addEventListener("click", hepsiniKapat);
  document.addEventListener("keydown", e => { if (e.key === "Escape") hepsiniKapat(); });
}

/* =========================================================
   SAYFALAR
========================================================= */
/* --- Ana sayfa --- */
function renderHome() {
  document.getElementById("app").innerHTML = `
    <section class="hero hero-card">
      <span class="badge">1975'ten beri</span>
      <h2>Geleneksel Lezzet, Modern Sunum</h2>
      <p>Fırından yeni çıkmış simitler, günlük pastalar ve sıcak içecekler.</p>
      <div class="actions">
        <a class="btn" href="#/menu">Menüye Git</a>
        <a class="btn small" href="#/pasta-siparisi">Pasta Siparişi</a>
      </div>
    </section>
    <h3 class="home-subtitle">En Sevilenler</h3>
    <div class="grid" id="popular"></div>
  `;
  const populer = state.products.filter(p => POPULAR.includes(p.ad));
  document.getElementById("popular").append(...populer.map(Card));
}

/* --- Menü: arama + sıralama + kategoriler/ürünler --- */
function renderMenu() {
  const kategori = KATEGORILER.find(k => slugify(k.ad) === state.activeCategorySlug);

  document.getElementById("app").innerHTML = `
    <h2 class="home-subtitle">${kategori ? kategori.ad : "Menü"}</h2>
    <div class="searchbar">
      <input id="search" type="search" aria-label="Ürün ara"
             placeholder="${kategori ? "Bu kategoride ara…" : "Tüm menüde ara… (örn. simit, pasta, çay)"}">
      <select id="sort" aria-label="Sırala">
        <option value="varsayilan">Önerilen sıra</option>
        <option value="ucuz">Fiyat: düşükten yükseğe</option>
        <option value="pahali">Fiyat: yüksekten düşüğe</option>
        <option value="ad">Ada göre (A-Z)</option>
      </select>
    </div>
    <p id="sonuc" class="sonuc" role="status"></p>
    <div id="liste"></div>
  `;

  document.getElementById("search").addEventListener("input", e => {
    state.q = e.target.value;
    listeyiGuncelle();
  });
  document.getElementById("sort").addEventListener("change", e => {
    state.sort = e.target.value;
    listeyiGuncelle();
  });
  listeyiGuncelle();
}

function listeyiGuncelle() {
  const liste = document.getElementById("liste");
  const sonuc = document.getElementById("sonuc");
  const aranan = slugify(state.q); // "Çay", "cay" ve "ÇAY" aynı sonucu verir

  // Tümü sayfasında arama/sıralama yoksa kategori kartlarını göster
  if (state.activeCategorySlug === "all" && !aranan && state.sort === "varsayilan") {
    sonuc.textContent = "";
    liste.className = "cat-grid";
    liste.innerHTML = KATEGORILER.map(k => `
      <a class="cat-card" href="#/menu/${slugify(k.ad)}">
        <img src="images/cats/${k.gorsel}.webp" alt="${k.ad}" loading="lazy">
      </a>
    `).join("");
    return;
  }

  const urunler = state.products.filter(p => {
    const kategoriUygun = state.activeCategorySlug === "all" || p.katSlug === state.activeCategorySlug;
    return kategoriUygun && p.id.includes(aranan);
  });

  if (state.sort === "ucuz") urunler.sort((a, b) => a.fiyat - b.fiyat);
  if (state.sort === "pahali") urunler.sort((a, b) => b.fiyat - a.fiyat);
  if (state.sort === "ad") urunler.sort((a, b) => a.ad.localeCompare(b.ad, "tr"));

  sonuc.textContent = urunler.length ? `${urunler.length} ürün` : "Ürün bulunamadı. Başka bir kelime dene.";
  liste.className = "grid";
  liste.replaceChildren(...urunler.map(Card));
}

/* --- Özel gün pastası formu --- */
function renderPastaFormu() {
  // "Çilekli 0 no", "Çilekli 1 no" -> tek "Çilekli"
  const pastalar = state.products.filter(p => p.kategori === "Pastalar").map(p => p.ad.replace(/ \d no$/, ""));
  const cesitler = [...new Set(pastalar)];

  // En erken yarın seçilebilir (yerel saate göre YYYY-AA-GG)
  const yarin = new Date();
  yarin.setDate(yarin.getDate() + 1);
  const enErken = [
    yarin.getFullYear(),
    String(yarin.getMonth() + 1).padStart(2, "0"),
    String(yarin.getDate()).padStart(2, "0")
  ].join("-");

  document.getElementById("app").innerHTML = `
    <form id="pastaForm" class="form-kart" novalidate>
      <h2>Özel Gün Pastası Siparişi</h2>
      <p>Bilgileri doldur, mesajını hazırlayıp WhatsApp'ta açalım.</p>
      <div class="form-grid">
        ${alan("ad", "Ad soyad", `<input id="ad" name="ad" autocomplete="name">`)}
        ${alan("telefon", "Telefon", `<input id="telefon" name="telefon" type="tel" autocomplete="tel" placeholder="05xx xxx xx xx">`)}
        ${alan("tarih", "Teslim tarihi", `<input id="tarih" name="tarih" type="date" min="${enErken}">`)}
        ${alan("kisi", "Kişi sayısı", `<input id="kisi" name="kisi" type="number" min="1" max="100" inputmode="numeric">`)}
        ${alan("cesit", "Pasta çeşidi", `
          <select id="cesit" name="cesit">
            <option value="">Seçiniz</option>
            ${cesitler.map(c => `<option>${c}</option>`).join("")}
          </select>`)}
        ${alan("yazi", "Pasta üzerine yazı (isteğe bağlı)", `<input id="yazi" name="yazi" maxlength="40">`)}
      </div>
      ${alan("not", "Not (isteğe bağlı)", `<textarea id="not" name="not" rows="3" maxlength="300"></textarea>`)}
      <button class="btn" type="submit">Siparişi WhatsApp'ta aç</button>
    </form>
  `;

  const form = document.getElementById("pastaForm");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const veri = Object.fromEntries(new FormData(form));
    const hatalar = pastaFormuKontrol(veri, enErken);
    hatalariGoster(form, hatalar);
    if (Object.keys(hatalar).length === 0) whatsappAc(pastaMesaji(veri));
  });
}

// Etiket + giriş kutusu + hata satırı
function alan(id, etiket, giris) {
  return `<div class="alan"><label for="${id}">${etiket}</label>${giris}<small class="hata" id="${id}-hata"></small></div>`;
}

// Hatalı alanları { alanAdı: "mesaj" } olarak döndürür
function pastaFormuKontrol(veri, enErken) {
  const hatalar = {};
  const telefon = veri.telefon.replace(/\D/g, "").replace(/^90/, "0"); // sadece rakamlar
  const kisi = Number(veri.kisi);

  if (veri.ad.trim().length < 3) hatalar.ad = "Adını ve soyadını yaz.";
  if (!/^05\d{9}$/.test(telefon)) hatalar.telefon = "Telefonu 05xx xxx xx xx biçiminde yaz.";
  if (!veri.tarih || veri.tarih < enErken) hatalar.tarih = "Yarın veya sonrası için bir tarih seç.";
  if (!Number.isInteger(kisi) || kisi < 1 || kisi > 100) hatalar.kisi = "1 ile 100 arasında bir sayı yaz.";
  if (!veri.cesit) hatalar.cesit = "Bir pasta çeşidi seç.";
  return hatalar;
}

function hatalariGoster(form, hatalar) {
  form.querySelectorAll(".hata").forEach(kutu => {
    const id = kutu.id.replace("-hata", "");
    const giris = document.getElementById(id);
    kutu.textContent = hatalar[id] || "";
    giris.setAttribute("aria-invalid", Boolean(hatalar[id]));
    giris.setAttribute("aria-describedby", kutu.id);
  });
  form.querySelector('[aria-invalid="true"]')?.focus();
}

function pastaMesaji(veri) {
  return [
    "Merhaba, özel gün pastası siparişi vermek istiyorum:",
    `Ad soyad: ${veri.ad.trim()}`,
    `Telefon: ${veri.telefon.trim()}`,
    `Teslim tarihi: ${veri.tarih.split("-").reverse().join(".")}`,
    `Kişi sayısı: ${veri.kisi}`,
    `Pasta: ${veri.cesit}`,
    veri.yazi.trim() ? `Üzerine yazı: ${veri.yazi.trim()}` : "",
    veri.not.trim() ? `Not: ${veri.not.trim()}` : ""
  ].filter(Boolean).join("\n");
}

/* --- İletişim --- */
function renderContact() {
  document.getElementById("app").innerHTML = `
    <section class="hero iletisim">
      <div class="hero-card">
        <h2>İletişim</h2>
        <p><strong>Adres:</strong> Arapçeşme Mahallesi, Kavak Caddesi No: 20B, Gebze / Kocaeli</p>
        <p><strong>Telefon:</strong> <a href="tel:+905438919499">+90 543 891 94 99</a></p>
        <p><strong>Çalışma Saatleri:</strong> 05:00–23:59</p>
      </div>
      <div class="hero-card">
        <h3>Özel Gün Pasta Siparişi</h3>
        <p>Formu doldur, aynı gün dönüş yapalım. Eve teslimatımız sadece Trendyol üzerinden vardır.</p>
        <div class="actions">
          <a class="btn" href="#/pasta-siparisi">Formu Doldur</a>
          <a class="btn small" href="https://wa.me/${WHATSAPP_NO}" target="_blank" rel="noopener">WhatsApp</a>
        </div>
      </div>
    </section>
  `;
}

/* =========================================================
   ÜRÜN KARTI
========================================================= */
function Card(p) {
  const el = document.createElement("article");
  el.className = "card";
  el.innerHTML = `
    <img loading="lazy" src="${p.gorsel}" alt="${p.ad}">
    <div class="pad">
      <div class="card-ust">
        <h3>${p.ad}</h3>
        <div class="price">${tl(p.fiyat)}</div>
      </div>
      ${p.icindekiler ? `
        <details class="icerik">
          <summary>İçindekiler</summary>
          <ul>${p.icindekiler.map(i => `<li>${i}</li>`).join("")}</ul>
        </details>` : ""}
      <button class="btn small ekle" aria-label="${p.ad} sepete ekle">Sepete ekle</button>
    </div>
  `;
  el.querySelector(".ekle").addEventListener("click", () => sepeteEkle(p));
  return el;
}
