-- MVP用: RLSポリシーの完全な設定
-- 注意: 本番環境では使用しないでください!

-- profilesテーブル: 全操作を許可
DROP POLICY IF EXISTS "Anyone can select profiles (MVP only)" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can insert profiles (MVP only)" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can update profiles (MVP only)" ON public.profiles;

CREATE POLICY "Anyone can select profiles (MVP only)"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert profiles (MVP only)"
  ON public.profiles FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update profiles (MVP only)"
  ON public.profiles FOR UPDATE
  USING (true);

-- weaponsテーブル: 全操作を許可
DROP POLICY IF EXISTS "Anyone can select weapons (MVP only)" ON public.weapons;
DROP POLICY IF EXISTS "Anyone can insert weapons (MVP only)" ON public.weapons;
DROP POLICY IF EXISTS "Anyone can update weapons (MVP only)" ON public.weapons;

CREATE POLICY "Anyone can select weapons (MVP only)"
  ON public.weapons FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert weapons (MVP only)"
  ON public.weapons FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update weapons (MVP only)"
  ON public.weapons FOR UPDATE
  USING (true);
