#!/bin/sh
# Runs inside the Playwright container. Chromium ignores SSL_CERT_FILE and
# only trusts its NSS database, so the Vercel CI CA bundle has to be imported
# there or every request through the CI proxy fails TLS. Chromium only:
# Firefox and WebKit would need their own setup.
set -eu

bundle=${SSL_CERT_FILE:?SSL_CERT_FILE must point to the Vercel CI CA bundle}

apt-get update -qq
apt-get install -y -qq libnss3-tools >/dev/null

mkdir -p /tmp/ci-ca /root/.pki/nssdb
awk '/-----BEGIN CERTIFICATE-----/ { n += 1; out = sprintf("/tmp/ci-ca/%03d.crt", n) }
  out { print > out }
  /-----END CERTIFICATE-----/ { close(out); out = "" }' "$bundle"

certutil -N -d sql:/root/.pki/nssdb --empty-password
for cert in /tmp/ci-ca/*.crt; do
  certutil -A -d sql:/root/.pki/nssdb -n "$(basename "$cert")" -t C,, -i "$cert"
done

exec "$@"
