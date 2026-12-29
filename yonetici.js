/* =========================================================
   YÖNETİCİ PANELİ
   Rapor, hesabı kapanan siparişlerden hesaplanır.
========================================================= */
let haftalik = [];              // seçili günle biten 7 günün kapanan siparişleri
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

paneliAc(["yonetici"], () => {
  el("onceki").addEventListener("click", () => gunuSec(gunEkle(gun, -1)));
  el("sonraki").addEventListener("click", () => gunuSec(gunEkle(gun, 1)));
  el("bugun").addEventListener("click", () => gunuSec(gunBasi(new Date())));
  el("tarih").addEventListener("change", e => {
    if (e.target.value) gunuSec(new Date(e.target.value + "T00:00"));
  });
  el("csv").addEventListener("click", csvIndir);
  el("yazdir").addEventListener("click", () => print());
  el("ornek").hidden = !DENEME_MODU;
  el("ornek").addEventListener("click", () => dene(() => veri.ornekSatisEkle(), "Rastgele örnek satışlar eklendi"));
  personeliBaslat();

  gunuSec(gun);
  veri.acikSiparisler(liste => { acik = liste; ozetiCiz(); }, izlemeHatasi);
});

function gunuSec(yeni) {
  gun = yeni;
  haftalik = [];
  el("tarih").value = isoGun(gun);
  el("tarih").max = isoGun(new Date());
  el("sonraki").disabled = gun >= gunBasi(new Date());
  el("raporBaslik").textContent = gun.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long" });
  dinlemeyiBirak();
  dinlemeyiBirak = veri.kapananlar(gunEkle(gun, -6).getTime(), gunEkle(gun, 1).getTime(), liste => {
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

  ozetiCiz();

  // Saatlik grafik: çalışma saatleri 05-23, dışında satış varsa o saat de eklenir
  const saatler = Array.from({ length: 24 }, (_, s) => ({
    etiket: String(s).padStart(2, "0"),
    ipucu: `${String(s).padStart(2, "0")}:00`,
    deger: toplamTutar(satis.filter(x => new Date(x.kapanis).getHours() === s))
  })).filter((s, i) => i >= 5 || s.deger > 0);
  el("saatlik").innerHTML = sutunGrafik(saatler);

  el("haftalik").innerHTML = sutunGrafik(Array.from({ length: 7 }, (_, i) => {
    const t = gunEkle(gun, i - 6);
    return {
      etiket: t.toLocaleDateString("tr-TR", { weekday: "short" }),
      ipucu: t.toLocaleDateString("tr-TR", { day: "numeric", month: "long" }),
      deger: toplamTutar(odenenler(gununKayitlari(t)))
    };
  }), true);

  const toplam = toplamTutar(satis);
  const pay = g => toplam ? `%${Math.round(g.tutar / toplam * 100)}` : "";
  el("urunTablo").innerHTML = tablo(["Ürün", "Adet", "Tutar"],
    grupla(kalemler, u => u.kategori + "|" + u.ad, u => u.adet, kalemTutar).map(g => {
      const [kategori, ad] = g.ad.split("|");
      return [`${kacis(ad)}<small>${kacis(kategori)}</small>`, g.adet, tl(g.tutar)];
    }));
  el("kategoriTablo").innerHTML = tablo(["Kategori", "Adet", "Tutar", "Pay"],
    grupla(kalemler, u => u.kategori, u => u.adet, kalemTutar).map(g => [kacis(g.ad), g.adet, tl(g.tutar), pay(g)]));
  el("odemeTablo").innerHTML = tablo(["Ödeme", "Sipariş", "Tutar", "Pay"],
    grupla(satis, s => s.odeme === "nakit" ? "Nakit" : "Kart", () => 1, tutar).map(g => [g.ad, g.adet, tl(g.tutar), pay(g)]));
  el("garsonTablo").innerHTML = tablo(["Garson", "Sipariş", "Tutar"],
    grupla(satis, s => s.garson, () => 1, tutar).map(g => [kacis(g.ad), g.adet, tl(g.tutar)]));

  el("siparisTablo").innerHTML = tablo(["Saat", "Masa", "Ürünler", "Garson", "Sonuç", "Tutar"],
    [...kayitlar].sort((a, b) => b.kapanis - a.kapanis).map(s => [
      saat(s.kapanis), kacis(s.masa),
      satirlar(s).map(u => `${u.adet} x ${kacis(u.ad)}`).join(", "),
      kacis(s.garson), sonucMetni(s), tl(tutar(s))
    ]));
}

function sonucMetni(s) {
  return s.sonuc === "iptal" ? "İptal" : s.odeme === "nakit" ? "Nakit" : "Kart";
}

function ozetiCiz() {
  const kayitlar = gununKayitlari(gun);
  const satis = odenenler(kayitlar);
  const iptal = kayitlar.filter(s => s.sonuc === "iptal");
  const ciro = toplamTutar(satis);
  const dun = toplamTutar(odenenler(gununKayitlari(gunEkle(gun, -1))));
  const hesap = new Set(satis.map(s => s.adisyon)).size;
  const urun = satis.flatMap(satirlar).reduce((t, u) => t + u.adet, 0);
  const fark = dun ? Math.round((ciro - dun) / dun * 100) : null;

  const kutular = [
    ["Ciro", tl(ciro), fark === null ? "Önceki gün satış yok" : `Önceki güne göre %${Math.abs(fark)} ${fark >= 0 ? "artış" : "düşüş"}`],
    ["Kapanan hesap", hesap, `${satis.length} sipariş`],
    ["Ortalama hesap", tl(hesap ? Math.round(ciro / hesap) : 0), "Hesap başına"],
    ["Satılan ürün", urun, "Adet"],
    ["İptal", iptal.length, tl(toplamTutar(iptal))]
  ];
  // Açık hesaplar şu ana aittir, geçmiş günde gösterilmez
  if (gun.getTime() === gunBasi(new Date()).getTime()) {
    kutular.push(["Açık hesap", tl(toplamTutar(acik)), `${new Set(acik.map(s => s.masa)).size} masa, ciroya dahil değil`]);
  }
  el("ozet").innerHTML = kutular.map(([ad, deger, alt]) =>
    `<div><span>${ad}</span><strong>${deger}</strong><small>${alt}</small></div>`).join("");
}

/* ---------- Grafik ve tablo ---------- */
function sutunGrafik(veriler, degerleriYaz) {
  const enBuyuk = Math.max(...veriler.map(v => v.deger));
  if (!enBuyuk) return `<p class="bos">Bu dönemde satış yok.</p>`;
  const enBuyukSira = veriler.findIndex(v => v.deger === enBuyuk);
  return `<div class="grafik">${veriler.map((v, i) => `
    <div class="sutun" tabindex="0" aria-label="${v.ipucu}: ${tl(v.deger)}">
      <span class="ipucu">${v.ipucu}<br><b>${tl(v.deger)}</b></span>
      <div class="cubuk-alan">
        ${(degerleriYaz || i === enBuyukSira) && v.deger ? `<em>${v.deger.toLocaleString("tr-TR")}</em>` : ""}
        <i style="height:${v.deger / enBuyuk * 100}%"></i>
      </div>
      <span class="etiket">${v.etiket}</span>
    </div>`).join("")}</div>`;
}

function tablo(basliklar, satirListesi) {
  if (!satirListesi.length) return `<p class="bos">Bu gün için kayıt yok.</p>`;
  return `<table><thead><tr>${basliklar.map(b => `<th scope="col">${b}</th>`).join("")}</tr></thead>
    <tbody>${satirListesi.map(s => `<tr>${s.map(h => `<td>${h}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

/* ---------- Excel (CSV) ---------- */
function csvIndir() {
  // = + - @ ile başlayan metin Excel'de formül sayılmasın
  const hucre = d => typeof d === "number" ? d : `"${String(d ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const satirListesi = [["Tarih", "Saat", "Masa", "Ürün", "Kategori", "Adet", "Birim fiyat", "Tutar", "Garson", "Sonuç", "Not"]];
  gununKayitlari(gun).sort((a, b) => a.kapanis - b.kapanis).forEach(s => satirlar(s).forEach(u => satirListesi.push([
    isoGun(gun), saat(s.kapanis), Number(s.masa), u.ad, u.kategori, u.adet, u.fiyat, u.fiyat * u.adet, s.garson, sonucMetni(s), s.not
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
    el("personelTablo").innerHTML = tablo(["İsim", "Durum", ""], liste.map(p => [
      kacis(p.ad), p.aktif ? "Aktif" : "Kapalı",
      `<button class="ikincil" data-uid="${kacis(p.uid)}" data-aktif="${p.aktif ? 0 : 1}">${p.aktif ? "Girişi kapat" : "Girişi aç"}</button>`
    ]));
  }, izlemeHatasi);
}
