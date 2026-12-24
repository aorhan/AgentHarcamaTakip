<div align="center">

# AgentHarcamaTakip

**Aboneliklerin, kart harcamaların ve taksitlerin tek ekranda.**<br>
Yapay zeka ajanın bunları Gmail'inden okuyup kendi Google Sheets tablona yazar. Panel oradan gösterir.

[English](README.md) · **Türkçe**

[Kurulum](#kurulum) · [Nasıl çalışır](#nasıl-çalışır) · [Verilerin](#verilerin-nerede) · [Lisans](#lisans)

<img src="docs/kapak.png" alt="Örnek veriyle iki telefonda panel: özet ve taksitler" width="100%">

</div>

## Kurulum

**Claude Code** veya **Codex**'e şunu yapıştır:

```text
https://github.com/aorhan/AgentHarcamaTakip deposunu klonla
ve docs/tr/kurulum.md dosyasını izleyerek kur.
```

Bir kurulum programı gibi ilerler: ajan her adımda seçenek sunar, sen seçersin, işi o yapar.

| Adım | Ne seçiyorsun? |
|---|---|
| 1. Yer | Netlify, Vercel, bu bilgisayar veya kendi sunucun |
| 2. Örnek panel | Önce bir bak, sonra devam et |
| 3. Google bağlantısı | Ajan hazırlasın veya sen yap |
| 4. Tablo | Boş bir tablo açıp paylaşırsın |
| 5. Panel | Parolanla açılır |
| 6. Tabloyu kim doldursun | Duet, Dot veya normal sohbet |

Yarım kalırsa "kuruluma devam et" yaz.

<details>
<summary><b>Sadece örnek veriyle denemek istiyorum</b></summary>

Google hesabı gerekmez. Node.js 22.18 veya yenisi gerekir.

```bash
git clone https://github.com/aorhan/AgentHarcamaTakip
cd AgentHarcamaTakip
npm ci
npm run dev
```

Sonra http://127.0.0.1:3000 adresini aç.

</details>

## Nasıl çalışır?

```mermaid
flowchart LR
  A["Gmail'in"] -->|okur| B["Claude Duet<br>veya ChatGPT Dot"]
  B -->|her gün yazar| C["Google Sheets tablon"]
  C -->|gösterir| D["Panelin"]
```

| Kurulumu yapan | Tabloyu dolduran | Rehber |
|---|---|---|
| Claude Code | Claude Duet | [Duet'i bağla](docs/tr/duet.md) |
| Codex | ChatGPT Dot | [Dot'u bağla](docs/tr/dot.md) |

Claude Code ve Codex bu ajanları senin yerine başlatamaz. Kurulum sana hazır bir metin verir, onu Duet'e veya Dot'a bir kez yapıştırırsın.

## Ne gösterir?

<img src="docs/ekran.png" alt="Örnek veriyle Özet, Abonelikler, Harcamalar ve Taksitler ekranları" width="100%">

- **Özet:** aylık abonelik toplamı, sıradaki taksit, son kart harcaması, yaklaşan yenilemeler.
- **Abonelikler:** aktif ve iptal edilenler, ödeme geçmişi. "İptal et" aboneliği toplamdan çıkarır, servisteki aboneliği iptal etmez.
- **Harcamalar:** kart ekstreleri, kategoriler, son 6 ay.
- **Taksitler:** gelecek 12 ay ve elle eklediğin sabit borçlar.

Tutarlar TL, dolar veya euro olabilir. Türk bankalarının çoğu logosuyla, diğer kartlar baş harfiyle görünür.

## Verilerin nerede?

- Tablo senin Google hesabında, panel senin bilgisayarında, sunucunda veya Netlify/Vercel hesabında. Bu projenin bir sunucusu yoktur.
- E-postalarını okuyan ajan Claude veya ChatGPT'dir; onların gizlilik koşulları geçerlidir.
- Panel bankaya bağlanmaz ve ödeme yapmaz. Kart numarası tabloya yazılmaz.
- Ajan hata yapabilir. Tutarları ekstrenle karşılaştır.
- Panel parolayla açılır. Parolayı `.env.local` içindeki `PANEL_PASSWORD` satırından değiştirebilirsin (en az 12 karakter).

## Dil

Panel tarayıcının diline göre Türkçe veya İngilizce açılır. Sabitlemek için `.env.local` içine `PANEL_LANG=tr` veya `PANEL_LANG=en` yaz.

## Lisans

Kaynak kodu açıktır, ticari kullanım yasaktır: [PolyForm Noncommercial 1.0.0](LICENSE.md). Kendin için kullanabilir, değiştirebilir ve aynı koşullarla paylaşabilirsin. Satamaz, ücretli bir hizmette veya şirket işinde kullanamazsın. Bu kısa bir özet; geçerli olan lisans metnidir.

Yazı tipleri ve logoların kendi koşulları [licenses](licenses) klasöründe. Servis logoları [Simple Icons](https://simpleicons.org/) (CC0) ve LobeHub (MIT) paketlerinden gelir. Marka hakları sahiplerine aittir; bu proje hiçbiriyle bağlantılı değildir.
