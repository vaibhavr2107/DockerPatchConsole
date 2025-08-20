#!/bin/bash

# Generate self-signed certificates for development/testing
# For production, use certificates from a trusted CA

CERT_DIR="./certs"
DAYS=365
COUNTRY="US"
STATE="CA"
CITY="San Francisco"
ORG="Base Image Patching Automation"
OU="IT Department"
CN="localhost"

echo "🔐 Generating self-signed TLS certificates for development..."

# Create certs directory if it doesn't exist
mkdir -p "$CERT_DIR"

# Generate private key
openssl genrsa -out "$CERT_DIR/server.key" 2048

# Generate certificate signing request
openssl req -new -key "$CERT_DIR/server.key" -out "$CERT_DIR/server.csr" -subj "/C=$COUNTRY/ST=$STATE/L=$CITY/O=$ORG/OU=$OU/CN=$CN"

# Generate self-signed certificate
openssl x509 -req -in "$CERT_DIR/server.csr" -signkey "$CERT_DIR/server.key" -out "$CERT_DIR/server.crt" -days $DAYS

# Set appropriate permissions
chmod 600 "$CERT_DIR/server.key"
chmod 644 "$CERT_DIR/server.crt"

# Clean up CSR file
rm "$CERT_DIR/server.csr"

echo "✅ Certificates generated successfully!"
echo "📁 Certificate files:"
echo "   - Private Key: $CERT_DIR/server.key"
echo "   - Certificate: $CERT_DIR/server.crt"
echo ""
echo "🔧 To use HTTPS, set these environment variables in your .env file:"
echo "   TLS_CRT_PATH=./certs/server.crt"
echo "   TLS_KEY_PATH=./certs/server.key"
echo ""
echo "⚠️  Note: These are self-signed certificates for development only."
echo "   For production, use certificates from a trusted Certificate Authority."