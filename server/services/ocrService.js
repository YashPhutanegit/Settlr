const Tesseract = require('tesseract.js');

/**
 * Executes OCR on the provided receipt image path.
 * Runs in a background Worker Thread natively through Tesseract.js.
 */
async function extractAmountFromReceipt(imagePath) {
    try {
        console.log(`[Truth Engine] Initializing OCR on ${imagePath}...`);
        
        // Spawn Background Worker decoding Image to Text
        const { data: { text } } = await Tesseract.recognize(
            imagePath,
            'eng',
            { logger: m => {
                if (m.status === 'recognizing text') {
                    // console.log(`[Truth Engine Tesseract] Progress: ${Math.round(m.progress * 100)}%`);
                }
            }}
        );
        
        console.log(`[Truth Engine] OCR Extraction complete. Parsing numerical data...`);
        
        // RegEx trapping Total/Amount signatures bypassing irrelevant strings
        const regex = /(?:Total|Amount|Rs|₹)\s*[:.-]?\s*(\d+(?:\.\d{2})?)/i;
        const match = text.match(regex);
        
        if (match && match[1]) {
            const amount = parseFloat(match[1]);
            console.log(`[Truth Engine] Valid Float Extracted: ₹${amount}`);
            return amount;
        }
        
        console.warn(`[Truth Engine] No absolute match found. Raw Output Snip:`);
        console.log(text.substring(0, 150)); 
        return null;
    } catch (err) {
        console.error(`[Truth Engine] OCR Core Failure:`, err);
        return null;
    }
}

module.exports = { extractAmountFromReceipt };
