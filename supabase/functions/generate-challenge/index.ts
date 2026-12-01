// GENERATE CHALLENGE
// Called by the app's "Give me a challenge" button on the Create tab.
// Takes a category (and optional extra context from the user), asks OpenAI for a challenge idea,
// and sends back a title and description. The user picks the location themselves in the normal form.
//
// The OpenAI key lives only here, as a Supabase secret named OPENAI_API_KEY.
// If it were in the app, anyone could pull it out of the app bundle and spend our credits.
//   Set it:   supabase secrets set OPENAI_API_KEY=sk-...
//   Deploy:   supabase functions deploy generate-challenge

import { createClient } from 'npm:@supabase/supabase-js@^2.118.0';

// The cheap, fast model. A challenge idea doesn't need anything bigger.
const OPENAI_MODEL = 'gpt-4o-mini';
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

// The same limits the app and database use for a challenge
const MAX_TITLE_LENGTH = 80;
const MAX_DESCRIPTION_LENGTH = 500;
const MAX_CONTEXT_LENGTH = 300;

// The category list, matching CHALLENGE_TAGS in src/utils/challenge-tags.ts.
// The model gets the readable label; the app sends the id.
const CATEGORY_LABELS: Record<string, string> = {
    pranks_humor: 'Pranks & Humor',
    dares_skits: 'Dares & Skits',
    everyday_life: 'Everyday Life',
    nature_scenery: 'Nature & Scenery',
    art_music: 'Art & Music',
    sports_fitness: 'Sports & Fitness',
    photography: 'Photography',
    food_drink: 'Food & Drink',
    animals_pets: 'Animals & Pets',
    scavenger_hunt: 'Scavenger Hunt',
    community_kindness: 'Community & Kindness',
    other: 'Other',
};

// The Expo web build calls this from a browser, so it needs to answer CORS preflight requests
const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// What the model is told to do every time
const SYSTEM_PROMPT = `You write challenges for AmazingPlace, an app where students in Boston take a photo or a short video (up to 30 seconds) at a spot on a map to enter a challenge, and then everyone votes on the entries.

Write ONE challenge idea in the category you are given.
- The title is short and catchy, at most 60 characters.
- The description is 1 to 3 sentences, at most 350 characters, and says exactly what people should photograph or film.
- It must be safe, legal, respectful of strangers, and doable by a college student in an afternoon.
- Do not name a specific address. The creator picks the location on a map. Only mention a kind of place if the extra context asks for one.

Reply with JSON only, in this shape: {"title": "...", "description": "..."}`;


// Step helper: send a JSON reply with the CORS headers attached
function jsonResponse(body: unknown, status: number): Response {
    return new Response(JSON.stringify(body), {
        status: status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
}


// Step helper: check that the caller is signed in to the app.
// Returns true for a real signed-in user, false otherwise.
async function isSignedIn(request: Request): Promise<boolean> {
    // Step 1: The app sends its Supabase login token in the Authorization header
    const authHeader = request.headers.get('Authorization');
    if (!authHeader) {
        return false;
    }

    // Step 2: Ask Supabase who that token belongs to
    const userClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_ANON_KEY') ?? '',
        { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } },
    );
    const { data, error } = await userClient.auth.getUser();

    // Step 3: Signed in only if Supabase found a user and reported no error
    if (error || !data.user) {
        return false;
    }
    return true;
}


// Step helper: ask OpenAI for a challenge in this category.
// Returns the raw text of the model's reply (which should be JSON).
async function askOpenAI(apiKey: string, categoryLabel: string, context: string): Promise<string> {
    // Step 1: Build the user's message: always the category, plus their extra context if they gave any
    let userMessage = `Category: ${categoryLabel}`;
    if (context !== '') {
        userMessage = userMessage + `\nExtra context from the creator: ${context}`;
    }

    // Step 2: Call the Chat Completions API, asking for a JSON object back
    const response = await fetch(OPENAI_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: OPENAI_MODEL,
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: userMessage },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.9,   // a bit of variety, so tapping again gives a different idea
            max_tokens: 300,
        }),
    });

    // Step 3: Stop if OpenAI refused (bad key, out of credit, rate limited...)
    //   The details go to the function logs, not to the user
    if (!response.ok) {
        const errorText = await response.text();
        console.error(`OpenAI returned ${response.status}: ${errorText}`);
        throw new Error('OpenAI request failed');
    }

    // Step 4: Pull out the text of the model's reply
    const result = await response.json();
    const content = result?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
        throw new Error('OpenAI sent an empty reply');
    }
    return content;
}


// Step helper: turn the model's JSON reply into a clean { title, description }.
// Returns null if the reply is missing either one.
function readChallengeIdea(content: string): { title: string; description: string } | null {
    // Step 1: Parse the JSON (the model was told to reply with JSON only)
    let parsed;
    try {
        parsed = JSON.parse(content);
    } catch {
        return null;
    }

    // Step 2: Both fields must be text
    if (typeof parsed?.title !== 'string' || typeof parsed?.description !== 'string') {
        return null;
    }

    // Step 3: Trim them and cut them down to the lengths the app allows
    const title = parsed.title.trim().slice(0, MAX_TITLE_LENGTH);
    const description = parsed.description.trim().slice(0, MAX_DESCRIPTION_LENGTH);
    if (title === '' || description === '') {
        return null;
    }
    return { title: title, description: description };
}


// MAIN HANDLER
async function handleRequest(request: Request): Promise<Response> {
    // Step 1: Answer the browser's preflight check, and only accept POST
    if (request.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }
    if (request.method !== 'POST') {
        return jsonResponse({ error: 'Use POST.' }, 405);
    }

    try {
        // Step 2: Only signed-in users may generate challenges (each call costs money)
        const signedIn = await isSignedIn(request);
        if (!signedIn) {
            return jsonResponse({ error: 'Please sign in first.' }, 401);
        }

        // Step 3: Read the request body: { category, context }
        let body;
        try {
            body = await request.json();
        } catch {
            body = {};
        }

        // Step 4: The category must be one from the app's list
        const category = body?.category;
        if (typeof category !== 'string' || !(category in CATEGORY_LABELS)) {
            return jsonResponse({ error: 'Pick a category first.' }, 400);
        }

        // Step 5: The extra context is optional. Trim it and keep it short.
        let context = '';
        if (typeof body?.context === 'string') {
            context = body.context.trim().slice(0, MAX_CONTEXT_LENGTH);
        }

        // Step 6: Make sure the OpenAI key secret has been set
        const apiKey = Deno.env.get('OPENAI_API_KEY');
        if (!apiKey) {
            console.error('Missing OPENAI_API_KEY. Run: supabase secrets set OPENAI_API_KEY=sk-...');
            return jsonResponse({ error: 'Challenge ideas are not set up yet.' }, 500);
        }

        // Step 7: Ask OpenAI for an idea and check its reply
        const content = await askOpenAI(apiKey, CATEGORY_LABELS[category], context);
        const idea = readChallengeIdea(content);
        if (!idea) {
            return jsonResponse({ error: 'Could not come up with a challenge. Please try again.' }, 502);
        }

        // Step 8: Send the idea back to the app
        return jsonResponse(idea, 200);
    } catch (err) {
        console.error('generate-challenge failed:', err);
        return jsonResponse({ error: 'Could not come up with a challenge. Please try again.' }, 500);
    }
}

Deno.serve(handleRequest);
