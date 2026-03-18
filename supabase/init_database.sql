-- ============================================================
-- Legendary Armory AI - Database Initialization Script (Fixed)
-- ============================================================
-- このスクリプトは、Supabase SQL Editorで実行してください
-- 既存のテーブルを削除してクリーンな状態から構築します
-- ============================================================

-- ============================================================
-- 0. 既存テーブルの削除 (Clean Start)
-- ============================================================
-- 注意: 既存データがある場合は削除されます

-- 既存のトリガーを削除
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- トリガーとテーブルを安全に削除
DROP TABLE IF EXISTS public.likes CASCADE;
DROP TABLE IF EXISTS public.weapons CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- ============================================================
-- 1. テーブル作成 (Tables)
-- ============================================================

-- 1.1 profiles テーブル
-- auth.users と 1:1 で紐づくユーザー情報
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    avatar_url TEXT,
    level INTEGER DEFAULT 1 NOT NULL,
    exp INTEGER DEFAULT 0 NOT NULL,
    total_forges INTEGER DEFAULT 0 NOT NULL,
    is_premium BOOLEAN DEFAULT FALSE NOT NULL,
    boost_tickets INTEGER DEFAULT 0 NOT NULL,
    max_weapon_slots INTEGER DEFAULT 10 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 1.2 weapons テーブル
-- 生成された武器データ
CREATE TABLE public.weapons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    rank TEXT NOT NULL,
    element TEXT,
    atk INTEGER NOT NULL,
    description TEXT,
    image_url TEXT,
    original_image_url TEXT,
    is_boosted BOOLEAN DEFAULT FALSE NOT NULL,
    artisan_id TEXT,
    status TEXT DEFAULT 'active' NOT NULL,
    likes_count INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    retired_at TIMESTAMPTZ
);

-- 1.3 likes テーブル
-- いいね管理 (複合主キー)
CREATE TABLE public.likes (
    weapon_id UUID NOT NULL REFERENCES public.weapons(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    PRIMARY KEY (weapon_id, user_id)
);

-- ============================================================
-- 2. インデックス作成 (Indexes)
-- ============================================================

-- パフォーマンス最適化のためのインデックス
CREATE INDEX idx_weapons_user_id ON public.weapons(user_id);
CREATE INDEX idx_weapons_status ON public.weapons(status);
CREATE INDEX idx_weapons_created_at ON public.weapons(created_at DESC);
CREATE INDEX idx_weapons_likes_count ON public.weapons(likes_count DESC);
CREATE INDEX idx_likes_weapon_id ON public.likes(weapon_id);
CREATE INDEX idx_likes_user_id ON public.likes(user_id);

-- ============================================================
-- 3. Row Level Security (RLS) 有効化
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weapons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 4. RLS ポリシー設定 (Security Policies)
-- ============================================================

-- 4.1 profiles テーブルのポリシー

-- 全ユーザーが全プロフィールを閲覧可能
CREATE POLICY "profiles_select_policy" ON public.profiles
    FOR SELECT
    USING (true);

-- ユーザーは自分のプロフィールのみ更新可能
CREATE POLICY "profiles_update_policy" ON public.profiles
    FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- 4.2 weapons テーブルのポリシー

-- 全ユーザーが全武器を閲覧可能
CREATE POLICY "weapons_select_policy" ON public.weapons
    FOR SELECT
    USING (true);

-- 認証済みユーザーのみ武器を作成可能
CREATE POLICY "weapons_insert_policy" ON public.weapons
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ユーザーは自分の武器のみ更新可能
CREATE POLICY "weapons_update_policy" ON public.weapons
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ユーザーは自分の武器のみ削除可能
CREATE POLICY "weapons_delete_policy" ON public.weapons
    FOR DELETE
    USING (auth.uid() = user_id);

-- 4.3 likes テーブルのポリシー

-- 全ユーザーが全いいねを閲覧可能
CREATE POLICY "likes_select_policy" ON public.likes
    FOR SELECT
    USING (true);

-- 認証済みユーザーのみいいねを作成可能
CREATE POLICY "likes_insert_policy" ON public.likes
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ユーザーは自分のいいねのみ削除可能
CREATE POLICY "likes_delete_policy" ON public.likes
    FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================
-- 5. トリガー関数 (Trigger Functions)
-- ============================================================

-- 5.1 新規ユーザー作成時に自動的にプロフィールを作成
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, display_name, avatar_url)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'display_name', 'Adventurer'),
        COALESCE(NEW.raw_user_meta_data->>'avatar_url', '')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- トリガーの作成
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- 5.2 いいね数の自動更新
CREATE OR REPLACE FUNCTION public.update_weapon_likes_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.weapons
        SET likes_count = likes_count + 1
        WHERE id = NEW.weapon_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.weapons
        SET likes_count = GREATEST(0, likes_count - 1)
        WHERE id = OLD.weapon_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- トリガーの作成
CREATE TRIGGER on_like_changed
    AFTER INSERT OR DELETE ON public.likes
    FOR EACH ROW
    EXECUTE FUNCTION public.update_weapon_likes_count();

-- ============================================================
-- セットアップ完了
-- ============================================================
-- 次のステップ:
-- 1. Supabase Dashboard > Storage でバケット作成
--    - materials (Private)
--    - artifacts (Public)
-- 2. フロントエンドから接続テスト
-- ============================================================
