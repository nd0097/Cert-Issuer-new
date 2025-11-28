console.log('app.js loaded');

let contract, userAddress;

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded');
    
    // Check if contract.js loaded
    if (typeof window.contractABI === 'undefined' || typeof window.contractAddress === 'undefined') {
        alert('❌ contract.js not loaded or contract address not set!');
        console.error('Missing contract.js');
        return;
    }
    
    console.log('Contract loaded:', window.contractAddress);
    document.getElementById('contractAddress').textContent = window.contractAddress;
    document.getElementById('contractInfo').style.display = 'block';
    
    setupEventListeners();
});

function setupEventListeners() {
    console.log('Setting up event listeners');
    
    // Connect button
    const connectBtn = document.getElementById('connectBtn');
    if (connectBtn) {
        connectBtn.onclick = handleConnect;
        console.log('✅ Connect button ready');
    } else {
        console.error('❌ connectBtn not found in HTML!');
    }
    
    // Issue button
    const issueBtn = document.getElementById('issueBtn');
    if (issueBtn) {
        issueBtn.onclick = handleIssue;
        console.log('✅ Issue button ready');
    } else {
        console.error('❌ issueBtn not found in HTML!');
    }
}

async function handleConnect() {
    console.log('🔌 Connect button clicked');
    
    if (!window.ethereum) {
        alert('❌ Please install MetaMask!');
        return;
    }
    
    try {
        console.log('Requesting accounts...');
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        await provider.send("eth_requestAccounts", []);
        
        const signer = provider.getSigner();
        userAddress = await signer.getAddress();
        contract = new ethers.Contract(window.contractAddress, window.contractABI, signer);
        
        console.log('✅ Connected:', userAddress);
        
        // Update UI
        document.getElementById('walletAddress').textContent = userAddress;
        document.getElementById('walletInfo').style.display = 'block';
        document.getElementById('connectBtn').style.display = 'none';
        document.getElementById('issueBtn').disabled = false;
        
    } catch (err) {
        console.error('Connect error:', err);
        alert('MetaMask connection failed: ' + err.message);
    }
}

async function handleIssue() {
    console.log('📜 Issue button clicked');
    
    const sha256Hash = document.getElementById('sha256Input').value.trim();
    const ipfsCID = document.getElementById('cidInput').value.trim();
    
    // Validation
    if (!sha256Hash) {
        alert('❌ Enter SHA256 hash first!');
        return;
    }
    if (sha256Hash.length !== 64) {
        alert('❌ SHA256 must be 64 characters!');
        return;
    }
    if (!contract) {
        alert('❌ Connect MetaMask first!');
        return;
    }
    
    try {
        const btn = document.getElementById('issueBtn');
        btn.textContent = '⏳ Issuing...';
        btn.disabled = true;
        
        console.log('Checking if certificate exists:', sha256Hash.slice(0, 16) + '...');
        
        // Check existing certificate
        const cert = await contract.getCertificate(sha256Hash);
        if (cert.sha256Hash !== '') {
            alert(`⚠️ Certificate already issued!\nIssuer: ${cert.issuer}\nDate: ${new Date(Number(cert.issuedOn) * 1000).toLocaleString()}`);
            return;
        }
        
        console.log('🚀 Issuing certificate:', sha256Hash.slice(0, 16) + '...', ipfsCID);
        
        // Issue transaction
        const tx = await contract.issueCertificate(sha256Hash, ipfsCID);
        console.log('📤 Transaction sent:', tx.hash);
        alert(`📤 Transaction sent!\nHash: ${tx.hash}\n⏳ Waiting for confirmation...`);
        
        // Wait for confirmation
        const receipt = await tx.wait();
        console.log('✅ Confirmed in block:', receipt.blockNumber);
        
        alert(`✅ SUCCESS!\n\nTx: ${tx.hash}\nBlock: ${receipt.blockNumber}\nHash: ${sha256Hash.slice(0, 16)}...\nCID: ${ipfsCID || 'None'}`);
        
    } catch (err) {
        console.error('Issue error:', err);
        const errorMsg = err.reason || err.message || 'Unknown error';
        alert('❌ Issuance failed:\n' + errorMsg);
    } finally {
        const btn = document.getElementById('issueBtn');
        btn.textContent = 'Issue Certificate';
        btn.disabled = false;
    }
}
// PDF Upload + Pinata Integration
const pdfFileInput = document.getElementById('pdfFileInput');
const generateAndUploadBtn = document.getElementById('generateAndUploadBtn');
const sha256Display = document.getElementById('sha256Display');
const sha256Input = document.getElementById('sha256Input');
const cidInput = document.getElementById('cidInput');

pdfFileInput.addEventListener('change', function() {
    generateAndUploadBtn.disabled = !this.files.length;
    if (!this.files.length) {
        sha256Display.style.display = 'none';
        sha256Input.value = '';
        cidInput.value = '';
    }
});

generateAndUploadBtn.onclick = async function() {
    const file = pdfFileInput.files[0];
    if (!file) return alert('Select PDF first!');
    
    if (!file.name.toLowerCase().endsWith('.pdf')) {
        return alert('Please select a PDF file!');
    }
    
    this.disabled = true;
    this.textContent = '⏳ Processing...';
    
    try {
        // 1. Generate SHA256
        const arrayBuffer = await file.arrayBuffer();
        const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const sha256Hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        
        sha256Display.textContent = `SHA256: ${sha256Hash}`;
        sha256Display.style.display = 'block';
        sha256Input.value = sha256Hash;
        
        // 2. Upload to Pinata
        this.textContent = '📤 Uploading to Pinata...';
        const cid = await uploadToPinata(file);
        
        cidInput.value = cid;
        this.textContent = '✅ Ready to Issue!';
        sha256Display.innerHTML += `<br><span style="color: #10b981;">IPFS CID: ${cid}</span>`;
        
        // Enable issue button
        document.getElementById('issueBtn').disabled = false;
        
        alert(`✅ COMPLETE!\nSHA256: ${sha256Hash.slice(0,16)}...\nCID: ${cid}`);
        
    } catch (error) {
        console.error('PDF process failed:', error);
        alert('Error: ' + error.message);
    } finally {
        this.disabled = false;
        this.textContent = '🚀 Upload to IPFS & Get SHA256';
    }
};

