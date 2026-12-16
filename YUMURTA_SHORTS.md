# Yumurta Shorts — Mobil üretim rehberi

Bu sürüm orijinal yumurta-stili motorunu korur; ChatGPT/Codex ile hikâye ve sahne hazırlama, GitHub Actions ile MP4 render hedeflenir. Claude gerekmez.

## iPhone ile örnek video üretimi

1. [Actions sayfasını aç](https://github.com/z5c5hjf9bv-spec/yumurta-stili/actions).
2. Fork üzerinde Actions kapalıysa GitHub'ın etkinleştirme düğmesine bas.
3. **Yumurta Shorts - Parçalı video üret** iş akışını seç.
4. **Run workflow** → branch: main, story: saskin-soyguncu, quality: draft → **Run workflow**.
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


## Canlı stüdyo (v0.3)

Telefon veya bilgisayarda gerçek zamanlı WebGL oynatma ve tarayıcı destekliyorsa sesli video kaydı. 360×640, 540×960 ve 720×1280 seçenekleri. Kaydırma çubuğu, duraklatma, FPS göstergesi ve yerel video indirme. MP4 desteklenmezse WebM kullanılır. Mevcut canlı mod anlatıcı sesini kullanır; müzik ve efekt miksi kesin kareli bulut renderında korunur.

İlk yayın: GitHub Settings → Pages → Build and deployment → Source: GitHub Actions. Sonra Actions → Yumurta Shorts - Web yayını → Run workflow. Başarıdan sonra Pages adresinden stüdyo açılır. Yerelde npm install sonrasında node engine/serve.mjs ve /engine/studio.html yolunu kullan.

Canlı modda 512 piksel gölge haritası sınırı ve tek hareket alt karesi kullanılır. Cihaz yavaşsa kareler atlanabilir; final için orijinal kare hassasiyetli motoru kullan. Safari dahil cihazlarda kayıt desteği ve performans henüz test edilmemiştir.

## Parçalı bulut render (v0.4)

- Yeni iş akışı: `.github/workflows/yumurta-segmented.yml`. Eski tek parça iş akışı manuel yedek olarak kalır.
- 30 saniyelik bir video 30 FPS'te altı adet 150 karelik parçaya bölünür. Aynı anda en fazla üç GitHub sunucusu çalışır. Çok uzun videolarda 256 matris işi sınırına göre parça boyutu büyür.
- Her parça ayrı H.264 MP4 olarak üretilir, ffprobe ile kare sayısı, çözünürlük ve FPS doğrulanır. Parçalar ayrı artifact olarak 7 gün saklanır ve mümkünse Actions cache'e kaydedilir.
- Hata durumunda aynı çalıştırmada **Re-run failed jobs** kullanın. Başarılı parçaların tekrar hesaplanması gerekmez; başarısız parçanın önbelleği mevcutsa o da tekrar kullanılabilir. Cache süresiz depolama değildir; farklı kod revizyonları için yanlış parça kullanmamak amacıyla anahtar kod SHA'sını, hikâyeyi, kaliteyi ve kare aralığını içerir.
- Son işlem parçaları sıralı olarak birleştirir, video akışını yeniden kodlamaz, orijinal ses miksini yalnızca bir kez ekler. Son dosyanın tam kare sayısı kontrol edilir.
- Telefon sadece kontrol ve izleme için kullanılır; render işlemleri GitHub sunucularında gerçekleşir. Bu sürümün uçtan uca paralel renderı henüz doğrulanmamıştır.


## Güncel geliştirme listesi — 2.5.2 sonrası (15 Aralık 2026)

Öncelik: görsel kalite ve hareket devamlılığı. Seslendirmeye yalnızca görsel kalite kullanıcı tarafından onaylandıktan sonra geçilir. Kontur sistemi kamera/animasyon aşamasından sonraya ertelenmiştir.

- [ ] 2.5.2 test videosunu incele: ileri-geri kol salınımı, ön/arka karakter görünümü, kapı eşiği ve kamera takibi.
- [ ] Bulut render güvenilirliği: kilitli npm bağımlılıklarını ve uygun kurulum önbelleğini kullan; kurulum denemelerine 2 dakikalık süre sınırı ve sınırlı otomatik tekrar deneme ekle. Soğuk önbellekte bu sınırın uygunluğunu test et.
- [ ] Başarılı render parçalarını koru; yalnızca eksik/başarısız parçaların yeniden çalıştırılması ve yeniden birleştirilmesi mümkün olsun. Mevcut parçalı iş akışındaki checkpoint/cache yaklaşımını Turbo testlerine taşı; kod SHA, hikâye, kalite ve kare aralığı eşleşmesini doğrula.
- [ ] Kurulum, render ve birleştirme sürelerini ayrı ölç; önbellek isabetini ve yeniden deneme sayısını raporla. Bir yavaş sunucunun beklemeye neden olduğu durumları test et.
- [ ] Kamera ve animasyonları geliştirmeye devam et: doğal yürüme, yön bağımsız bakış, fiziksel mekân geçişleri ve dinamik kamera.
- [ ] Kamera/animasyon onayından sonra 3B çevre nesneleri için siyah kontur sistemi.
- [ ] Görüntü netliği, kumlanma, çevre ayrıntıları ve Full HD performansı.
- [ ] Görsel onaydan sonra ElevenLabs Sarah ile seslendirme ve nihai hikâye üretimi.

Not: 2.5.2 testinde beş iş tamamlanmışken bir iş Dependencies aşamasında gecikmiştir. Canlı log erişimi olmadığından npm/bağlantı gecikmesi yalnızca olası nedendir. Yukarıdaki altyapı değişiklikleri henüz uygulanmış değildir; çalışan rendera müdahale edilmemiştir. Bulut CI yalnızca uygun, sınırlı yazılım testleri için kullanılmalıdır.


### 2.6 render hızı ve güvenilirliği — ilk test

2.5.2 referans koşusu 49625120180: 300 kare, 6×50, 720×1280, final/fast/CRF16, sessiz. Uçtan uca 20 dk 4 sn. Beş iş 16–38 sn hazırlık, bir iş 17 dk 10 sn hazırlık (Ubuntu Azure apt arşivinden FFmpeg indirmesi; npm 2 sn). Gerçek parça render+kontrol süreleri 94–145 sn; birleştirme işi 40 sn.

Yeni izole hız testi: aynı story.js ve aynı görüntü/FFmpeg kalite ayarları, 10×30 kare, Ubuntu 24.04 LTS, npm ci + lockfile önbelleği, hazır FFmpeg varsa kurulum yok, yoksa resmi Ubuntu arşivi ve 120 sn/deneme, en çok iki deneme. Başarılı parçaları aynı koşuda artifact olarak koru; başarısız işler için Re-run failed jobs. İş süresi sınırı 12 dk. Ayrı hazırlık/render/birleştirme zamanları raporlanır. Önceki 6 parçalı akış yedek olarak korunmuştur. Bu çoklu değişkenli sistem karşılaştırmasıdır; tek bir optimizasyonun hız katkısı ayrıca ölçülmemiştir. Hız artışı ve görüntü devamlılığı yeni koşu bitmeden doğrulanmış sayılmaz.


### 2.7 olay tabanlı kamera efektleri

Turbo 2.6 ölçülen sonuç: 3 dk 14 sn (önceki 20 dk 5 sn; tek koşu karşılaştırması, eski koşuda istisnai FFmpeg gecikmesi). Yeni `engine/src/cameraFx27.js` mutlak zamanda kamera sarsıntısı, optik yakınlaşma, roll, odak ve hafif handheld hareketi üretir. `stories/graphics-lab-v27` 10 saniyelik sessiz regresyon sahnesinde şaşırma 9.10 sn, sarsıntı .36 sn, yakınlaşma .20 sn; kapı geçişinde efekt yok. Kamera/animasyon için 1200 zaman örneği kontrolü, 10×30 kare Turbo testi. Kontur ve ses değişmedi. Görsel inceleme bekleniyor.


### 2.8 gölge kalitesi (öncelik değişikliği)

Kullanıcı isteğiyle kontur sistemi ertelendi. `engine/src/shadows28.js`: sabit yönlü 3072×3072 güneş gölge haritası (önceki 2048×2048), daha sık gölge örneklemesi, ayarlanmış PCF kenar yumuşatma ve bias, 1024×1024 gölgeli atölye spot ışığı, ayak konumuna ve yerden yüksekliğine bağlı temas gölgeleri. AO .48 → .60, yarıçap .38 → .33. Aynı 2.7 kamera rotası, efektleri, animasyonu ve 720×1280 final kalite ayarları korunuyor. Yeni 300 karelik sınırlı regresyon testiyle görsel kalite ve render süresi karşılaştırılacak; iyileşme henüz görsel olarak doğrulanmadı.


### 2.9 doğal iç mekân ışığı

2.8 gölge regresyonu başarılı: 3 dk 35 sn, 300 kare. Kullanıcı önceliğiyle kontur ve kaplama işleri ertelendi. `engine/src/lighting29.js`, `house29.js`, `workshop29.js`: gerçek ön, arka ve batı pencere açıklıkları (cam yüzeyi yerine açık pencere), gölge üreten çerçeveler, yönlü güneş, fiziksel sıcak masa lambası ve yumuşak pozlama uyumu. 2B karakter için ışık tonu konuma göre yaklaşık hesaplanıyor; tam 3B ışık tepkisi değil. Önceki 2.8 gölge haritası, animasyon ve 2.7 kamera efektleri korunuyor. Mum sonraki isteğe bağlı varyasyon. 300 kare, 10×30 Turbo regresyon testi; görsel onay bekleniyor.


### 3.0 derin gölgeler ve low-key aydınlatma

2.9 regresyonu başarılı: 3 dk 25 sn, 300 kare. Kullanıcının daha karanlık ışıksız bölgeler isteğiyle ortam ışığı .48 → .12, çevre .27 → .075, gölgesiz dolgu .16 → .025; doğrudan güneş 2.3 ve masa lambası korunuyor. `lighting30.js` dokuz vücut noktasıyla ev geometrisi/kapı üzerinden güneş ve spot görünürlüğü örnekler, 2B karakter tonunu yaklaşık hesaplar (tam piksel bazlı 3B ışık tepkisi değil, ağaç gölgeleri örneklenmez). `post.js` opt-in shadowDepth eğrisi parlak tonları korur; varsayılan 0 önceki sahneleri korur. Lift ve bloom düşürüldü, iç pozlama telafisi .16 yerine .045. 300 kareli Turbo regresyon testi; görsel onay bekleniyor. Kaplama, kontur ve ses değişmedi.


### 3.1 PBR kaplama ve yüzey kalitesi

3.0 derin gölge testi başarılı (3 dk 50 sn) ve kullanıcı ışığı daha iyi buldu. Işık ve kamera değerleri korunuyor. `surface31.js`: dokuz deterministik periyodik yüzey ailesi (wood, boards, stone, plaster, interior, roof, soil, grass, metal), 512/1024 çözünürlükte ayrı sRGB renk, lineer normal ve roughness haritaları; fiziksel ölçekli box UV, mipmap ve anisotropic filtreleme. `house29.js` ve `workshop29.js` isteğe bağlı finishes, varsayılan eski malzemeler. Dokular prosedürel; fiziksel geometri kabartması yok, normal haritası ile yaklaşım. Ek render pass yok. 300 kareli Turbo regresyon testi; görsel onay ve süre ölçümü bekleniyor. Kontur ve ses değişmedi.


### 3.2 detaylı 3B model kütüphanesi

3.1 PBR testi başarıyla tamamlandı: 3 dk, 300 kare. Kullanıcının onayıyla model kalitesi önceliklendirildi. `models32.js`: gerçek yuvarlatılmış kutu kenarları, 672 instanced çatı kiremidi, çatı mahyası, pencere pervazları, kapıya bağlı menteşe ve metal aksam, tezgâh mengenesi, alet kutusu, duvar aletleri, tabure ve seramik kaplar. 3.1 fiziksel UV ölçeği bevel yüzlerine de uygulanıyor. Mevcut ışık, kamera, yürüyüş, ses ve kontur ayarları korunuyor. Dış cephe ilaveleri gerçek GPU gölgelerine katılır; 2B karakterin CPU ışık örneklemesinde alttaki ev geometrisi kullanılır. Ağaç geometrisi değiştirilmedi. 300 kareli Turbo regresyonu, 301 kamera/aktör açıklık örneği ve görsel değerlendirme planlandı.


### 3.3 görüntü netliği ve kumlanma azaltma

3.2 model testi başarıyla tamamlandı: 3 dk 51 sn, 300 kare; kullanıcı olumlu değerlendirdi. Aynı 3.2 sahnesi ve ışık, kamera rotası, gölge, model ve kaplamalar korunuyor. `quality33.js` ve opt-in `--ssaa=1.25`: 900×1600 iç raster, kaliteli uzamsal küçültme, 720×1280 çıktı. Önceki profiller varsayılan 1x. Temel DOF coc 2.8 → 2.1, odak tepkisi aynı; FFmpeg CRF16 →14, preset fast. Kare başına %56.25 daha çok iç piksel; görsel iyileşme ve süre henüz ölçülmedi. Bu uzamsal supersampling yaklaşımıdır, tam temporal anti-aliasing veya gerçek zamansal gürültü giderme değildir. Turbo 10×30 kare, test ve görsel karşılaştırma bekleniyor. Kontur ve ses değişmedi.


### 3.4 fizik ve nesne etkileşimi

3.3 netlik testi başarılı: 4 dk 56 sn, kullanıcı olumlu değerlendirdi. `physics34.js` sabit 240 Hz ön hesaplanan deterministik küre dinamiği (9.81 m/s², kütle, sekme, küre-küre, küre-AABB, yer ve yuvarlanma/sürtünme), mutlak zaman örnekleme; bağımsız render parçalarında aynı sonuç. `SwingArms.update` isteğe bağlı IK override, önceki davranış varsayılan. 12 saniyelik atölye testi: topa uzanma, tutma, kaldırma, bırakma, sekme ve ikinci topa çarpma. Kamera son bölümde zemini takip eder, ışıklar/modeller/kaplamalar/SSAA1.25/CRF14 korunur. 12×30 kare, en fazla 10 paralel işçi. İlk fizik kapsamı küre ve sabit kutu temasları ile sınırlı; tam genel rigid body, karakter gövdesi çarpışmaları ve fiziksel menteşe henüz yok. Kapı önceki animasyonla açılır, ses eklenmedi. Otomatik ve görsel test sonucu bekleniyor.


### 3.4.1 saç stabilitesi düzeltmesi

3.4 fizik testi ikinci denemede başarılı (4 dk 14 sn, 360 kare). Kullanıcı kamera dönerken saçın mantıksız davrandığını fark etti. Eski `toon.js` oriented hair elipsinin merkez/radyusları viewYaw ile değişiyordu. `hair341.js` başa bağlı sabit analitik saç çizgisini görünür yüzeye projekte eder; kafa konturu, saç rengi, bob/tilt ve karakter tasarımı korunur. Saç çizgisinin formu güncellendi; gerçek 3B saç mesh'i veya saç fiziği değil. `hair341:true` pose ile opt-in; eski sürümler karşılaştırmaya açık. 720 açı örneği, periyodiklik, simetri ve 1201 kamera rotası örneği kontrolü. 3.4 fizik sahnesi, kamera ve SSAA1.25/CRF14 aynen korunur. 12×30 kare, en fazla 10 paralel işçi; görsel onay bekleniyor. Önceki FFmpeg 403 sorunu için Ubuntu kaynaklarıyla sınırlı kurulum değişikliği main dalında mevcut; bu yeni run ile test edilecek.


### 3.5 Emu Savaşı açılış testi

3.4.1 saç testi 5 dk 49 sn başarılı, kullanıcı onayladı. Kullanıcı önceki 1932 Emu Savaşı hikâyesinin ilk 10 saniyesini 3.5 animasyon testi olarak istedi. Yeni `acting35.js`: sabit boylu kollar/bacaklar, dünya koordinatlarında ayak basışı, ağırlık kayması, gövde bob ve baş eğimi, hazırlık/şaşkınlık hareketi; `emu35.js`: özgün prosedürel 3B emu, eklemli ayak basışı, boyun salınımı. 9 emu, buğday tarlası, çiftlik, 4 kamera planı; 3.4.1 saç, 3.3 SSAA1.25, 720x1280, CRF14, 30 fps. 1201 örnek animasyon testi. Stilize tarihî canlandırma, gerçekçi hayvan anatomisi henüz görsel olarak doğrulanmadı; parmak eklemleri ve çevre animasyonları henüz yok. 4.0 aşamasında Sarah anlatıcı, konumsal ortam sesleri, fizik olaylarına bağlı efektler, özgün sahne ritmine uyumlu arka plan müziği ve otomatik miksaj planlandı. Şimdiki test sessiz.


### 3.5.1 Emu Savaşı kamera geçişi

3.5 üçüncü denemede 3 dk 42 sn / 300 kare başarılı. Kullanıcı videoyu beğendi ancak kuşlardan çiftçiye ani kesmeyi düzeltmek istedi. `emuCamera351.js`: 1.5–4.3 sn boyunca quintic easing ile iki mevcut takip rotası arasında kesintisiz geçiş, orta noktada kamera yükselip geri açılır ve FOV 64°'ye yaklaşır, kuş ve çiftçi birlikte kadrajda; ardından mevcut çiftçi planına bağlanır. 2.8 sn köprü dışında eski planlar, animasyon, modeller ve ışık aynı. Matematiksel örnekleme yaklaşık 5.67 m/s ve 20°/s maksimum; testte hız, yön, uç nokta sürekliliği, kadraj ve diğer planların eşitliği kontrol edilir. 10 sn / 300 kare, SSAA1.25, CRF14, sessiz. Görsel onay bekleniyor. İlk geçiş dışındaki kesmeler değiştirilmedi.


### 3.5.2 Ortak akıllı kamera motoru

3.5.1 kamera geçişi 3 dk 32 sn, 300 kare başarılı ve kullanıcı onayladı. Kullanıcı yeni hikâyelerde de ani kesme oluşmamasını istedi. `cameraDirector352.js` ortak shot planlayıcısı: aynı fiziksel set için varsayılan köprü, süre/geri açılma/yükselme/yatay yön adayları; 120 Hz hız/dönüş/FOV/işaretlenmemiş sıçrama, belirtilen statik AABB ve swept segment çarpışma kontrolleri; hedef noktası kadraj denetimi; gerekçeli kesmeler. Rota bulunamazsa hata verir. Farklı setler için işaretli kesme; dissolve yok. `CAMERA_POLICY='director352'` kullanan yeni hikâyelerde main.js preflight zorunlu; legacy hikâyeler korunur, SKILL.md ve engine/CAMERA_DIRECTOR.md yeni üretim kuralını tanımlar. Kamera efektleri sonrası tam dinamik mesh çarpışması henüz yok. İzole matematik testi: 841 örnekli iki hedef/engel ve farklı set; Emu 1201 örnek, 1 otomatik köprü ve 2 bilinçli kesme, ~6.16 m/s, ~10.66°/s. Emu aynı 10 saniye sahne ve görüntü profiliyle CI karşılaştırması; görsel onay bekleniyor. Ses değişmedi.


### 3.5.3 Kesintisiz kamera

3.5.2 CI 3 dk 21 sn başarılı, ancak kullanıcı kesmelerin devam ettiğini belirtti. Sebep: 6.35 ve 8.05'te önceki sürümden korunan iki açık kurgu kesmesi. Yeni `director353` politikası aynı set içinde cut yasaklar; singleTake tüm kesmeleri yasaklar. `cameraTrack353.js` C2 takip rotası blend, tam zamanlı kadraj hedefleri. Emu 10 sn tek plan: önceki otomatik köprü korunur, 4.9–6.7 sn yaklaşma, 6.45–9.75 sn sürekli geri açılma, 7.6–10 sn kuşa pan; sarsıntı kapalı. Aynı modeller/ışık/animasyon/SSAA1.25/CRF14, sessiz. İzole matematiksel ön kontrolde 1201 örnek, sıfır kesme, maksimum 6.16 m/s, 26.06°/s, 22.60°/s FOV; son bölümde çiftçi ve öndeki emu kadraj içinde. Tüm sürünün kadrajda olması henüz garanti değil. CI ve görsel test bekleniyor. Yeni hikâyelerde aynı mekân kesmeleri varsayılan yasak, eski onaylı videolar korunur.
