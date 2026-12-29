# Firebase kurulumu

Bu adımlar yapılana kadar site deneme modunda çalışır. Menü adları zamanla küçük değişiklik gösterebilir.
Sırayı bozma: yönetici hesabı, veritabanı kurallarından önce açılmalı.

1. **Proje:** https://console.firebase.google.com adresinde Google hesabınla yeni proje oluştur. Ücretsiz Spark planında kal.
2. **Giriş sistemi:** Authentication > Get started > Sign-in method bölümünden **Email/Password** seçeneğini aç.
3. **Yönetici hesabı:** Authentication > Users > Add user.
   - E-posta: `yonetici@simitcifirin.com.tr` (aynen böyle, gerçek bir posta kutusu olması gerekmez)
   - Şifre: kendi belirlediğin güçlü bir şifre
4. **Veritabanı:** Firestore Database > Create database. Konum olarak Avrupa'da bir yer, mod olarak **production mode** seç.
5. **Kurallar:** Firestore Database > Rules sekmesindeki her şeyi sil, `firestore.rules` dosyasının içeriğini yapıştır ve **Publish**'e bas.
6. **Bağlantı bilgileri:** Project settings > General > Your apps bölümünde web simgesine (`</>`) bas, bir isim ver. Çıkan `firebaseConfig` içindeki `apiKey`, `authDomain`, `projectId` ve `appId` değerlerini `ayarlar.js` dosyasına yapıştır.
7. `ayarlar.js` dosyasını GitHub'a yükle. Birkaç dakika sonra giriş sayfasındaki "Deneme modu" kutusu kaybolur.

## İlk kullanım
- Giriş sayfasında **Yönetici** seç, isim olarak `yonetici` yaz, 3. adımdaki şifreyle gir.
- Sayfanın altındaki **Garson hesapları** bölümünden garsonları ekle.

## Kontrol listesi
1. Telefondan masa seçip sipariş ver, bilgisayardaki garson panelinde görünsün.
2. Garson onaylasın, telefonda "Hazırlanıyor" yazsın.
3. Garson hesabı kapatsın, yönetici raporunda ciro artsın.
4. Çıkış yaptıktan sonra `garson.html` ve `yonetici.html` giriş sayfasına yönlendirsin.

## Bilmen gerekenler
- Garson şifresini unutursa Authentication > Users bölümünden eski hesabı sil, panelden yeniden ekle.
- Masalara karekod koymak istersen her masa için `.../simitcifirin/#/masa/5` gibi bir adres kullan, masa seçili gelir.
