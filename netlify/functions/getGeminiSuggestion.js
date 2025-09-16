// This is your new, secure backend function.
// It runs on Netlify's servers, not in the user's browser.

exports.handler = async function(event, context) {
    // 1. Get the prompt sent from the frontend dashboard
    const { prompt } = JSON.parse(event.body);

    // 2. Access the secret API key from Netlify's environment variables.
    // This is the most important step for security.
    const apiKey = process.env.GEMINI_API_KEY;
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    // 3. Prepare the payload to send to the real Google Gemini API
    const payload = {
        contents: [{ role: "user", parts: [{ text: prompt }] }]
    };

    try {
        // 4. Call the Google Gemini API from the server
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            // If Google's API returns an error, pass it along
            const errorBody = await response.text();
            console.error(`Google API Error: ${response.status}`, errorBody);
            throw new Error(`Google API responded with status: ${response.status}`);
        }

        const result = await response.json();
        
        // 5. Send the successful result back to your frontend dashboard
        return {
            statusCode: 200,
            body: JSON.stringify(result)
        };

    } catch (error) {
        console.error("Error in Netlify function:", error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};
