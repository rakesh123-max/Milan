import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://txhgpvsxlzyypjtynhjb.supabase.co',
  'sb_publishable_UBGPKb5oS3Jh_SQJmf55xg_h9LDl9VI'
);

async function test() {
  console.log("Checking if is_admin RPC exists...");
  const { data, error } = await supabase.rpc('is_admin');
  console.log("RPC Data:", data);
  if (error) console.log("RPC Error:", error.message);
  
  console.log("\nChecking verification_documents...");
  const { data: docs, error: err2 } = await supabase.from('verification_documents').select('*');
  console.log("Docs Data:", docs?.length || 0, "rows");
  if (err2) console.log("Docs Error:", err2.message);
}

test();
