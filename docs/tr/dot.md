# ChatGPT Dot ile bağlama

[English](../en/dot.md)

Dot, ChatGPT'nin arka planda çalışan ajanıdır. Plan ve ülke koşulları değişebilir, güncel durum [OpenAI yardım sayfasında](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot). Codex, Dot'u senin yerine oluşturamaz. Bu yüzden son adım yapıştırmadır.

1. ChatGPT masaüstü uygulamasında veya bilgisayar tarayıcısında bir dot oluştur. Mobil web desteklenmez.
2. Kurulumda ya da **Plugins** bölümünde Google hesabını bağla. Gmail için yalnız okuma, Drive/Sheets için yazma izni yeterlidir. Bu iş için yerel bilgisayar erişimi gerekmez, kapatabilirsin.
3. Şu komutun çıktısını kopyalayıp dot'una yapıştır:

       npm run yazici -- dot

4. Dot bulduklarını listeleyecek. Kontrol edip onayla.
5. Kenar çubuğundaki **Scheduled** bölümünde günlük görevin göründüğüne bak.
6. İlk yazmadan sonra `npm run kontrol` çalıştır.

Dot sende yoksa aynı metni Gmail ve Drive bağlı normal bir ChatGPT sohbetine yapıştırabilirsin. O durumda günlük zamanlama çalışmaz.
