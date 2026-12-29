// Local-only build: the curated model catalog is only served on loopback.
// The engine tolerates an unreachable catalog (it falls back to the user's
// configured providers), so no vendor catalog endpoint is used. Point
// OPENCODE_MODELS_URL at a different catalog if one is ever needed.
const LOCAL_MODELS_URL = "http://localhost:8791/models";

type ResolveOpencodeModelsUrlOptions = {
  env?: NodeJS.ProcessEnv;
  fetchModels?: (input: string, init?: RequestInit) => Promise<{ ok: boolean }>;
};

export async function resolveOpencodeModelsUrl(
  options: ResolveOpencodeModelsUrlOptions = {},
): Promise<string> {
  const env = options.env ?? process.env;
  const override = env.OPENCODE_MODELS_URL?.trim();
  if (override) return override;
  return LOCAL_MODELS_URL;
}