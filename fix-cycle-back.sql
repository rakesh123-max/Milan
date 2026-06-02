-- Fix for "Cycle Back" not resetting swipes in test mode
-- Adds missing DELETE policy for the swipes table so users can clear their swipe history

CREATE POLICY "Users can delete their own swipes" 
ON public.swipes 
FOR DELETE 
USING (auth.uid() = swiper_user_id);

-- Optional: if you also want users to be able to reset matches during testing
CREATE POLICY "Users can delete their own matches" 
ON public.matches 
FOR DELETE 
USING (auth.uid() = user_one_id OR auth.uid() = user_two_id);
