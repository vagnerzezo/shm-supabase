// Como conectar no Postgres do Supabase (app, migrações e scripts).

/** "Supabase Root 2021 CA" (pública, vale até 26/04/2031). Sem ela o Node recusa o certificado do Supabase. */
const SUPABASE_CA = `-----BEGIN CERTIFICATE-----
MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL
BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l
dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh
c2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow
azELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD
YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug
Um9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW
QyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q
DmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2
GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi
cvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4
O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt
NaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX
uXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt
aUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU
tVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b
VW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6
jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx
Cea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2
CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P
o/bKiIz+Fq8=
-----END CERTIFICATE-----`;

type PgConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  ssl: false | { ca: string; rejectUnauthorized: boolean };
};

/**
 * Endereço do banco em partes. No Supabase a conexão é sempre criptografada e
 * o certificado é conferido, com ou sem `sslmode` no endereço. Nos outros
 * (Postgres local dos testes) não usa TLS.
 */
export function pgConfig(address: string | undefined): PgConfig {
  if (!address) throw new Error("Falta o DATABASE_URL (veja o .env.example).");
  const url = new URL(address);
  const supabase = /\.supabase\.(co|com)$/.test(url.hostname);
  return {
    host: url.hostname,
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1) || "postgres",
    ssl: supabase ? { ca: SUPABASE_CA, rejectUnauthorized: true } : false,
  };
}

/** Migrações: no pooler do Supabase, a porta 5432 (sessão) em vez da 6543 (transação). */
export function migrationConfig(address: string | undefined) {
  const config = pgConfig(address);
  return config.port === 6543 ? { ...config, port: 5432 } : config;
}

/**
 * Identifica o banco para as travas dos scripts. No Supabase o pooler é
 * compartilhado entre projetos: quem diz o projeto é o usuário
 * (`postgres.<projeto>`), ou o endereço na conexão direta (`db.<projeto>`).
 */
export function databaseId(address: string): string {
  try {
    const { host, port, user, database } = pgConfig(address);
    const project = /^db\.([a-z0-9]+)\.supabase\.co$/.exec(host)?.[1] ?? (host.endsWith(".pooler.supabase.com") ? user.split(".")[1] : undefined);
    return project ? `supabase:${project}` : `${host}:${port}/${database}`;
  } catch {
    return address;
  }
}
