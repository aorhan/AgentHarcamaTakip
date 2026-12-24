// Ekstredeki ham satıcı adını okunur hale getirir: ödeme aracısı önekleri,
// www./.com, şirket ekleri atılır ve büyük harfler başlık biçimine çevrilir.
// Yalnız gösterim içindir; eşleştirmede kullanılmaz.
const processors =
  /^(iyzico|paytr|param|craftgate|hepsipay|papara|ininal|moka|sipay)$/i;
const suffixes =
  /[\s.,]+(a\.?\s?[sş]\.?|ltd\.?(\s?[sş]t[iı]\.?)?|san\.?|tic\.?|ve|pe|ins\.?)$/i;
export function merchant(raw: string) {
  const parts = raw
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);
  let name = parts.find((p) => !processors.test(p)) ?? parts[0] ?? raw;
  // "PAYTR/PAY" gibi kısaltmada aracının kendi adı daha anlamlıdır.
  if (parts.length > 1 && processors.test(parts[0]) && name.length < 4)
    name = parts[0];
  name = name
    .replace(/^www\./i, "")
    .replace(/\.(com|net|org)(\.tr)?\.?$/i, "")
    .replace(/\.+$/, "");
  // "ORNEK-MAGAZA.GRUP-ADI" gibi alan adlarında ilk parça yeterli.
  // Yalnız alan adına benzeyen (her parçası en az 3 harf) adlar kırpılır;
  // "A.B.C" gibi kısaltmalar korunur.
  if (/^[\p{L}\d-]{3,}(\.[\p{L}\d-]{3,})+$/u.test(name))
    name = name.split(".")[0];
  for (let i = 0; i < 3; i++) name = name.replace(suffixes, "");
  if (name !== name.toUpperCase()) return name.trim();
  return name
    .toLowerCase()
    .replace(/(^|[\s\-.&])(\p{L})/gu, (_, sep, ch) => sep + ch.toUpperCase())
    .trim();
}
