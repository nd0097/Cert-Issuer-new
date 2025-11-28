console.log('verifier.js loaded');

document.addEventListener('DOMContentLoaded', function () {
    if (!window.contractABI || !window.contractAddress) {
        alert('❌ contract.js missing!');
        return;
    }

    document.getElementById('contractAddress').textContent = window.contractAddress;

    // Init provider
    if (window.ethereum) {
        initWithMetaMask();
    } else {
        initWithPublicRPC();
    }

    // Enable PDF upload → auto SHA256
    document.getElementById('pdfFileInput').addEventListener('change', handlePDFUpload);
});

// =====================================
// Provider Initializers
// =====================================

async function initWithMetaMask() {
    try {
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        window.verifierContract = new ethers.Contract(window.contractAddress, window.contractABI, provider);
        console.log('✅ MetaMask provider ready');
        document.getElementById('verifyBtn').onclick = handleVerify;
    } catch (err) {
        console.error('MetaMask init failed:', err);
        initWithPublicRPC();
    }
}

async function initWithPublicRPC() {
    const rpcUrls = [
        "https://rpc-sepolia.rockx.com",
        "https://ethereum-sepolia.publicnode.com",
        "https://1rpc.io/sepolia"
    ];

    for (const url of rpcUrls) {
        try {
            const provider = new ethers.providers.JsonRpcProvider(url);
            await provider.getNetwork();
            window.verifierContract = new ethers.Contract(window.contractAddress, window.contractABI, provider);

            console.log('✅ Public RPC ready:', url);
            document.getElementById('verifyBtn').onclick = handleVerify;
            return;
        } catch (e) {
            console.log('RPC failed:', url);
        }
    }

    console.error("❌ All RPC endpoints failed.");
}

// =====================================
// PDF → SHA256 hashing
// =====================================

async function handlePDFUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
        alert("❌ Please upload a valid PDF.");
        return;
    }

    try {
        const buffer = await file.arrayBuffer();

        const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const sha256 = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");

        document.getElementById("sha256Input").value = sha256;

        // Visual feedback
        document.getElementById("sha256Input").style.borderColor = "#10b981";

        console.log("PDF SHA256:", sha256);

    } catch (err) {
        console.error("SHA256 generation failed:", err);
        alert("❌ Failed to calculate SHA256 from PDF.");
    }
}

// =====================================
// Certificate Verification
// =====================================

async function handleVerify() {
    const sha256Hash = document.getElementById("sha256Input").value.trim();
    const resultContainer = document.getElementById("resultContainer");
    const statusCard = document.getElementById("statusCard");
    const btn = document.getElementById("verifyBtn");

    if (!sha256Hash || sha256Hash.length !== 64) {
        alert("❌ Enter a valid 64-character SHA256 hash.");
        return;
    }

    try {
        btn.textContent = "Verifying...";
        btn.disabled = true;
        resultContainer.style.display = "block";

        const cert = await window.verifierContract.getCertificate(sha256Hash);

        const TRUSTED_ISSUER = "0x834C7070573Eae4a2C870Dd793392EE3ded1064E";
        const isTrustedIssuer = cert.issuer.toLowerCase() === TRUSTED_ISSUER.toLowerCase();

        // ---------------------------------------------------
        // CASE 1: Certificate Not Found
        // ---------------------------------------------------
        if (!cert.sha256Hash) {
            statusCard.className = "status-card invalid";
            statusCard.innerHTML = `
                <div class="status-header"><span class="cross">❌</span> Certificate Not Found</div>
                <div class="detail-grid">
                    <div class="detail-item">
                        <div class="detail-label">Entered SHA256</div>
                        <div class="detail-value">${sha256Hash}</div>
                    </div>
                </div>
                <p style="margin-top: 16px; color: #991b1b;">
                    This certificate does not exist on the blockchain.
                </p>
            `;
            return;
        }

        // ---------------------------------------------------
        // CASE 2: Certificate Found → Display Professional UI
        // ---------------------------------------------------
        statusCard.className = "status-card valid";
        statusCard.innerHTML = `
            <div class="status-header">
                <span class="checkmark">✅</span> Certificate Verified
            </div>

            ${isTrustedIssuer ? `<div class="verified-badge">✔ TRUSTED ISSUER</div>` : ""}

            <div class="detail-grid">
                <div class="detail-item">
                    <div class="detail-label">Document Hash</div>
                    <div class="detail-value">${cert.sha256Hash}</div>
                </div>

                <div class="detail-item">
                    <div class="detail-label">IPFS CID</div>
                    <div class="detail-value">${cert.ipfsCID || "N/A"}</div>
                </div>

                <div class="detail-item">
                    <div class="detail-label">Issuer Address</div>
                    <div class="detail-value">${cert.issuer}</div>
                </div>

                <div class="detail-item">
                    <div class="detail-label">Issued Date</div>
                    <div class="detail-value">${new Date(Number(cert.issuedOn) * 1000).toLocaleString()}</div>
                </div>
            </div>
        `;

        // Auto-open document if CID exists
        if (cert.ipfsCID) {
            const url = `https://ipfs.io/ipfs/${cert.ipfsCID}`;
            window.open(url, "_blank");
        }

    } catch (err) {
        console.error("Verify failed:", err);
        statusCard.className = "status-card invalid";
        statusCard.innerHTML = `
            <div class="status-header"><span class="cross">❌</span> Verification Error</div>
            <p>${err.message}</p>
        `;
    } finally {
        btn.textContent = "Verify Certificate";
        btn.disabled = false;
    }
}
