-- MVP用: profilesテーブルの外部キー制約を一時的に削除
-- 注意: 本番環境では使用しないでください!

-- 既存の外部キー制約を削除
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- テストユーザーのプロファイルを作成
INSERT INTO public.profiles (id, display_name, avatar_url, level, exp, total_forges, is_premium, boost_tickets, max_weapon_slots)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  '冒険者',
  '',
  1,
  0,
  0,
  false,
  0,
  10
)
ON CONFLICT (id) DO NOTHING;
