// Pinata Configuration (YOUR KEYS)
const PINATA_JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJjMjQ2OTE1Ni1lYzliLTQ0M2UtOTBiZi04ZWM5Y2ZhMzBiODEiLCJlbWFpbCI6ImFuLmQuei5kLmJlc3RAZ21haWwuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsInBpbl9wb2xpY3kiOnsicmVnaW9ucyI6W3siZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiRlJBMSJ9LHsiZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiTllDMSJ9XSwidmVyc2lvbiI6MX0sIm1mYV9lbmFibGVkIjpmYWxzZSwic3RhdHVzIjoiQUNUSVZFIn0sImF1dGhlbnRpY2F0aW9uVHlwZSI6InNjb3BlZEtleSIsInNjb3BlZEtleUtleSI6ImIzMmQ1ODAxOWU5ZTZhNWQ5MDc1Iiwic2NvcGVkS2V5U2VjcmV0IjoiNDk4N2M3MWQ3YWU3YWQwNWUzM2ExMTEwNjEyOTkxYTlmOGMzOTg3MWRjYTJhYWNiYjcyNjhlMDlkMjdiZjUxNyIsImV4cCI6MTc5NTgzNzkwNX0.vZkUItjdrTbWxUjxAHUL5_hBgagYBRxyi9quCUjcISk";
const PINATA_API_URL = "https://api.pinata.cloud/pinning/pinFileToIPFS";

window.uploadToPinata = async function(file) {
    console.log('📤 Uploading to Pinata:', file.name);
    
    // Create FormData
    const formData = new FormData();
    formData.append('file', file);
    
    try {
        const response = await fetch(PINATA_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${PINATA_JWT}`
            },
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`Pinata API error: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('✅ Pinata response:', result);
        
        return result.IpfsHash;  // Returns CID like "Qm..."
        
    } catch (error) {
        console.error('Pinata upload failed:', error);
        throw new Error('Upload failed: ' + error.message);
    }
};
