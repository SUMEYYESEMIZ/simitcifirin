/* =========================================================
   YÖNETİCİ PANELİ
   Rapor, hesabı kapanan siparişlerden hesaplanır.
========================================================= */
let haftalik = [];              // hafta şeridindeki günlerin kapanan siparişleri
let haftaSonu;                  // hafta şeridinin son günü
let acik = [];                  // hâlâ açık olan hesaplar
let gun = gunBasi(new Date());  // raporun günü
let dinlemeyiBirak = () => {};

/* ---------- Tarih yardımcıları ---------- */
function gunBasi(t) { return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
function gunEkle(t, n) { return new Date(t.getFullYear(), t.getMonth(), t.getDate() + n); }
function isoGun(t) {
  return [t.getFullYear(), String(t.getMonth() + 1).padStart(2, "0"), String(t.getDate()).padStart(2, "0")].join("-");
}
const gununKayitlari = t => haftalik.filter(s => s.kapanis >= t && s.kapanis < gunEkle(t, 1));
const odenenler = liste => liste.filter(s => s.sonuc === "odendi");

const SEKMELER = ["ozet", "urunler", "siparisler", "garsonlar"];

paneliAc(["yonetici"], () => {
  el("bugun").addEventListener("click", () => gunuSec(gunBasi(new Date())));
  el("tarih").addEventListener("change", e => {
    if (e.target.value) gunuSec(new Date(e.target.value + "T00:00"));
  });
  el("hafta").addEventListener("click", e => {
    const dugme = e.target.closest("[data-gun]");
    if (dugme) gunuSec(new Date(dugme.dataset.gun + "T00:00"));
  });
  el("csv").addEventListener("click", csvIndir);
  el("yazdir").addEventListener("click", () => print());
  el("ornek").hidden = !DENEME_MODU;
  el("ornek").addEventListener("click", () => dene(() => veri.ornekSatisEkle(), "Rastgele örnek satışlar eklendi"));
  window.addEventListener("hashchange", sekmeyiAc);
  sekmeyiAc();
  personeliBaslat();

  gunuSec(gun);
  veri.acikSiparisler(liste => { acik = liste; kasayiCiz(); }, izlemeHatasi);
});

function sekmeyiAc() {
  const istenen = location.hash.slice(1);
  const sekme = SEKMELER.includes(istenen) ? istenen : "ozet";
  SEKMELER.forEach(s => { el(s).hidden = s !== sekme; });
  sekmeyiIsaretle(sekme);
  window.scrollTo(0, 0);
}

function gunuSec(yeni) {
  gun = yeni;
  el("tarih").value = isoGun(gun);
  el("tarih").max = isoGun(new Date());
  el("raporBaslik").textContent = gun.toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" });

  // Hafta şeridi bugünle biter; daha eski bir gün seçilirse o günle biter
  const bugun = gunBasi(new Date());
  haftaSonu = gun < gunEkle(bugun, -6) ? gun : bugun;
  dinlemeyiBirak();
  // Şeritteki 7 gün ve ilk günü kıyaslamak için bir önceki gün
  dinlemeyiBirak = veri.kapananlar(gunEkle(haftaSonu, -7).getTime(), gunEkle(haftaSonu, 1).getTime(), liste => {
    haftalik = liste;
    raporuCiz();
  }, izlemeHatasi);
}

/* ---------- Rapor ---------- */
// Kayıtları bir özelliğe göre toplar: { ad, adet, tutar } listesi döner
function grupla(kayitlar, anahtar, adet, tutarHesabi) {
  const gruplar = new Map();
  kayitlar.forEach(k => {
    const ad = anahtar(k);
    const g = gruplar.get(ad) || { ad, adet: 0, tutar: 0 };
    g.adet += adet(k);
    g.tutar += tutarHesabi(k);
    gruplar.set(ad, g);
  });
  return [...gruplar.values()].sort((a, b) => b.tutar - a.tutar);
}

function raporuCiz() {
  const kayitlar = gununKayitlari(gun);
  const satis = odenenler(kayitlar);
  const kalemler = satis.flatMap(satirlar);
  const kalemTutar = u => u.fiyat * u.adet;

  haftayiCiz();
  kasayiCiz();

  // Çalışma saatleri 05-23; dışında satış varsa o saat de eklenir
  const saatler = Array.from({ length: 24 }, (_, s) => ({
    etiket: String(s).padStart(2, "0"),
    deger: toplamTutar(satis.filter(x => new Date(x.kapanis).getHours() === s))
  })).filter((s, i) => i >= 5 || s.deger > 0);
  el("saatlik").innerHTML = saatGrafigi(saatler);

  const kategoriler = grupla(kalemler, u => u.kategori, u => u.adet, kalemTutar);
  const urunler = grupla(kalemler, u => u.kategori + "|" + u.ad, u => u.adet, kalemTutar)
    .map(g => { const [kategori, ad] = g.ad.split("|"); return { ...g, kategori, ad }; });

  el("kategoriTablo").innerHTML = cizgiliListe(kategoriler, "tutar", g => tl(g.tutar));
  el("enCok").innerHTML = cizgiliListe([...urunler].sort((a, b) => b.adet - a.adet).slice(0, 10), "adet", g => `${g.adet} adet`);

  el("urunTablo").innerHTML = tablo(["Ürün", "Kategori", "Adet", "Tutar"],
    urunler.map(g => [kacis(g.ad), kacis(g.kategori), g.adet, tl(g.tutar)]), 2);
  el("garsonTablo").innerHTML = tablo(["Garson", "Sipariş", "Tutar"],
    grupla(satis, s => s.garson, () => 1, tutar).map(g => [kacis(g.ad), g.adet, tl(g.tutar)]), 1);
  el("siparisTablo").innerHTML = tablo(["Saat", "Masa", "Ürünler", "Garson", "Ödeme", "Tutar"],
    [...kayitlar].sort((a, b) => b.kapanis - a.kapanis).map(s => [
      saat(s.kapanis), kacis(masaAdi(s.masa)),
      satirlar(s).map(u => `${u.adet} ${kacis(u.ad)}`).join(", "),
      kacis(s.garson), sonucMetni(s),
      s.sonuc === "iptal" ? `<s>${tl(tutar(s))}</s>` : tl(tutar(s))
    ]), 5);
}

function sonucMetni(s) {
  return s.sonuc === "iptal" ? "İptal" : s.odeme === "nakit" ? "Nakit" : "Kart";
}

/* ---------- Hafta şeridi ---------- */
function haftayiCiz() {
  const gunler = Array.from({ length: 7 }, (_, i) => gunEkle(haftaSonu, i - 6));
  const ciro = t => toplamTutar(odenenler(gununKayitlari(t)));
  const enBuyuk = Math.max(1, ...gunler.map(ciro));
  el("hafta").innerHTML = gunler.map(t => `
    <button data-gun="${isoGun(t)}" aria-pressed="${isoGun(t) === isoGun(gun)}">
      <span class="hafta-alan"><i style="height:${ciro(t) / enBuyuk * 100}%"></i></span>
      <span>${t.toLocaleDateString("tr-TR", { day: "numeric", weekday: "short" })}</span>
      <strong>${tl(ciro(t))}</strong>
    </button>`).join("");
}

/* ---------- Kasa: günün parası nereden geldi ---------- */
function kasayiCiz() {
  const kayitlar = gununKayitlari(gun);
  const satis = odenenler(kayitlar);
  const iptal = kayitlar.filter(s => s.sonuc === "iptal");
  const ciro = toplamTutar(satis);
  const onceki = toplamTutar(odenenler(gununKayitlari(gunEkle(gun, -1))));
  const hesap = new Set(satis.map(s => s.adisyon)).size;
  const urun = satis.flatMap(satirlar).reduce((t, u) => t + u.adet, 0);
  const odeme = tur => tl(toplamTutar(satis.filter(s => s.odeme === tur)));
  const fark = onceki ? Math.round((ciro - onceki) / onceki * 100) : 0;
  const kiyas = !onceki ? "" : fark === 0 ? "Bir önceki günle aynı."
    : `Bir önceki günden %${Math.abs(fark)} ${fark > 0 ? "fazla" : "az"}.`;

  const kalemler = [
    ["Nakit", odeme("nakit")],
    ["Kart", odeme("kart")],
    ["Hesap başına", tl(hesap ? Math.round(ciro / hesap) : 0)],
    [`İptal (${iptal.length} sipariş)`, tl(toplamTutar(iptal))]
  ];
  // Açık masalar şu ana aittir, geçmiş günde gösterilmez
  if (isoGun(gun) === isoGun(new Date())) {
    kalemler.push([`Henüz ödenmeyen (${new Set(acik.map(s => s.masa)).size} masa)`, tl(toplamTutar(acik))]);
  }
  el("kasa").innerHTML = `
    <div class="ciro"><h2>Ciro</h2><strong>${tl(ciro)}</strong>
      <p>${hesap} hesap kapandı, ${urun} ürün satıldı. ${kiyas}</p></div>
    <dl>${kalemler.map(([ad, deger]) => `<div><dt>${ad}</dt><dd>${deger}</dd></div>`).join("")}</dl>`;
}

/* ---------- Grafik, liste ve tablo ---------- */
const BOS = `<p class="bos">Bu gün kapanan hesap yok.</p>`;

function saatGrafigi(veriler) {
  const enBuyuk = Math.max(...veriler.map(v => v.deger));
  if (!enBuyuk) return BOS;
  const zirve = veriler.findIndex(v => v.deger === enBuyuk);
  return `<div class="saatler">${veriler.map((v, i) => `
    <div class="${i === zirve ? "zirve" : ""}" tabindex="0" aria-label="Saat ${v.etiket}: ${tl(v.deger)}">
      <span class="cubuk"><b>${tl(v.deger)}</b><i style="height:${v.deger / enBuyuk * 100}%"></i></span>
      <span>${v.etiket}</span>
    </div>`).join("")}</div>`;
}

function cizgiliListe(gruplar, alan, yazi) {
  if (!gruplar.length) return BOS;
  const enBuyuk = Math.max(...gruplar.map(g => g[alan]));
  return `<ol class="cizgili">${gruplar.map(g => `
    <li><span>${kacis(g.ad)}</span><span>${yazi(g)}</span><i style="width:${g[alan] / enBuyuk * 100}%"></i></li>`).join("")}</ol>`;
}

// sayiBas: bu sütundan sonrası sağa yaslanır
function tablo(basliklar, satirListesi, sayiBas = 99) {
  if (!satirListesi.length) return BOS;
  const sinif = i => i >= sayiBas ? ` class="sayi"` : "";
  return `<div class="tablo"><table><thead><tr>${basliklar.map((b, i) => `<th scope="col"${sinif(i)}>${b}</th>`).join("")}</tr></thead>
    <tbody>${satirListesi.map(s => `<tr>${s.map((h, i) => `<td${sinif(i)}>${h}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

/* ---------- Excel (CSV) ---------- */
function csvIndir() {
  // = + - @ ile başlayan metin Excel'de formül sayılmasın
  const hucre = d => typeof d === "number" ? d : `"${String(d ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const satirListesi = [["Tarih", "Saat", "Masa", "Ürün", "Kategori", "Adet", "Birim fiyat", "Tutar", "Garson", "Sonuç", "Not"]];
  gununKayitlari(gun).sort((a, b) => a.kapanis - b.kapanis).forEach(s => satirlar(s).forEach(u => satirListesi.push([
    isoGun(gun), saat(s.kapanis), masaAdi(s.masa), u.ad, u.kategori, u.adet, u.fiyat, u.fiyat * u.adet, s.garson, sonucMetni(s), s.not
  ])));
  if (satirListesi.length === 1) return bildir("Bu gün için kayıt yok");

  const metin = "\ufeff" + satirListesi.map(s => s.map(hucre).join(";")).join("\r\n"); // \ufeff: Türkçe harfler için
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([metin], { type: "text/csv;charset=utf-8" }));
  link.download = `satis-${isoGun(gun)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* ---------- Garson hesapları ---------- */
function personeliBaslat() {
  el("personelForm").addEventListener("submit", async e => {
    e.preventDefault();
    const ad = el("pAd").value.trim();
    const sifre = el("pSifre").value;
    const hata = slugify(ad).length < 2 ? "Garsonun ismini yaz." : sifre.length < 6 ? "Şifre en az 6 karakter olmalı." : "";
    el("personelHata").textContent = hata;
    if (hata) return;

    const dugme = e.target.querySelector("button");
    dugme.disabled = true;
    if (await dene(() => veri.personelEkle(ad, sifre), `${ad} eklendi`)) e.target.reset();
    dugme.disabled = false;
  });

  el("personelTablo").addEventListener("click", e => {
    const d = e.target.closest("[data-uid]");
    if (d) dene(() => veri.personelDurum(d.dataset.uid, d.dataset.aktif === "1"));
  });

  veri.personelIzle(liste => {
    el("personelTablo").innerHTML = !liste.length ? `<p class="bos">Henüz garson yok. Aşağıdan ekleyebilirsin.</p>`
      : tablo(["İsim", "Giriş", ""], liste.map(p => [
      kacis(p.ad), p.aktif ? "Açık" : "Kapalı",
      `<button data-uid="${kacis(p.uid)}" data-aktif="${p.aktif ? 0 : 1}">${p.aktif ? "Girişi kapat" : "Girişi aç"}</button>`
    ]));
  }, izlemeHatasi);
}
