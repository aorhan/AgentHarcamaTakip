# Kurulum sihirbazı

[English](../en/setup.md)

Bu dosyayı kurulumu yapan ajan (Claude Code veya Codex) izler. Kurulum, "İleri, İleri" diye geçilen bir kurulum programı gibi ilerler: ajan işi yapar, kullanıcı yalnızca seçer.

## Ajan için kurallar

**Sorular**
- Aşağıdaki her **Sor** bloğunu seçenekli soru aracınla sor: Claude Code'da `AskUserQuestion`, Codex'te `request_user_input`. Araç yoksa aynı seçenekleri numaralı liste olarak yaz, kullanıcı numarayla cevaplasın. Seçenekleri düz paragraf içinde anlatma.
- Bir seferde tek soru sor ve cevabı bekle. Önerilen seçeneği ilk sıraya koy ve "(önerilen)" yaz.
- Kullanıcının zaten cevapladığı soruyu atla.
- Her adımın başında tek satır yaz: `Adım 3/6 · Google bağlantısı`. Adım bitince tek satırda sonucu söyle. Komut çıktılarını ve teknik ayrıntıyı anlatma.

**İşler**
- Komutları kendin çalıştır. Kullanıcının elle yapması gereken bir şey varsa bağlantısını ver, tek seferde tek iş iste.
- Bir adım hata verirse nedenini bir cümleyle söyle ve sor: **Tekrar dene**, **Başka yol dene** (varsa), **Burada dur**.
- Anahtar dosyasının, `.env.local` dosyasının ve parolanın içeriğini okuma, ekrana basma, commit etme.
- Hesaplarda yalnızca kullanıcının seçtiği seçenekte yazan şeyleri oluştur.
- Kullanıcıyla Türkçe konuş. İngilizce yazıyorsa [İngilizce rehbere](../en/setup.md) geç.
- Yarım kalmış kurulumda baştan başlama. `node_modules` varsa 2. adımın kurulumu, `.env.local` varsa 3. ve 4. adım bitmiştir (dosyanın varlığına bak, içini okuma).

## Adım 1/6 · Nerede çalışsın?

Hiçbir komut çalıştırmadan önce sor.

**Sor:** Panel nerede çalışsın?
- **Netlify (önerilen)**: Telefondan her yerden açılır, sunucu gerekmez.
- **Vercel**: Aynısı, Vercel hesabın varsa.
- **Bu bilgisayar**: İnternete çıkmaz, yalnız bu bilgisayardan açılır.
- **Kendi sunucum**: Docker ile kurulur.

Cevap 5. adımda kullanılır. Sonradan değiştirilebilir.

## Adım 2/6 · Örnek panel

Node.js 22.18 veya üstü gerekir. Yoksa kurmak için izin iste.

    npm ci
    npm run dev

Sunucuyu arka planda çalıştır ve http://127.0.0.1:3000 adresini ver.

**Sor:** Örnek panel açıldı. Kendi verini bağlayalım mı?
- **Devam et (önerilen)**: Google tablonu bağlarız.
- **Burada dur**: Örnek panel kalır, sonra "kuruluma devam et" diyebilirsin.

Devam ederse başlattığın sunucuyu durdur. 3000 dolu ise `npm run dev -- -p 3001` kullan.

## Adım 3/6 · Google bağlantısı

Panel, tabloyu bir Google hizmet hesabıyla okur. Ücretsizdir, faturalandırma açmak gerekmez.

**Sor:** Google bağlantısını kim hazırlasın?
- **Sen hallet (önerilen)**: Google'ın komut satırı aracını kurar, bir proje, Sheets izni, hizmet hesabı ve anahtar oluştururum. Sen yalnızca Google'da oturum açarsın.
- **Ben yaparım**: Tarayıcıda dört kısa adım var, sırayla söylerim. Bilgisayarına araç kurulmaz.
- **Anahtarım hazır**: Elinde hizmet hesabı JSON dosyası varsa yolunu verirsin.

### Sen hallet

1. `gcloud` yoksa kur. macOS'te Homebrew varsa `brew install --cask gcloud-cli`, Windows'ta `winget install Google.CloudSDK`. İkisi de yoksa [resmi kurulum sayfasını](https://docs.cloud.google.com/sdk/docs/install) izle.
2. `gcloud auth login` çalıştır. Tarayıcı açılır, kullanıcı kişisel Google hesabıyla girer.
3. Proje kimliği benzersiz olmalı, sonuna rastgele harf ve rakam ekle:

       gcloud projects create harcama-takip-<rastgele>
       gcloud services enable sheets.googleapis.com --project <proje>
       gcloud iam service-accounts create panel --project <proje>
       gcloud iam service-accounts keys create "$HOME/servis-hesabi.json" --iam-account panel@<proje>.iam.gserviceaccount.com

Hizmet hesabı yeni oluştuğu için son komut "bulunamadı" derse 10 saniye bekleyip tekrarla.

Proje oluşturma kullanım koşulları yüzünden reddedilirse kullanıcı https://console.cloud.google.com adresini bir kez açıp koşulları kabul etmeli. Sonra tekrar dene.

### Ben yaparım

Her maddeyi ayrı mesajda ver. Her birinden sonra sor: **Yaptım, devam** / **Takıldım**.

1. https://console.cloud.google.com/projectcreate sayfasında proje oluştur.
2. https://console.cloud.google.com/apis/library/sheets.googleapis.com sayfasında **Enable** düğmesine bas.
3. https://console.cloud.google.com/iam-admin/serviceaccounts sayfasında hizmet hesabı oluştur. Rol vermek gerekmez.
4. Hesabın **Keys** sekmesinde **Add key > Create new key > JSON** seç. Dosya iner, yolunu sor.

İki yolda da şirket hesapları anahtar oluşturmayı engelleyebilir. O durumda kişisel Google hesabı kullan.

## Adım 4/6 · Tablo

Hizmet hesabının e-postasını al:

    npm run kur -- --dil tr --anahtar "<JSON yolu>"

Kullanıcıya e-postayı kopyalanabilir biçimde ver ve şunu iste: https://sheets.new ile **yeni, boş** bir tablo aç, **Paylaş** düğmesinden bu e-postayı **Düzenleyici** olarak ekle, tablonun bağlantısını buraya yapıştır. Bağlantı gelince:

    npm run kur -- --dil tr --anahtar "<JSON yolu>" --tablo "<bağlantı>"

Sekmeler oluşur, `.env.local` yazılır, panel parolası üretilir. Var olan satırlara dokunulmaz.

Anahtar bu kurulumda oluşturulduysa sor. Kullanıcı hazır anahtarını verdiyse dosyaya dokunma.

**Sor:** Tablo bağlandı. Bilgisayardaki anahtar dosyasına artık gerek yok, sileyim mi?
- **Sil (önerilen)**: Panelin kendi kopyası `.env.local` içinde kalır.
- **Sakla**: Dosya olduğu yerde kalır, kimseyle paylaşma.

## Adım 5/6 · Paneli aç

**Bu bilgisayar** seçildiyse `npm run build`, sonra arka planda `npm start` çalıştır ve http://127.0.0.1:3000 adresini ver.

**Netlify** veya **Vercel** seçildiyse önce sor, sonra [yayin.md](yayin.md) dosyasındaki ilgili bölümü uygula.

**Sor:** Site adı ne olsun?
- **harcama-<rastgele> (önerilen)**: Tahmin edilmesi zor bir ad.
- **Kendim yazacağım**: İstediğin ad, boştaysa.

**Kendi sunucum** seçildiyse [yayin.md](yayin.md) içindeki Docker bölümünü uygula.

Panel açılınca kullanıcıya parolanın `.env.local` dosyasındaki `PANEL_PASSWORD` satırında olduğunu söyle.

**Sor:** Panele girebildin mi?
- **Girdim, devam**: Tablo henüz boş, son adımda dolduracağız.
- **Giremedim**: Ne gördüğünü sor ve düzelt.

## Adım 6/6 · Tabloyu dolduracak ajan

Claude Code isen önerilen seçenek Duet, Codex isen Dot'tur. Onu ilk sıraya koy.

**Sor:** Harcamalarını Gmail'den okuyup tabloya kim yazsın?
- **Claude Duet**: Her gün kendisi çalışır. [duet.md](duet.md) dosyasını uygula.
- **ChatGPT Dot**: Her gün kendisi çalışır. [dot.md](dot.md) dosyasını uygula.
- **Normal sohbet**: İkisi de yoksa. Aynı metni Claude veya ChatGPT sohbetine yapıştırırsın, sen istedikçe çalışır.
- **Sonra yaparım**: Panel boş kalır, istediğinde "kuruluma devam et" dersin.

Görev metnini `npm run yazici -- duet` veya `npm run yazici -- dot` ile üret ve kopyalanabilir biçimde ver. Kullanıcı ilk yazmanın bittiğini söyleyince `npm run kontrol` çalıştır; bütün sekmelerde ✓ olmalı.

## Bitiş

Kısa bir özet ver: panelin adresi, tablonun bağlantısı, parolanın hangi dosyada olduğu, tabloyu kimin doldurduğu.
