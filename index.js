const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();

// Middleware
app.use(express.json());
app.use(cors()); // Allow cross-origin requests

// CONFIGURATION (The "Hidden" Sources)
const TARGETS = {
    MOBILE: "https://asosintweb.onrender.com/api/mobile-lookup",
    UPI: "https://asosintweb.onrender.com/api/upi-verify"
};

// SHARED HEADERS (Mimic a real user browser to avoid getting blocked)
const FAKE_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Mobile Safari/537.36",
    "Referer": "https://asosintweb.onrender.com/services",
    "Origin": "https://asosintweb.onrender.com",
    "Content-Type": "application/json"
};

// ---------------------------------------------------------
// ROUTE 1: UPI VERIFICATION
// ---------------------------------------------------------
app.post('/v1/upi', async (req, res) => {
    const { upi_id } = req.body;
    
    if (!upi_id) return res.status(400).json({ status: false, msg: "Missing upi_id" });

    try {
        const response = await axios.post(TARGETS.UPI, { upi_id }, { headers: FAKE_HEADERS });
        const data = response.data;

        // CLEANING THE RESPONSE (The "Toji Structure")
        const cleanData = {
            status: true,
            service: "Toji_UPI_Gateway",
            data: {
                vpa: data.recipientVpa,
                name: data.recipientBankAccountName || "Unknown",
                is_valid: data.validVpa,
                is_merchant: data.isMerchant || false,
                bank_ref: data.gatewayResponseCode || "N/A"
            }
        };

        res.json(cleanData);

    } catch (error) {
        console.error("UPI Error:", error.message);
        res.status(500).json({ status: false, msg: "Upstream Error" });
    }
});

// ---------------------------------------------------------
// ROUTE 2: MOBILE LOOKUP
// ---------------------------------------------------------
app.post('/v1/mobile', async (req, res) => {
    const { mobile } = req.body;

    if (!mobile) return res.status(400).json({ status: false, msg: "Missing mobile number" });

    try {
        const response = await axios.post(TARGETS.MOBILE, { mobile }, { headers: FAKE_HEADERS });
        const raw = response.data;

        // NOTE: Adjust these fields based on the *actual* mobile response structure
        // I am mapping based on your previous logs.
        const cleanData = {
            status: true,
            service: "Toji_Mobile_Gateway",
            data: {
                number: mobile,
                // The mobile API likely returns a list or object. 
                // We map safely to avoid crashes if data is missing.
                records: raw.result || raw // Return the raw result if specific mapping fails
            }
        };

        res.json(cleanData);

    } catch (error) {
        console.error("Mobile Error:", error.message);
        res.status(500).json({ status: false, msg: "Upstream Error" });
    }
});

// ROOT ROUTE (Health Check)
app.get('/', (req, res) => {
    res.json({ status: "Online", owner: "Toji Dev", version: "1.0.0" });
});

// START SERVER
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Toji Gateway running on port ${PORT}`));
