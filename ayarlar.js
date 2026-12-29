/* =========================================================
   AYARLAR (kurulumda sadece bu dosyayı değiştir)
========================================================= */
const MASA_SAYISI = 20;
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
