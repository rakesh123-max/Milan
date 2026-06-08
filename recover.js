const fs = require('fs');
const readline = require('readline');

async function recover() {
  const fileStream = fs.createReadStream('C:\\Users\\Rakesh\\.gemini\\antigravity-ide\\brain\\7b1cff8b-1b17-482a-9b4d-4de729d321c9\\.system_generated\\logs\\transcript.jsonl');

  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let latestStoreTs = null;

  for await (const line of rl) {
    try {
      const obj = JSON.parse(line);
      // look for view_file output or read_file output for store.ts
      if (obj.tool_calls) {
        for (const tc of obj.tool_calls) {
          if (tc.name === 'view_file' && tc.response && tc.response.output && tc.response.output.includes('store.ts')) {
            latestStoreTs = tc.response.output;
          }
        }
      }
      if (obj.content && obj.content.includes('export const useAppStore')) {
        // Maybe it's a replace_file_content that prints the whole file
      }
    } catch(e) {}
  }
  
  if (latestStoreTs) {
    fs.writeFileSync('f:\\soulbound-marwadi\\recovered_store.txt', latestStoreTs);
    console.log('Saved to recovered_store.txt');
  } else {
    console.log('Not found');
  }
}

recover();
