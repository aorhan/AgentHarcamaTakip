# Claude Duet ile bağlama

[English](../en/duet.md)

Duet, Claude'un arka planda çalışan ajanıdır. Pro, Max, Ultra ve Team planlarında vardır. AEA, Birleşik Krallık ve İsviçre'de faturalanan hesaplarda henüz açık değildir ([duyuru](https://claude.com/resources/articles/claude-duet)). Claude Code, Duet'i senin yerine başlatamaz. Bu yüzden son adım yapıştırmadır.

1. claude.ai hesabında **Gmail** ve **Google Sheets** bağlantılarını aç. Google Drive bağlantısı tek başına hücre yazmaya yetmez.
2. Şu komutun çıktısını kopyala:

       npm run yazici -- duet

3. [claude.ai/duet](https://claude.ai/duet) adresini veya Duet uygulamasını aç ve metni yapıştır.
4. Duet bulduklarını listeleyecek. Kontrol edip onayla.
5. Duet'in **Tasks > Scheduled** bölümünde günlük görevin göründüğüne bak.
6. İlk yazmadan sonra `npm run kontrol` çalıştır.

Duet sende yoksa aynı metni Gmail ve Sheets bağlı normal bir Claude sohbetine yapıştırabilirsin. O durumda günlük zamanlama çalışmaz.
