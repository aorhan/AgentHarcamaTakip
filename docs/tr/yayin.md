# Paneli yayınlama

[English](../en/publish.md)

`npm run kur` bittikten ve `.env.local` oluştuktan sonra uygulanır. Panel internette olur ama parola olmadan açılmaz.

**Ajan için kurallar**
- Yalnız kullanıcının seçtiği yere yayınla. Hesap ve site adı onundur.
- Giriş adımı tarayıcı açar, kullanıcının onaylamasını bekle.
- Ortam değişkeni komutlarının çıktısı değerleri gösterebilir. Aşağıdaki gibi çıktıyı gizle.
- Hesabın plan ve ücret koşulları değişebilir. Kullanıcı ücret sorarsa güncel sayfaya bak.

## Netlify

    npx netlify-cli login
    npx netlify-cli sites:create --name <site-adi>
    npx netlify-cli env:import .env.local > /dev/null
    npx netlify-cli deploy --prod

Windows PowerShell'de `> /dev/null` yerine `> $null` yaz. Birden fazla takım varsa ikinci komut hangisi olduğunu sorar. Son komut projeyi bu bilgisayarda derler ve `https://<site-adi>.netlify.app` adresini verir. Netlify, `.env.local` dosyasını sunucu paketine de koyar; paket yalnız kullanıcının hesabında durur, siteden indirilemez.

## Vercel

    npx vercel login
    npx vercel link
    npx vercel env set --file .env.local --environment production > /dev/null
    npx vercel --prod

## Kendi sunucun (Docker)

    docker build -t harcama-takip .
    docker run -d --restart unless-stopped --env-file .env.local -p 127.0.0.1:3000:3000 harcama-takip

Önüne HTTPS sağlayan bir ters vekil koy (Caddy veya nginx gibi).

## Yayından sonra

1. Adresi gizli pencerede aç. Parola ekranı gelmeli. Örnek veri görünüyorsa ortam değişkenleri yüklenmemiştir; yükleyip yeniden yayınla.
2. Kullanıcı `.env.local` içindeki `PANEL_PASSWORD` ile girsin.
3. Telefonda sayfayı ana ekrana ekle.

Güncellemek için `git pull` yapıp son yayın komutunu tekrar çalıştır. Parola değişirse ortam değişkenini de yenileyip yeniden yayınla.
