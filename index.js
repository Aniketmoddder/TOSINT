const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();

app.use(cors()); // Allow all origins (or restrict to your specific domain)

// CONFIGURATION
const TARGETS = {
    MOBILE: "https://asosintweb.onrender.com/api/mobile-lookup",
    UPI: "https://asosintweb.onrender.com/api/upi-verify"
};

// HEADERS (Stealth Mode)
const FAKE_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Mobile Safari/537.36",
    "Referer": "https://asosintweb.onrender.com/services",
    "Content-Type": "application/json"
};

// ---------------------------------------------------------
// ROUTE 1: UPI VERIFICATION (GET METHOD)
// Usage: /v1/upi?id=aniket@ybl
// ---------------------------------------------------------
app.get('/v1/upi', async (req, res) => {
    // 1. EXTRACT PARAMETER FROM URL
    const upi_id = req.query.id; 
    
    if (!upi_id) {
        return res.status(400).json({ status: false, msg: "Missing parameter: ?id=your@upi" });
    }

    try {
        // 2. TRANSLATE TO POST (The "Secret" Step)
        const response = await axios.post(TARGETS.UPI, { upi_id }, { headers: FAKE_HEADERS });
        const data = response.data;

        // 3. CLEAN & REPLY
        res.json({
            status: true,
            service: "Toji_UPI_Gateway",
            result: {
                vpa: data.recipientVpa,
                name: data.recipientBankAccountName || "Unknown",
                valid: data.validVpa
            }
        });

    } catch (error) {
        res.status(500).json({ status: false, msg: "Upstream Error" });
    }
});

// ---------------------------------------------------------
// ROUTE 2: MOBILE LOOKUP (GET METHOD)
// Usage: /v1/mobile?num=9999999999
// ---------------------------------------------------------
app.get('/v1/mobile', async (req, res) => {
    // 1. EXTRACT PARAMETER FROM URL
    const mobile = req.query.num;

    if (!mobile) {
        return res.status(400).json({ status: false, msg: "Missing parameter: ?num=10_digit_number" });
    }

    try {
        // 2. TRANSLATE TO POST
        const response = await axios.post(TARGETS.MOBILE, { mobile }, { headers: FAKE_HEADERS });
        
        res.json({
            status: true,
            service: "Toji_Mobile_Gateway",
            result: response.data.result || response.data // Adapt based on actual return
        });

    } catch (error) {
        res.status(500).json({ status: false, msg: "Upstream Error" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Toji Gateway v2 running on port ${PORT}`));
