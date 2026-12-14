# Yumurta Shorts — Mobil üretim rehberi

Bu sürüm orijinal yumurta-stili motorunu korur; ChatGPT/Codex ile hikâye ve sahne hazırlama, GitHub Actions ile MP4 render hedeflenir. Claude gerekmez.

## iPhone ile örnek video üretimi

1. [Actions sayfasını aç](https://github.com/z5c5hjf9bv-spec/yumurta-stili/actions).
2. Fork üzerinde Actions kapalıysa GitHub'ın etkinleştirme düğmesine bas.
3. **Yumurta Shorts - Video üret** iş akışını seç.
4. **Run workflow** → branch: main, story: is-odasi, quality: draft → **Run workflow**.
5. İşlem başarıyla bittiğinde ilgili çalıştırmayı aç, Artifacts bölümünden **yumurta-shorts-video** arşivini indir. Arşivde MP4 bulunur.

| Kalite | Çözünürlük |
|---|---|
| preview | 540 × 960 (ilk 5 saniye) |
| draft | 540 × 960 |
| hd | 720 × 1280 |
| full | 1080 × 1920 |

İş akışı mevcut hikâyelerin sesini, müziğini ve efektlerini kullanır. GitHub'ın barındırılan çalıştırıcılarına, kullanım sınırlarına ve yazılım WebGL performansına bağlıdır. İlk olarak preview seç. Taslak ve önizlemede daha az hareket bulanıklığı örneği, 1024 piksel gölge haritası sınırı ve hızlı FFmpeg kodlama kullanılır. Full HD orijinal efektleri korur. Ses ve video adımında ilerleme yüzdesi ve kare/saniye loglanır. Optimize edilmiş sürümün gerçek hız kazancı henüz ölçülmemiştir.

## Yeni hikâyeler

ChatGPT/Codex senaryo, karakterler ve story.js hazırlarken SKILL.md, STIL_KITABI.md ve ilgili analizleri kullanır. Her hikâye stories/<ad>/ içinde kendi ses dosyası, kelime zamanları ve animasyon koduna sahip olmalıdır. Bu sürüm henüz yalnızca hazır hikâyeleri render eder; otomatik metinden hikâye üretimi veya TTS web arayüzü hazır değildir.

## Yol haritası

- [x] Proje kimliği ve orijinal MIT kaynak atfı
- [x] Manuel bulut render iş akışı
- [ ] Örnek render doğrulaması
- [ ] Türkçe mobil stüdyo arayüzü
- [ ] Yeni hikâye oluşturma ve seslendirme
- [ ] Önizleme, kalite kontrolü ve video arşivi

Orijinal LICENSE dosyasını koruyun. Referans karelerini yayımlamayın.
