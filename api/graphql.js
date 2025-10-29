/**
 * Vercel Serverless Function (Node.js)
 *
 * This file will live at the path `/api/graphql.js`
 * Vercel will automatically turn this into an API endpoint at:
 * https://your-project-name.vercel.app/api/graphql
 */

// The 'export default' is the standard for Vercel's Node.js runtime
export default async function handler(request, response) {
    // 1. Only allow POST requests (matches your frontend)
    if (request.method !== 'POST') {
        response.status(405).json({ error: 'Method Not Allowed' });
        return;
    }

    // 2. Get the secure credentials from Vercel Environment Variables
    const HYGRAPH_API_URL = process.env.HYGRAPH_URL;
    const HYGRAPH_TOKEN = process.env.HYGRAPH_TOKEN;

    // Server-side check to make sure variables are set
    if (!HYGRAPH_API_URL || !HYGRAPH_TOKEN) {
        console.error('Server is missing environment variables.');
        response.status(500).json({ error: 'Server configuration error.' });
        return;
    }

    // 3. Get the 'query' and 'variables' from the frontend's request body
    const { query, variables } = request.body;

    // 4. Set CORS headers
    // This allows your frontend (even on a different domain) to call this API.
    // Vercel is smart, but it's good to be explicit.
    response.setHeader('Access-Control-Allow-Origin', '*'); // Allow any origin
    response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // 5. Handle CORS pre-flight "OPTIONS" request
    if (request.method === 'OPTIONS') {
        response.status(200).end();
        return;
    }

    try {
        // 6. Make the SECURE request from your server to Hygraph
        const hygraphResponse = await fetch(HYGRAPH_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // This is where the secret token is used, safely on the server
                'Authorization': `Bearer ${HYGRAPH_TOKEN}`
            },
            body: JSON.stringify({
                query,
                variables
            })
        });

        // Check if the request to Hygraph itself failed
        if (!hygraphResponse.ok) {
            const errorBody = await hygraphResponse.text();
            console.error('Hygraph API error:', errorBody);
            response.status(hygraphResponse.status).json({ error: 'Failed to fetch data from CMS.' });
            return;
        }

        const json = await hygraphResponse.json();

        // 7. Send the data (or any errors from Hygraph) back to your frontend
        response.status(200).json(json);

    } catch (error) {
        console.error('Error in serverless function:', error);
        response.status(500).json({ error: 'Internal Server Error' });
    }
}
