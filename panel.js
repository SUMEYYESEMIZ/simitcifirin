/* =========================================================
   GARSON VE YÖNETİCİ PANELİNİN ORTAK KISMI
========================================================= */
let veri; // veri katmanı
let kisi; // giriş yapan kişi: { uid, ad, rol }

// Sayfayı sadece izin verilen roller açabilir
async function paneliAc(roller, basla) {
  el("denemeNotu").hidden = !DENEME_MODU;
  try {
    veri = await veriHazir;
    kisi = await veri.oturum();
    if (!kisi) return location.replace("giris.html");
    if (!roller.includes(kisi.rol)) return location.replace("garson.html");

    el("kisiAdi").textContent = kisi.ad;
    el("cikis").addEventListener("click", async () => {
      await veri.cikis();
      location.replace("giris.html");
    });
    saatiYaz();
    setInterval(saatiYaz, 10000);
    document.body.classList.add("hazir");
    basla();
  } catch (hata) {
    document.body.classList.add("hazir");
    bildir(hataMetni(hata));
  }
}

// Bir işlemi dener, olmazsa ekranda söyler. Başarılıysa true döner.
async function dene(islem, basari) {
  try {
    await islem();
    if (basari) bildir(basari);
    return true;
  } catch (hata) {
    bildir(hataMetni(hata));
    return false;
  }
}

// Tarayıcının kendi uyarısı yerine sitenin penceresi.
// secenekler: [{ ad, deger, sinif }]. Seçilen değeri, vazgeçilirse null döndürür.
function sor(baslik, metin, secenekler) {
  const pencere = el("pencere");
  el("pencereBaslik").textContent = baslik;
  el("pencereMetin").textContent = metin;
  el("pencereDugmeler").innerHTML = secenekler
    .map((s, i) => `<button data-sira="${i}" class="${s.sinif || "ana-dugme"}">${s.ad}</button>`).join("") +
    `<button data-sira="-1" class="sade-dugme">Vazgeç</button>`;
  pencere.returnValue = "";
  pencere.showModal();
  el("pencereDugmeler").onclick = e => {
    const dugme = e.target.closest("[data-sira]");
    if (dugme) pencere.close(dugme.dataset.sira);
  };
  return new Promise(cevapla => {
    pencere.onclose = () => cevapla(secenekler[Number(pencere.returnValue || -1)]?.deger ?? null);
  });
}

// Üst menüde açık olan sayfayı işaretler
function sekmeyiIsaretle(ad) {
  document.querySelectorAll("[data-sekme]").forEach(a => {
    if (a.dataset.sekme === ad) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

function saatiYaz() {
  el("saat").textContent = saat(Date.now());
}

const izlemeHatasi = hata => bildir(hataMetni(hata));
