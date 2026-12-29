// Backend 1: encryption settings for the app's database connection.
// Used by src/lib/db.js and prisma/seed.mjs, so both connect the same way.
//
// The `pg` driver only encrypts when told to. Supabase signs its certificates
// with its own "Supabase Root 2021 CA", which Node doesn't know, so a plain
// ?sslmode=require fails with "self-signed certificate in certificate chain".
// Instead we give `pg` that root certificate, so the connection is encrypted
// AND checked: nobody in between can pretend to be the database.
//
// The certificate is public (it's how everyone recognizes Supabase), so it's
// safe in a public repo. It's kept here as text, not as a .crt file, so it
// works on Vercel without extra file setup. It came from Supabase: Project
// Settings → Database → SSL Configuration → Download certificate, and it
// matched the root the server sends (SHA-256 80:70:25:AD...:CA:FA).
// It expires on Apr 26, 2031: download the new one before then.

const SUPABASE_ROOT_CA_2021 = `-----BEGIN CERTIFICATE-----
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

// Builds the options for PrismaPg (they're passed straight to `pg`).
// For a Supabase address, it adds the certificate check. Any other address
// (a local database, for example) keeps whatever its link says, so teammates
// with a local PostgreSQL aren't affected.
export function databaseConnectionOptions(connectionString) {
  if (!isSupabase(connectionString)) return { connectionString };
  // `pg` lets ?sslmode in the link override `ssl` below, which would drop the
  // certificate and fail. Refuse it with a clear message instead.
  if (/[?&]sslmode=/i.test(connectionString)) {
    throw new Error("Remove ?sslmode from DATABASE_URL: the app adds Supabase's certificate itself (src/lib/database-ssl.js).");
  }
  return { connectionString, ssl: { ca: SUPABASE_ROOT_CA_2021 } };
}

// True when the link points at Supabase (its pooler or a direct address).
// A link that can't be read is left to `pg`, which reports its own error.
function isSupabase(connectionString) {
  try {
    const host = new URL(connectionString).hostname;
    return host === "supabase.com" || host.endsWith(".supabase.com") || host.endsWith(".supabase.co");
  } catch {
    return false;
  }
}
