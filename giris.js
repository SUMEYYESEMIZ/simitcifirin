/* =========================================================
   PERSONEL GİRİŞİ
========================================================= */
const SAYFALAR = { garson: "garson.html", yonetici: "yonetici.html" };
el("denemeBilgi").hidden = !DENEME_MODU;

// Zaten giriş yapılmışsa doğrudan panele geç
veriHazir
  .then(veri => veri.oturum())
  .then(kisi => { if (kisi) location.replace(SAYFALAR[kisi.rol]); })
  .catch(hata => { el("girisHata").textContent = hataMetni(hata); });

el("girisForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;
  const { ad, sifre, rol } = Object.fromEntries(new FormData(form));
  const dugme = form.querySelector("button");
  el("girisHata").textContent = "";

  if (!ad.trim() || !sifre) {
    el("girisHata").textContent = "İsim ve şifreni yaz.";
    return;
  }

  dugme.disabled = true;
  try {
    const veri = await veriHazir;
    const kisi = await veri.giris(ad, sifre);
    if (kisi.rol !== rol) {
      await veri.cikis();
      throw { mesaj: `Bu hesap ${kisi.rol === "garson" ? "garson" : "yönetici"} hesabı. Giriş türünü değiştir.` };
    }
    location.replace(SAYFALAR[kisi.rol]);
  } catch (hata) {
    el("girisHata").textContent = hataMetni(hata);
    dugme.disabled = false;
  }
});
