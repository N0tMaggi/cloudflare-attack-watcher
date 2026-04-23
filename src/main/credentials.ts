import keytar from "keytar";

const SERVICE = "cloudflare-attack-watcher";
const ACCOUNT = "cloudflare-api-token";

export async function setToken(token: string): Promise<void> {
  await keytar.setPassword(SERVICE, ACCOUNT, token);
}

export async function getToken(): Promise<string | null> {
  return keytar.getPassword(SERVICE, ACCOUNT);
}

export async function hasToken(): Promise<boolean> {
  const t = await getToken();
  return t !== null && t.length > 0;
}

export async function clearToken(): Promise<void> {
  await keytar.deletePassword(SERVICE, ACCOUNT);
}
