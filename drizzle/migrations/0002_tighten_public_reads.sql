DROP POLICY IF EXISTS "public names" ON public.profiles;
CREATE POLICY "signed in names" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.profiles FROM anon;
DROP POLICY IF EXISTS "read transport" ON public.transport_posts;
CREATE POLICY "signed in transport" ON public.transport_posts FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.transport_posts FROM anon;
DROP POLICY IF EXISTS "driver files read" ON storage.objects;
CREATE POLICY "driver files read own or admin" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'driver-files' AND ((storage.foldername(name))[1] = (select auth.uid()::text) OR public.has_role(auth.uid(),'admin')));
CREATE POLICY "verified vehicle photos read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'driver-files' AND auth.uid() IS NOT NULL AND storage.filename(name) LIKE 'vehicle%' AND EXISTS (SELECT 1 FROM public.drivers d WHERE d.user_id::text = (storage.foldername(name))[1] AND d.status='verified'));