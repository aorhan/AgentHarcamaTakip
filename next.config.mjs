export default {
  // Yalnız Docker imajı tek başına çalışan çıktı ister.
  output: process.env.DOCKER ? "standalone" : undefined,
  devIndicators: false,
  // next dev, AGENTS.md dosyasını değiştirmesin.
  agentRules: false,
  experimental: { agentUpgrade: false },
};
