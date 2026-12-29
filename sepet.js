/* =========================================================
   SEPET
   Sepet { "urun-id": adet } şeklinde tutulur ve
   localStorage'a yazılır; sayfa yenilenince kaybolmaz.
========================================================= */
const SEPET_ANAHTARI = "simitci-sepet";

let sepet = sepetiOku();

/* ---------- Kayıt ---------- */
function sepetiOku() {
  try {
    return JSON.parse(localStorage.getItem(SEPET_ANAHTARI)) || {};
  } catch (hata) {
    return {}; // kayıt bozuksa veya tarayıcı izin vermiyorsa boş başla
  }
}

function sepetiKaydet() {
  try {
    localStorage.setItem(SEPET_ANAHTARI, JSON.stringify(sepet));
  } catch (hata) {
    console.warn("Sepet kaydedilemedi:", hata);
  }
}

/* ---------- İşlemler ---------- */
// fark: +1 ekler, -1 azaltır. Adet 0 olunca ürün sepetten çıkar.
function adetDegistir(id, fark) {
  const yeniAdet = (sepet[id] || 0) + fark;
  if (yeniAdet > 0) sepet[id] = yeniAdet;
  else delete sepet[id];
  sepetiKaydet();
  sepetiCiz();
}

function sepeteEkle(urun) {
  adetDegistir(urun.id, 1);
  bildir(`${urun.ad} sepete eklendi`);
}

// Sepetteki id'leri gerçek ürünlerle eşleştirir
function sepetSatirlari() {
  return state.products
    .filter(urun => sepet[urun.id])
    .map(urun => ({ urun, adet: sepet[urun.id], tutar: urun.fiyat * sepet[urun.id] }));
}

function sepetToplami() {
  return sepetSatirlari().reduce((toplam, satir) => toplam + satir.tutar, 0);
}

/* ---------- Ekrana çizme ---------- */
function sepetiCiz() {
  const satirlar = sepetSatirlari();
  const toplamAdet = satirlar.reduce((t, s) => t + s.adet, 0);

  document.getElementById("sepetAdet").textContent = toplamAdet;
  document.getElementById("sepetToplam").textContent = tl(sepetToplami());
  document.querySelector(".sepet-alt").hidden = satirlar.length === 0;

  const liste = document.getElementById("sepetListe");
  if (satirlar.length === 0) {
    liste.innerHTML = `<p class="bos">Sepetin boş. Menüden ürün ekleyebilirsin.</p>`;
    return;
  }

  liste.innerHTML = satirlar.map(({ urun, adet, tutar }) => `
    <div class="sepet-satir">
      <img src="${urun.gorsel}" alt="">
      <div>
        <strong>${urun.ad}</strong>
        <div class="adet" data-id="${urun.id}">
          <button data-fark="-1" aria-label="${urun.ad} azalt">−</button>
          <span>${adet}</span>
          <button data-fark="1" aria-label="${urun.ad} artır">+</button>
        </div>
      </div>
      <span class="price">${tl(tutar)}</span>
    </div>
  `).join("");
}

/* ---------- Masa ve sipariş gönderme ---------- */
const MASA_ANAHTARI = "simitci-masa";
const SIPARIS_ANAHTARI = "simitci-son-siparis";

function kayitOku(anahtar) {
  try { return localStorage.getItem(anahtar); } catch (hata) { return null; }
}
function kayitYaz(anahtar, deger) {
  try { localStorage.setItem(anahtar, deger); } catch (hata) { /* kayıt izni yok, sorun değil */ }
}

function masaSec(no) {
  const gecerli = MASALAR.some(m => m.no === Number(no) && !m.gizli);
  el("masaNo").value = gecerli ? String(Number(no)) : "";
  kayitYaz(MASA_ANAHTARI, el("masaNo").value);
}

async function siparisGonder() {
  const dugme = el("siparisVer");
  const masa = Number(el("masaNo").value);
  el("sepetHata").textContent = masa ? "" : "Önce masa numaranı seç.";
  if (!masa) return el("masaNo").focus();

  dugme.disabled = true; // çift tıklamada iki sipariş gitmesin
  try {
    const veri = await veriHazir;
    const id = await veri.siparisEkle({
      masa,
      urunler: sepetSatirlari().map(s => ({ id: s.urun.id, adet: s.adet })),
      not: el("siparisNotu").value.trim(),
      durum: "yeni", kaynak: "musteri", kapali: false
    });
    sepet = {};
    sepetiKaydet();
    sepetiCiz();
    el("siparisNotu").value = "";
    kayitYaz(SIPARIS_ANAHTARI, id);
    siparisiTakipEt(id);
    bildir("Siparişin garsona iletildi");
  } catch (hata) {
    el("sepetHata").textContent = hataMetni(hata);
  } finally {
    dugme.disabled = false;
  }
}

// Son siparişin durumunu canlı gösterir
let takibiBirak = () => {};
async function siparisiTakipEt(id) {
  if (!id) return;
  const veri = await veriHazir;
  takibiBirak();
  takibiBirak = veri.siparisIzle(id, siparis => {
    const kutu = el("siparisDurum");
    kutu.hidden = !siparis || siparis.sonuc === "odendi";
    if (kutu.hidden) return;
    const durum = siparis.sonuc === "iptal" ? "İptal edildi" : DURUMLAR[siparis.durum];
    kutu.innerHTML = `<strong>Son siparişin: ${durum}</strong><br>${kacis(masaAdi(siparis.masa))}, ${tl(tutar(siparis))}`;
  }, hata => console.error(hata));
}

/* ---------- Panel aç/kapat ve olaylar ---------- */
function sepetPaneli(acik) {
  const panel = document.getElementById("sepetPanel");
  const dugme = document.getElementById("sepetAc");
  if (!acik && !panel.classList.contains("open")) return;

  panel.classList.toggle("open", acik);
  panel.inert = !acik;
  dugme.setAttribute("aria-expanded", acik);
  document.getElementById("backdrop").hidden = !acik;
  document.body.style.overflow = acik ? "hidden" : "";
  (acik ? document.getElementById("sepetKapat") : dugme).focus();
}

function sepetiBaslat() {
  document.getElementById("sepetAc").addEventListener("click", () => sepetPaneli(true));
  document.getElementById("sepetKapat").addEventListener("click", () => sepetPaneli(false));
  document.getElementById("siparisVer").addEventListener("click", siparisGonder);
  el("masaNo").insertAdjacentHTML("beforeend",
    MASALAR.filter(m => !m.gizli).map(m => `<option value="${m.no}">${m.ad}</option>`).join(""));
  masaSec(kayitOku(MASA_ANAHTARI));
  el("masaNo").addEventListener("change", e => {
    masaSec(e.target.value);
    el("sepetHata").textContent = "";
  });
  siparisiTakipEt(kayitOku(SIPARIS_ANAHTARI)).catch(hata => console.error(hata));

  document.getElementById("sepetBosalt").addEventListener("click", () => {
    sepet = {};
    sepetiKaydet();
    sepetiCiz();
  });

  // + ve − düğmeleri sonradan çizildiği için olayı listeden dinliyoruz
  document.getElementById("sepetListe").addEventListener("click", e => {
    const dugme = e.target.closest("[data-fark]");
    if (!dugme) return;
    const id = dugme.parentElement.dataset.id;
    const fark = Number(dugme.dataset.fark);
    adetDegistir(id, fark);
    // Liste yeniden çizildi; klavye kullanan kişi yerini kaybetmesin
    const ayni = document.querySelector(`.adet[data-id="${id}"] [data-fark="${fark}"]`);
    (ayni || document.getElementById("sepetKapat")).focus();
  });

  sepetiCiz();
}
