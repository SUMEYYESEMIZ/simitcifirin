# Simitçi Fırın | Kafe Sipariş ve Satış Takip Sistemi

HTML, CSS ve JavaScript ile yapılmış, Firebase veritabanı kullanan kafe sitesi.

## Kullanıcılar
| Kullanıcı | Giriş | Yapabildikleri |
|---|---|---|
| Müşteri | Girişsiz | Menüye bakar, masa numarasını seçip sipariş verir, durumunu izler |
| Garson | İsim ve şifre | Siparişleri onaylar, masaya ürün ekler, hesabı kapatır |
| Yönetici | İsim ve şifre | Günlük satış raporunu görür, garson hesabı açar ve kapatır |

## Sipariş akışı
Müşteri gönderir → garson onaylar → hazırlanır → servis edilir → hesap kapanır → rapora girer.

## Dosyalar
| Dosya | Görevi |
|---|---|
| `index.html`, `app.js`, `sepet.js` | Müşteri sayfası, menü, sepet |
| `giris.html`, `giris.js` | Personel girişi |
| `garson.html`, `garson.js` | Garson paneli |
| `yonetici.html`, `yonetici.js` | Satış raporu ve garson hesapları |
| `panel.js` | İki panelin ortak oturum kontrolü |
| `veri.js` | Veritabanı işlemleri |
| `ortak.js` | Ortak yardımcı fonksiyonlar |
| `ayarlar.js` | Masa sayısı ve Firebase bilgileri |
| `urunler.js` | Ürün listesi |
| `firestore.rules` | Kimin hangi veriye erişebileceği |
| `style.css`, `panel.css` | Görünüm |

Kurulum adımları için `KURULUM.md` dosyasına bak.
