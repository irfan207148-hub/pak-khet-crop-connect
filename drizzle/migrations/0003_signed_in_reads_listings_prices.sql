DROP POLICY IF EXISTS "public guidance" ON public.fair_prices;
CREATE POLICY "signed in guidance" ON public.fair_prices FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.fair_prices FROM anon;
DROP POLICY IF EXISTS "read crops" ON public.listings;
CREATE POLICY "signed in crops" ON public.listings FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.listings FROM anon;