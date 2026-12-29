/* =========================================================
   VERİ KATMANI
   Sayfalar veritabanını doğrudan bilmez, buradaki
   fonksiyonları çağırır. İki çalışma şekli vardır:
     1) Firebase: gerçek kullanım, bütün cihazlar ortak
     2) Deneme modu: ayarlar.js boşsa, sadece bu tarayıcıda
========================================================= */
const DENEME_MODU = !FIREBASE_AYARI.apiKey;
const veriHazir = DENEME_MODU ? Promise.resolve(denemeVerisi()) : firebaseVerisi();
veriHazir.catch(() => {}); // hatayı kullanan sayfa gösterir

const YONETICI_KULLANICI = "yonetici";

// Hata kodlarını Türkçe mesaja çevirir
function hataMetni(hata) {
  const kodlar = {
    "auth/invalid-credential": "İsim veya şifre hatalı.",
    "auth/wrong-password": "İsim veya şifre hatalı.",
    "auth/user-not-found": "İsim veya şifre hatalı.",
    "auth/invalid-email": "İsim veya şifre hatalı.",
    "auth/user-disabled": "Bu hesap kapatılmış.",
    "auth/too-many-requests": "Çok fazla deneme yapıldı. Biraz sonra tekrar dene.",
    "auth/network-request-failed": "İnternet bağlantısı kurulamadı.",
    "auth/email-already-in-use": "Bu isim zaten kullanılıyor.",
    "auth/weak-password": "Şifre en az 6 karakter olmalı.",
    "permission-denied": "Bu işlem için yetkin yok.",
    "unavailable": "İnternet bağlantısı kurulamadı."
  };
  console.error(hata);
  return kodlar[hata?.code] || hata?.mesaj || "Bir sorun oluştu. Tekrar dene.";
}

/* ---------- 1) FIREBASE ---------- */
async function firebaseVerisi() {
  const adres = "https://www.gstatic.com/firebasejs/13.5.1/";
  const [App, Auth, Db] = await Promise.all([
    import(adres + "firebase-app.js"),
    import(adres + "firebase-auth.js"),
    import(adres + "firebase-firestore.js")
  ]);
  const uygulama = App.initializeApp(FIREBASE_AYARI);
  const auth = Auth.getAuth(uygulama);
  const db = Db.getFirestore(uygulama);
  const siparisler = Db.collection(db, "siparisler");
  const eposta = ad => `${slugify(ad)}@${EPOSTA_ALANI}`;

  const oku = belge => {
    const v = belge.data({ serverTimestamps: "estimate" });
    return { ...v, id: belge.id, olusturma: v.olusturma?.toMillis(), kapanis: v.kapanis?.toMillis() };
  };

  // Rol, kullanıcının yazdığından değil veritabanından belirlenir
  async function kullaniciyiBul(user) {
    if (user.email === eposta(YONETICI_KULLANICI)) return { uid: user.uid, ad: "Yönetici", rol: "yonetici" };
    const belge = await Db.getDoc(Db.doc(db, "personel", user.uid));
    if (!belge.exists() || !belge.data().aktif) return null;
    return { uid: user.uid, ad: belge.data().ad, rol: "garson" };
  }

  return {
    async giris(ad, sifre) {
      const { user } = await Auth.signInWithEmailAndPassword(auth, eposta(ad), sifre);
      const kisi = await kullaniciyiBul(user);
      if (!kisi) {
        await Auth.signOut(auth);
        throw { mesaj: "Bu hesap aktif değil. Yöneticiye danış." };
      }
      return kisi;
    },
    cikis: () => Auth.signOut(auth),
    async oturum() {
      await auth.authStateReady();
      return auth.currentUser ? kullaniciyiBul(auth.currentUser) : null;
    },

    async siparisEkle(siparis) {
      const belge = await Db.addDoc(siparisler, { ...siparis, olusturma: Db.serverTimestamp() });
      return belge.id;
    },
    siparisIzle: (id, cb, hata) =>
      Db.onSnapshot(Db.doc(siparisler, id), b => cb(b.exists() ? oku(b) : null), hata),
    acikSiparisler: (cb, hata) =>
      Db.onSnapshot(Db.query(siparisler, Db.where("kapali", "==", false)), s => cb(s.docs.map(oku)), hata),
    kapananlar: (bas, son, cb, hata) =>
      Db.onSnapshot(Db.query(siparisler,
        Db.where("kapanis", ">=", new Date(bas)), Db.where("kapanis", "<", new Date(son))),
        s => cb(s.docs.map(oku)), hata),
    guncelle: (id, alanlar) => Db.updateDoc(Db.doc(siparisler, id), alanlar),
    // Birden fazla siparişi tek seferde kapatır: ya hepsi olur ya hiçbiri
    kapat(degisiklikler) {
      const toplu = Db.writeBatch(db);
      degisiklikler.forEach(({ id, alanlar }) =>
        toplu.update(Db.doc(siparisler, id), { ...alanlar, kapali: true, kapanis: Db.serverTimestamp() }));
      return toplu.commit();
    },

    personelIzle: (cb, hata) =>
      Db.onSnapshot(Db.collection(db, "personel"), s => cb(s.docs.map(b => ({ ...b.data(), uid: b.id }))), hata),
    async personelEkle(ad, sifre) {
      // İkinci bir uygulama açıyoruz ki yöneticinin oturumu kapanmasın
      const gecici = App.initializeApp(FIREBASE_AYARI, "personel-ekle-" + Date.now());
      try {
        const geciciAuth = Auth.initializeAuth(gecici, { persistence: Auth.inMemoryPersistence });
        const { user } = await Auth.createUserWithEmailAndPassword(geciciAuth, eposta(ad), sifre);
        await Db.setDoc(Db.doc(db, "personel", user.uid), { ad, aktif: true });
      } finally {
        await App.deleteApp(gecici);
      }
    },
    personelDurum: (uid, aktif) => Db.updateDoc(Db.doc(db, "personel", uid), { aktif })
  };
}

/* ---------- 2) DENEME MODU ---------- */
// Buradaki şifreler gerçek değildir; sadece siteyi denemek içindir.
function denemeVerisi() {
  const ANAHTAR = "simitci-deneme";
  const dinleyenler = new Set();
  const bos = {
    siparisler: [],
    personel: [
      { uid: "p0", ad: "Yönetici", sifre: "yonetici123", aktif: true },
      { uid: "p1", ad: "Garson", sifre: "garson123", aktif: true }
    ]
  };
  const oku = () => JSON.parse(localStorage.getItem(ANAHTAR)) || structuredClone(bos);
  const haberVer = () => dinleyenler.forEach(f => f());
  const degistir = islem => {
    const veri = oku();
    const sonuc = islem(veri);
    localStorage.setItem(ANAHTAR, JSON.stringify(veri));
    haberVer();
    return sonuc;
  };
  const izle = (sec, cb) => {
    const calistir = () => cb(sec(oku()));
    dinleyenler.add(calistir);
    calistir();
    return () => dinleyenler.delete(calistir);
  };
  // Başka sekmede yapılan değişiklik
  window.addEventListener("storage", e => { if (e.key === ANAHTAR) haberVer(); });

  const kisiYap = p => ({ uid: p.uid, ad: p.ad, rol: p.uid === "p0" ? "yonetici" : "garson" });

  return {
    async giris(ad, sifre) {
      const kisi = oku().personel.find(p => slugify(p.ad) === slugify(ad) && p.sifre === sifre);
      if (!kisi) throw { code: "auth/invalid-credential" };
      if (!kisi.aktif) throw { mesaj: "Bu hesap aktif değil. Yöneticiye danış." };
      sessionStorage.setItem(ANAHTAR, kisi.uid);
      return kisiYap(kisi);
    },
    async cikis() { sessionStorage.removeItem(ANAHTAR); },
    async oturum() {
      const kisi = oku().personel.find(p => p.uid === sessionStorage.getItem(ANAHTAR) && p.aktif);
      return kisi ? kisiYap(kisi) : null;
    },

    async siparisEkle(siparis) {
      const id = crypto.randomUUID();
      degistir(v => v.siparisler.push({ ...siparis, id, olusturma: Date.now() }));
      return id;
    },
    siparisIzle: (id, cb) => izle(v => v.siparisler.find(s => s.id === id) || null, cb),
    acikSiparisler: cb => izle(v => v.siparisler.filter(s => !s.kapali), cb),
    kapananlar: (bas, son, cb) =>
      izle(v => v.siparisler.filter(s => s.kapali && s.kapanis >= bas && s.kapanis < son), cb),
    async guncelle(id, alanlar) {
      degistir(v => Object.assign(v.siparisler.find(s => s.id === id), alanlar));
    },
    async kapat(degisiklikler) {
      degistir(v => degisiklikler.forEach(({ id, alanlar }) =>
        Object.assign(v.siparisler.find(s => s.id === id), alanlar, { kapali: true, kapanis: Date.now() })));
    },

    personelIzle: cb => izle(v => v.personel.filter(p => p.uid !== "p0"), cb),
    async personelEkle(ad, sifre) {
      degistir(v => {
        if (v.personel.some(p => slugify(p.ad) === slugify(ad))) throw { code: "auth/email-already-in-use" };
        v.personel.push({ uid: crypto.randomUUID(), ad, sifre, aktif: true });
      });
    },
    async personelDurum(uid, aktif) {
      degistir(v => { v.personel.find(p => p.uid === uid).aktif = aktif; });
    },

    // Raporları boş görmemek için son 7 güne rastgele satış ekler
    async ornekSatisEkle() {
      const rastgele = n => Math.floor(Math.random() * n);
      const bugun = new Date();
      degistir(v => {
        for (let gun = 6; gun >= 0; gun--) {
          for (let i = 0; i < 18 + rastgele(12); i++) {
            const t = new Date(bugun);
            t.setDate(t.getDate() - gun);
            t.setHours(7 + rastgele(15), rastgele(60), 0, 0);
            if (t > bugun) continue;
            const urunler = Array.from({ length: 1 + rastgele(4) }, () => TUM_URUNLER[rastgele(TUM_URUNLER.length)])
              .filter((u, n, hepsi) => hepsi.indexOf(u) === n)
              .map(u => ({ id: u.id, ad: u.ad, kategori: u.kategori, fiyat: u.fiyat, adet: 1 + rastgele(3) }));
            v.siparisler.push({
              id: crypto.randomUUID(), adisyon: crypto.randomUUID(), masa: MASALAR[rastgele(MASALAR.length)].no, urunler,
              not: "", durum: "servis", kaynak: rastgele(3) ? "musteri" : "garson", garson: "Garson", kapali: true,
              sonuc: rastgele(20) ? "odendi" : "iptal", odeme: rastgele(3) ? "kart" : "nakit",
              olusturma: t - 40 * 60000, kapanis: t.getTime()
            });
          }
        }
      });
    }
  };
}
