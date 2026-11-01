CREATE TABLE public.drivers (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text NOT NULL,
  vehicle_type text NOT NULL,
  vehicle_reg text NOT NULL,
  capacity_tons numeric NOT NULL,
  area text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  admin_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.driver_documents (
  user_id uuid PRIMARY KEY REFERENCES public.drivers(user_id) ON DELETE CASCADE,
  cnic text NOT NULL,
  licence_no text NOT NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.drivers TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.driver_documents TO authenticated;
GRANT ALL ON public.drivers, public.driver_documents TO service_role;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "see verified drivers" ON public.drivers FOR SELECT TO authenticated
  USING (status = 'verified' OR user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "register self" ON public.drivers FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending');
CREATE POLICY "own or admin update" ON public.drivers FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "own or admin delete" ON public.drivers FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "docs owner or admin" ON public.driver_documents FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "docs own insert" ON public.driver_documents FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "docs own update" ON public.driver_documents FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Drivers cannot verify themselves: any self-edit resets to pending.
CREATE OR REPLACE FUNCTION public.guard_driver_status() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN
    NEW.status := 'pending';
    NEW.admin_note := COALESCE(OLD.admin_note,'');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER drivers_guard BEFORE UPDATE ON public.drivers FOR EACH ROW EXECUTE FUNCTION public.guard_driver_status();

CREATE POLICY "driver files upload own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'driver-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "driver files update own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'driver-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "driver files read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'driver-files' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_role(auth.uid(),'admin')
    OR (storage.filename(name) LIKE 'vehicle%' AND EXISTS (SELECT 1 FROM public.drivers d WHERE d.user_id::text = (storage.foldername(name))[1] AND d.status='verified'))
  ));