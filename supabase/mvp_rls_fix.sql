-- MVP用: RLSポリシーの一時的な緩和
-- 注意: 本番環境では使用しないでください!

-- profilesテーブル: 誰でも挿入・更新可能に
DROP POLICY IF EXISTS "Users can insert own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;

CREATE POLICY "Anyone can insert profiles (MVP only)"
  ON public.profiles FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update profiles (MVP only)"
  ON public.profiles FOR UPDATE
  USING (true);

-- weaponsテーブル: 誰でも挿入可能に
DROP POLICY IF EXISTS "Users can insert own weapons." ON public.weapons;

CREATE POLICY "Anyone can insert weapons (MVP only)"
  ON public.weapons FOR INSERT
  WITH CHECK (true);

-- 既存の閲覧ポリシーはそのまま維持
-- "Weapons are viewable by everyone." はそのまま
