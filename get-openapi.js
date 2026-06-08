import dotenv from 'dotenv';
dotenv.config();

const url = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/rest/v1/?apikey=${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`;

async function getOpenAPI() {
  try {
    const res = await fetch(url);
    const text = await res.text();
    console.log('Response Status:', res.status);
    console.log('Response Headers:', [...res.headers.entries()]);
    console.log('Response Body snippet:', text.slice(0, 1000));
    
    const schema = JSON.parse(text);
    if (schema.paths) {
      const paths = Object.keys(schema.paths).filter(p => p.includes('get_matchmaking_feed'));
      console.log('Matchmaking feed paths:', paths);
    } else {
      console.log('No paths found in response JSON.');
    }
  } catch (err) {
    console.error('Failed to parse OpenAPI:', err);
  }
}

getOpenAPI();
