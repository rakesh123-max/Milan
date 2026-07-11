-- ==============================================================================
-- Milan Admin - Communications Module Schema
-- ==============================================================================

-- 1. Create Enums
CREATE TYPE campaign_status AS ENUM ('draft', 'scheduled', 'sending', 'completed', 'cancelled');
CREATE TYPE campaign_channel AS ENUM ('email', 'push', 'in_app', 'sms', 'whatsapp');
CREATE TYPE queue_status AS ENUM ('pending', 'processed', 'failed');
CREATE TYPE log_status AS ENUM ('delivered', 'bounced', 'complained', 'failed');

-- 2. Email Templates Table
CREATE TABLE comm_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type campaign_channel DEFAULT 'email',
    html_content TEXT,
    plain_content TEXT,
    variables JSONB DEFAULT '[]'::jsonb, -- e.g., ["first_name", "email"]
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Campaigns Table
CREATE TABLE comm_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    subject TEXT,
    preview_text TEXT,
    sender_name TEXT,
    sender_email TEXT,
    template_id UUID REFERENCES comm_templates(id) ON DELETE SET NULL,
    html_content TEXT, -- Stored snapshot of the content at time of sending
    plain_content TEXT,
    status campaign_status DEFAULT 'draft',
    channel campaign_channel DEFAULT 'email',
    audience_filter JSONB, -- The criteria used to select recipients
    scheduled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Queue Table (for processing large sends in batches)
CREATE TABLE comm_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID REFERENCES comm_campaigns(id) ON DELETE CASCADE,
    recipient_email TEXT NOT NULL,
    user_id UUID, -- If linking to a registered user
    status queue_status DEFAULT 'pending',
    variables_json JSONB DEFAULT '{}'::jsonb, -- Specific variables for this recipient
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE
);

-- Index for queue polling
CREATE INDEX idx_comm_queue_pending ON comm_queue(status) WHERE status = 'pending';

-- 5. Logs Table (Permanent record of all communications)
CREATE TABLE comm_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID REFERENCES comm_campaigns(id) ON DELETE CASCADE,
    recipient_email TEXT NOT NULL,
    status log_status NOT NULL,
    ses_message_id TEXT, -- Amazon SES identifier for tracking bounces/opens
    error_reason TEXT,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    opened_at TIMESTAMP WITH TIME ZONE,
    clicked_at TIMESTAMP WITH TIME ZONE
);

-- 6. RLS Policies
ALTER TABLE comm_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE comm_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE comm_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE comm_logs ENABLE ROW LEVEL SECURITY;

-- Assuming there is a way to determine if user is admin. Since I don't know the exact policy for admins in the current DB, 
-- I will allow authenticated users for now, and rely on application-level checks, or you can update the policy based on your roles.
CREATE POLICY "Enable read access for authenticated users" ON comm_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for authenticated users" ON comm_templates FOR ALL TO authenticated USING (true);

CREATE POLICY "Enable read access for authenticated users" ON comm_campaigns FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for authenticated users" ON comm_campaigns FOR ALL TO authenticated USING (true);

CREATE POLICY "Enable read access for authenticated users" ON comm_queue FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for authenticated users" ON comm_queue FOR ALL TO authenticated USING (true);

CREATE POLICY "Enable read access for authenticated users" ON comm_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Enable all access for authenticated users" ON comm_logs FOR ALL TO authenticated USING (true);
