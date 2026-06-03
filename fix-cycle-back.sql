CREATE POLICY "Allow authenticated to delete their swipes" ON public.swipes FOR DELETE USING (auth.uid() = swiper_user_id);
