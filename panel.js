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

const izlemeHatasi = hata => bildir(hataMetni(hata));
