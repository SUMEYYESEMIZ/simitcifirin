/* =========================================================
   AYARLAR (kurulumda sadece bu dosyayı değiştir)
========================================================= */

// Masalar. no: değişmeyen numara, ad: ekranda görünen isim, kisi: sandalye sayısı (2 veya 4)
// gizli: true olan masayı sadece personel görür, müşteri listesinde çıkmaz
const MASALAR = [
  { no: 15, ad: "Joker",            kisi: 2, gizli: true },
  { no: 1,  ad: "Salon 1",          kisi: 2 },
  { no: 2,  ad: "Salon 2",          kisi: 2 },
  { no: 3,  ad: "Salon 3",          kisi: 2 },
  { no: 4,  ad: "Salon 4 (Cam)",    kisi: 2 },
  { no: 5,  ad: "Salon 5 (Cam)",    kisi: 4 },
  { no: 6,  ad: "Salon 6 (Cam)",    kisi: 4 },
  { no: 7,  ad: "Salon 7 (Niş)",    kisi: 4 },
  { no: 8,  ad: "Salon 8 (Niş)",    kisi: 4 },
  { no: 9,  ad: "Salon 9 (Niş)",    kisi: 4 },
  { no: 10, ad: "Salon 10 (Orta)",  kisi: 2 },
  { no: 11, ad: "Salon 11 (Direk)", kisi: 4 },
  { no: 12, ad: "Salon 12 (Direk)", kisi: 4 },
  { no: 13, ad: "Salon 13 (Kemer)", kisi: 2 },
  { no: 14, ad: "Salon 14 (Kemer)", kisi: 2 }
];

const WHATSAPP_NO = "905438919499"; // özel gün pastası siparişleri için

// Firebase konsolundan kopyaladığın bilgileri tırnakların içine yapıştır.
// Boş kaldığı sürece site "deneme modu"nda çalışır.
// Not: Buradaki apiKey şifre değildir; veriyi firestore.rules korur.
const FIREBASE_AYARI = {
  apiKey: "AIzaSyBQhHunffebAAd1ufULuSZCABJs0KC8E_0",
  authDomain: "simitcifirin.firebaseapp.com",
  projectId: "simitcifirin",
  appId: "1:32479951532:web:3488804498c3b85e893d09"
};

// "Ayşe" adıyla giriş yapan kişi Firebase'de ayse@simitcifirin.com.tr olarak tutulur
const EPOSTA_ALANI = "simitcifirin.com.tr";
