# I'm Wordy — Read. Learn. Remember.

İngilizce içerik okurken metni veya ekranın bir bölümünü seç, Türkçe çeviriyi gör, öğrenmek istediğin kelimeleri kaydet ve aralıklı tekrar ile çalış. Bireysel öğrenci projesi; çalışan prototip v0.10.3.

## Kurulum ve canlı demo

1. ZIP'i çıkar. Chrome'da `chrome://extensions` adresini aç.
2. Geliştirici modunu etkinleştir, **Paketlenmemiş öğe yükle** ile bu deponun `extension/` klasörünü seç.
3. Eklenti ayarlarında Chrome çeviri modelini ve AI kelime modelini ayrı ayrı hazırla. Cihaz içi Translator API için Chrome 138+ masaüstü ve desteklenen cihaz/dil gerekir. Prompt API/Gemini Nano desteği donanıma ve Chrome durumuna bağlıdır. İlk model indirme işlemi zaman alabilir. Manifest'in minimum sürümü 116'dır; bu, cihaz içi AI garantisi değildir.
4. `demo/index.html` dosyasını Chrome'da aç. Dosya URL'lerinde kullanmak için eklentinin Ayrıntılar sayfasından dosya URL'lerine erişime izin ver veya bir normal web sayfasında dene.
5. Bir sözcüğü/cümleyi seçip **Alt + Shift + F** tuşlarına bas. Metin seçili değilse ekran alanını sürükleyerek seç. Kısayol gerektiğinde `chrome://extensions/shortcuts` üzerinden değiştirilebilir.
6. Kelime kasası ve Tekrar yap ekranından kaydedilen kartları çalış. Yeni kurulumda 50 örnek kart hazırdır; eski kurulumda Ayarlar → Kelime kasası → 50 örnek kart ekle.

**Sürüm 0.10.3:** W logolu yeni eklenti simgesi ve tutarlı demo markası. Sunum için 50 yerel örnek kart korunur. Çeviri, OCR ve SM-2 mantığı aynıdır. Yeni kurulumda kartlar hemen tekrar edilmeye hazırdır; mevcut kurulumda Ayarlar → Kelime kasası → 50 örnek kart ekle ile eksik örnekler tamamlanır. Mevcut kelimeler ve tekrar geçmişi değiştirilmez, örnek kartlar etiketlidir. Tekrar/başarı istatistikleri gerçek kullanıcı cevaplarıyla oluşur.

## Özellikler

- Seçili web metni veya ekran alanının cihaz içi OCR ile alınması; sürüklenebilir çeviri penceresi ve okunamayan metni düzeltme.
- İngilizce → Türkçe çeviri; Chrome Translator API öncelikli, 651 maddelik yerel sözlük ve ayar uygun olduğunda çevrimiçi yedek sağlayıcı.
- Cümleyi otomatik kaydetmeden isim/isim öbeği ve fiil önerileri; kullanıcının seçtiği kelime/ifadeyi kaydetme; ayrı fiil çekimleri sekmesi (doğrulanabilen V1/V2/V3).
- Kelime kasası, kart/çoktan seçmeli/yazarak çalışma, SM-2 tabanlı planlama, yanlışlara yeniden dönme ve çalışma istatistikleri.

## Mimari

Seçim → web metni veya ekran görüntüsü → OCR (gerekiyorsa) → çeviri → kullanıcı onayı / kelime önerileri → yerel kasa → çalışma oturumu → SM-2 ile yeni tekrar tarihi.

| Yol | Görev |
|---|---|
| `extension/content.js`, `background.js` | Ekran seçimi, pencere, arka plan mesajları |
| `extension/ocr-service.js`, `ocr-engine.js`, `png.js` | Görsel ön işleme, Tesseract WASM OCR, aday sıralama |
| `extension/native-translator.js`, `translation.js` | Yerel çeviri ve yedek stratejiler |
| `extension/sentence-analysis.js`, `sentence-model.js`, `verb-forms.js` | AI kelime önerisi ve fiil doğrulama |
| `extension/core.js`, `study-session.js`, `activity.js` | SM-2, tekrar oturumu ve ölçümler |
| `extension/demo-cards.js` | 50 çevrimdışı örnek kart ve var olan kelimeleri koruyan ekleme |
| `extension/dashboard.html`, `dashboard.js` | Kasa ve çalışma ekranı |
| `demo/`, `tests/` | Özgün deneme görselleri, otomatik testler |

## Test

Node.js v24.24.0 ile doğrulandı. Harici npm bağımlılığı yüklemeden çalışır.

```sh
npm test
npm run test:ocr
```

16 Aralık 2026: 128 otomatik test başarılı, 0 başarısız; ayrıca 10 temiz görselde 10 doğru OCR. Beş ekran görüntüsü testinden birinde çok küçük yazıda son nokta virgül olarak okundu. Birleşik 15 kontrollü örnekte büyük/küçük harf dışarıda bırakıldığında noktalama dahil 14/15 tam eşleşme. Bu küçük örneklem genel doğruluk veya öğrenme etkisi kanıtı değildir. Gerçek tarayıcı ve donanım koşulları için manuel kontrol listesi ayrıca verilmiştir.

## Dokümantasyon

- [Proje raporu](docs/PROJE_RAPORU.md)
- [Test raporu](docs/TEST_RAPORU.md)
- [Canlı sunum provası](docs/SUNUM_PROVASI.md)
- [Manuel pilot kontrol listesi](docs/PILOT_KONTROL_LISTESI.md)
- [GitHub'a yükleme ve teslim kontrolü](docs/GITHUB_KURULUM.md)
- [Üçüncü taraf lisansları](THIRD_PARTY_NOTICES.md)

Bu paket güncel sürümün kaynaklarını ve doğrulama kanıtlarını içerir.

### Mevcut eklentiyi güncelleme

Önce kelime kasasını JSON olarak dışa aktar. Kaldırıp yeni klasörden yüklemek yerine, daha önce Chrome'a tanıttığın mevcut eklenti klasörünün içindeki dosyaları bu paketteki extension klasörünün içeriğiyle değiştir. Aynı klasörü ve Chrome profilini koru, chrome://extensions sayfasında eklentiyi yeniden yükle, ardından açık web sekmelerini yenile. Böylece aynı eklenti kimliğine bağlı mevcut kartlar korunabilir. Yeni bir klasörden ayrı kurulumda depolama boş başlayabilir; JSON dışa aktarımı yedek amaçlıdır ve bu sürümde otomatik içe aktarma yoktur.

## Veri ve gizlilik

Kartlar yerel Chrome depolamasında tutulur. Görsel OCR yerelde çalışır; görüntü çevrimiçi sağlayıcıya gönderilmez. Çevrimiçi yedek çeviri/örnek arama ayarı etkin olduğunda seçilen veya OCR ile çıkarılan metin MyMemory/Free Dictionary API'ye iletilebilir. Hassas içerik seçmeyin; gerekiyorsa çevrimiçi yedeği kapatın. OCR güven göstergesi çeviri doğruluğu garantisi değildir. Chrome cihaz içi modelleri her cihazda hazır olmayabilir. Geliştirmede ChatGPT desteği kullanılmıştır; özgün bir dil modeli eğitilmemiştir.
