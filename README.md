# CertIssue 🎓⛓️

A blockchain-based certificate issuing and verification system. Upload a PDF, and certISsue computes its SHA-256 hash, stores the file on IPFS, and anchors the hash on the Ethereum Sepolia testnet using a Solidity smart contract. Anyone can later verify a certificate by uploading the PDF or pasting its hash.

## How it works

**Issuing**

1. The issuer connects MetaMask.
2. They select a certificate PDF. The browser computes its SHA-256 hash locally.
3. The PDF is uploaded to IPFS through [Pinata](https://pinata.cloud), which returns a CID.
4. The hash and CID are written to the `SimpleCertificateRegistry` contract along with the issuer's address and a timestamp.

**Verifying**

1. The verifier uploads the PDF (or pastes a SHA-256 hash).
2. The app reads the contract and looks up the hash.
3. If a record exists, it shows the document hash, IPFS CID, issuer address and issue date, and flags certificates from the trusted issuer address. If no record exists, the certificate is reported as not found.

Because the hash is derived from the file's contents, changing even one byte of a PDF produces a different hash, so a tampered document will not match any on-chain record.

## Features

- Client-side SHA-256 hashing (Web Crypto API), so the file is hashed in the browser
- IPFS storage via Pinata
- On-chain anchoring with issuer address and timestamp
- Duplicate protection: the app checks if a hash is already registered before issuing
- Verifier works with or without MetaMask (falls back to public Sepolia RPC endpoints)
- Trusted-issuer badge on verified results

## Tech stack

- **Smart contract:** Solidity (`SimpleCertificateRegistry`) on Sepolia
- **Front end:** HTML, CSS, vanilla JavaScript
- **Blockchain library:** [ethers.js](https://docs.ethers.org/v5/) v5.7.2
- **Wallet:** MetaMask
- **Storage:** IPFS via Pinata

## Project structure

```
certISsue/
├── index.html        # Issuer page
├── verifier.html     # Verifier page
├── logo.png          # Logo used in the navigation bar
└── js/
    ├── contract.js   # Contract ABI and deployed address
    ├── pinata.js     # Pinata upload helper
    ├── app.js        # Issuer logic (connect wallet, hash, upload, issue)
    └── verifier.js   # Verifier logic (hash, lookup, display result)
```

## Smart contract

`SimpleCertificateRegistry` stores one record per SHA-256 hash.

| Item | Details |
|------|---------|
| `issueCertificate(string sha256Hash, string ipfsCID)` | Registers a certificate |
| `getCertificate(string sha256Hash)` | Returns the certificate struct (empty if not found) |
| `certificates(string)` | Public mapping of hash to certificate |
| `CertificateIssued` event | Emits hash, CID, issuer and timestamp |

Each certificate record holds `sha256Hash`, `ipfsCID`, `issuer` and `issuedOn`.

The Solidity source is not included in this repository yet. <!-- Add contracts/SimpleCertificateRegistry.sol and update this section. -->

The contract address is set in `js/contract.js`. If you deploy your own copy, replace `contractAddress` there with your deployed address.

## Getting started

### Prerequisites

- A modern browser with the [MetaMask](https://metamask.io) extension
- MetaMask connected to the **Sepolia** test network, with some Sepolia ETH for gas (available from public faucets)
- A free [Pinata](https://pinata.cloud) account and API key
- Python 3 (or any static file server)

### Setup

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd certISsue
   ```
2. Open `js/pinata.js` and set your own Pinata credentials (see the security note below).
3. If you deployed your own contract, update `contractAddress` in `js/contract.js`.
4. Serve the folder locally. The navigation links expect port 8000:
   ```bash
   python -m http.server 8000
   ```
5. Open `http://localhost:8000/index.html` to issue certificates and `http://localhost:8000/verifier.html` to verify them.

## Usage

**Issue a certificate**

1. Click **Connect MetaMask**.
2. Choose a PDF and click **Upload to IPFS & Get SHA256**.
3. Click **Issue Certificate on Blockchain** and confirm the transaction in MetaMask.

**Verify a certificate**

1. Open the verifier page.
2. Upload the PDF, or paste its 64-character SHA-256 hash.
3. Click **Verify Certificate**.

## Security notes

- **Never commit API keys or JWTs.** Anything in front-end JavaScript is visible to every visitor of the site. For a real deployment, keep the Pinata key on a backend and have the browser upload through it (or through short-lived signed upload URLs). Add any secrets file to `.gitignore`.
- The verifier shows a trusted-issuer badge by comparing against a hardcoded issuer address in `js/verifier.js`. Treat "found on-chain" and "issued by a trusted issuer" as separate things.
- This project runs on a testnet and is a learning and demonstration project, not audited for production use.

## Roadmap

- [ ] Add the Solidity source and deployment instructions
- [ ] Restrict who can call `issueCertificate`
- [ ] Move Pinata uploads to a backend
- [ ] Sanitize on-chain values before rendering them in the verifier
- [ ] Support certificate revocation

## Author

Made by [Ankit](https://github.com/nd0097).
