/* =========================================================
   SEPET
   Sepet { "urun-id": adet } şeklinde tutulur ve
   localStorage'a yazılır; sayfa yenilenince kaybolmaz.
========================================================= */
const WHATSAPP_NO = "905438919499"; // siparişlerin gideceği numara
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

/* ---------- WhatsApp ---------- */
// Mesajı hazırlayıp WhatsApp'ı açar. Göndermek kullanıcıya kalır.
function whatsappAc(mesaj) {
  window.open(`https://wa.me/${WHATSAPP_NO}?text=${encodeURIComponent(mesaj)}`, "_blank", "noopener");
}

function siparisMesaji() {
  const satirlar = sepetSatirlari().map(s => `- ${s.adet} x ${s.urun.ad}: ${tl(s.tutar)}`);
  const not = document.getElementById("siparisNotu").value.trim();
  return [
    "Merhaba, sipariş vermek istiyorum:",
    ...satirlar,
    `Toplam: ${tl(sepetToplami())}`,
    not ? `Not: ${not}` : ""
  ].filter(Boolean).join("\n");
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
  document.getElementById("siparisVer").addEventListener("click", () => whatsappAc(siparisMesaji()));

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

/* ---------- Kısa bildirim ---------- */
let bildirimSayaci;
function bildir(metin) {
  const kutu = document.getElementById("bildirim");
  kutu.textContent = metin;
  kutu.classList.add("goster");
  clearTimeout(bildirimSayaci);
  bildirimSayaci = setTimeout(() => kutu.classList.remove("goster"), 2000);
}
