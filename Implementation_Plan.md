# 実装計画書 - Legendary Armory AI (Supabase版)

## ゴール (Goal Description)
React と **Supabase** を使用して「Legendary Armory AI」を開発します。
Firebase から移行し、PostgreSQL と Edge Functions を活用する構成とします。

## ユーザー確認事項 (User Review Required)
> [!IMPORTANT]
> **APIキーのセキュリティ**:
> *   **フロントエンド**: `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` は公開しても安全です。
> *   **バックエンド (Edge Functions)**: `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `STRIPE_SECRET_KEY` は、Supabase Vault / Secrets に安全に保存する必要があります。

## 変更内容 (Proposed Changes)

### Phase 1: プロジェクト初期化 & 環境構築
*   **クリーンアップ**: Firebase設定の削除。
*   **インストール**: `@supabase/supabase-js`.
*   **環境変数**: `.env.local` をSupabaseのキーで更新。

### Phase 2: Supabaseセットアップ (Dashboard)
*   プロジェクト作成。
*   **データベース**: SQLスクリプトを実行し、テーブル作成 (`profiles`, `weapons`, `likes`)。
*   **認証 (Auth)**: Googleログインと匿名ログイン (Anonymous) を有効化。
*   **ストレージ**: バケット作成 (`materials`, `artifacts`)。
*   **セキュリティ (RLS)**: アクセスポリシーの適用。

### Phase 3: バックエンド & AI (Edge Functions)
*   Supabase CLI の初期化 (`npm i -D supabase`)。
*   Edge Functions (Deno) の開発:
    *   `analyze-material`: 画像鑑定 (Gemini Vision)
    *   `forge-weapon`: 武器生成 (Imagen/Gemini)
*   CLI経由での環境変数 (Secrets) 設定。

### Phase 4: フロントエンド開発
*   **クライアント接続**: `supabaseClient` の初期化。
*   **認証**: ログイン機能の実装 (Supabase Auth UI またはカスタム)。
*   **機能実装**: 鍛造、武器庫、ランキング画面の実装。

### Phase 5: 収益化 (Monetization)
*   Edge Functions 経由での Stripe 連携。

## 検証計画 (Verification Plan)
*   **DB検証**: テーブルが作成され、RLSによって不正アクセスが防げているか確認。
*   **Edge Functions検証**: `curl` や Postman を使い、Anon Key で関数を呼び出せるかテスト。
*   **認証検証**: `auth.users` にユーザーが作成された際、トリガーによって `public.profiles` が自動作成されるか確認。
