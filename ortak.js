/* =========================================================
   ORTAK FONKSİYONLAR (bütün sayfalar kullanır)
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

// Kullanıcının yazdığı metni HTML'e güvenle koyar (XSS önlemi)
function kacis(metin) {
  return String(metin ?? "").replace(/[&<>"']/g, k => `&#${k.charCodeAt(0)};`);
}

function saat(ms) {
  return new Date(ms).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function el(id) {
  return document.getElementById(id);
}

function masaSecenekleri(secili) {
  return Array.from({ length: MASA_SAYISI }, (_, i) => i + 1)
    .map(no => `<option value="${no}" ${no === Number(secili) ? "selected" : ""}>Masa ${no}</option>`)
    .join("");
}

/* ---------- Ürünler: her birine id ve kategori adresi ekle ---------- */
const TUM_URUNLER = URUNLER.map(urun => ({
  ...urun,
  id: slugify(urun.kategori + " " + urun.ad),
  katSlug: slugify(urun.kategori)
}));
const URUN_HARITASI = new Map(TUM_URUNLER.map(u => [u.id, u]));

/* ---------- Sipariş hesapları ---------- */
const DURUMLAR = { yeni: "Onay bekliyor", hazirlaniyor: "Hazırlanıyor", servis: "Servis edildi" };

// Müşteriden yalnızca ürün id'si ve adet gelir. Ad ve fiyat, garson
// siparişi onaylarken menüden yazılır; müşteri fiyatla oynayamaz.
function satirlar(siparis) {
  return (Array.isArray(siparis.urunler) ? siparis.urunler : []).flatMap(satir => {
    const adet = Math.min(99, Math.max(1, Math.trunc(Number(satir?.adet)) || 1));
    if (siparis.durum !== "yeni") return [{ ...satir, adet }];
    const urun = URUN_HARITASI.get(satir?.id);
    return urun ? [{ id: urun.id, ad: urun.ad, kategori: urun.kategori, fiyat: urun.fiyat, adet }] : [];
  });
}

function tutar(siparis) {
  return satirlar(siparis).reduce((t, s) => t + s.fiyat * s.adet, 0);
}

function toplamTutar(siparisler) {
  return siparisler.reduce((t, s) => t + tutar(s), 0);
}

/* ---------- Kısa bildirim ---------- */
let bildirimSayaci;
function bildir(metin) {
  const kutu = el("bildirim");
  kutu.textContent = metin;
  kutu.classList.add("goster");
  clearTimeout(bildirimSayaci);
  bildirimSayaci = setTimeout(() => kutu.classList.remove("goster"), 3500);
}
