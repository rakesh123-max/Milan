import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { SESClient, SendEmailCommand } from "npm:@aws-sdk/client-ses@3";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Verify the request is coming from an authorized source
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Missing or invalid authorization" }), { status: 401 });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Fetch batch of pending emails
    const { data: queueItems, error: queueError } = await supabaseClient
      .from('comm_queue')
      .select(`
        id, 
        recipient_email, 
        variables_json, 
        campaign_id,
        comm_campaigns (
          subject, 
          html_content, 
          sender_name, 
          sender_email
        )
      `)
      .eq('status', 'pending')
      .limit(50); // Process in batches of 50

    if (queueError) {
      throw new Error(`Failed to fetch queue: ${queueError.message}`);
    }

    if (!queueItems || queueItems.length === 0) {
      return new Response(JSON.stringify({ message: "Queue is empty" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const region = Deno.env.get("AWS_REGION");
    const accessKeyId = Deno.env.get("AWS_ACCESS_KEY_ID");
    const secretAccessKey = Deno.env.get("AWS_SECRET_ACCESS_KEY");

    if (!region || !accessKeyId || !secretAccessKey) {
      throw new Error("AWS credentials are not configured properly.");
    }

    const ses = new SESClient({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    const logs = [];
    const processedIds = [];
    const failedIds = [];

    for (const item of queueItems) {
      try {
        const campaign = item.comm_campaigns;
        if (!campaign) {
          throw new Error("Campaign not found for queue item");
        }

        let processedHtml = campaign.html_content;
        const variables = item.variables_json;
        if (variables) {
          for (const [key, value] of Object.entries(variables)) {
            const regex = new RegExp(`{{${key}}}`, "g");
            processedHtml = processedHtml.replace(regex, String(value));
          }
        }

        const sender = campaign.sender_name 
          ? `"${campaign.sender_name}" <${campaign.sender_email}>` 
          : campaign.sender_email;

        const command = new SendEmailCommand({
          Destination: { ToAddresses: [item.recipient_email] },
          Message: {
            Body: { Html: { Charset: "UTF-8", Data: processedHtml } },
            Subject: { Charset: "UTF-8", Data: campaign.subject },
          },
          Source: sender,
        });

        const response = await ses.send(command);

        logs.push({
          campaign_id: item.campaign_id,
          recipient_email: item.recipient_email,
          status: 'delivered',
          ses_message_id: response.MessageId,
        });
        processedIds.push(item.id);

        // Sleep to avoid SES rate limiting (e.g., 14 emails/sec)
        await new Promise(r => setTimeout(r, 100));
      } catch (err) {
        console.error(`Failed to send to ${item.recipient_email}:`, err);
        logs.push({
          campaign_id: item.campaign_id,
          recipient_email: item.recipient_email,
          status: 'failed',
          error_reason: err.message,
        });
        failedIds.push(item.id);
      }
    }

    // Bulk update queue status
    if (processedIds.length > 0) {
      await supabaseClient
        .from('comm_queue')
        .update({ status: 'processed', processed_at: new Date().toISOString() })
        .in('id', processedIds);
    }
    if (failedIds.length > 0) {
      await supabaseClient
        .from('comm_queue')
        .update({ status: 'failed', processed_at: new Date().toISOString() })
        .in('id', failedIds);
    }

    // Insert logs
    if (logs.length > 0) {
      await supabaseClient.from('comm_logs').insert(logs);
    }

    // Check if campaign is finished
    const campaignIds = [...new Set(queueItems.map(item => item.campaign_id))];
    for (const cid of campaignIds) {
      const { count } = await supabaseClient
        .from('comm_queue')
        .select('*', { count: 'exact', head: true })
        .eq('campaign_id', cid)
        .eq('status', 'pending');
        
      if (count === 0) {
        await supabaseClient
          .from('comm_campaigns')
          .update({ status: 'completed' })
          .eq('id', cid);
      }
    }

    return new Response(
      JSON.stringify({ success: true, processed: processedIds.length, failed: failedIds.length }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error processing queue:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
