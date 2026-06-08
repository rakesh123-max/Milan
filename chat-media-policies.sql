-- 1. Make the chat-media bucket public so we can easily fetch images using getPublicUrl
UPDATE storage.buckets 
SET public = true 
WHERE id = 'chat-media';

-- 2. Add RLS Policies to allow authenticated users to upload and view images
CREATE POLICY "Allow authenticated users to upload chat media" 
ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'chat-media' AND auth.role() = 'authenticated');

CREATE POLICY "Allow public read of chat media" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'chat-media');

CREATE POLICY "Allow authenticated users to update their chat media" 
ON storage.objects FOR UPDATE 
USING (bucket_id = 'chat-media' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to delete their chat media" 
ON storage.objects FOR DELETE 
USING (bucket_id = 'chat-media' AND auth.role() = 'authenticated');
