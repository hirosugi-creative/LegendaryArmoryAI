# Legendary Armory AI - Supabaseセットアップガイド

このガイドでは、Legendary Armory AIプロジェクトのSupabaseバックエンド環境を構築する手順を説明します。

## 前提条件

- [Supabaseアカウント](https://supabase.com/)が作成済みであること
- プロジェクトのSupabase URLとAnon Keyが`.env.local`に設定済みであること

## セットアップ手順

### 1. Supabaseプロジェクトの確認

1. [Supabase Dashboard](https://app.supabase.com/)にログイン
2. プロジェクト一覧から該当プロジェクトを選択
3. **Settings** > **API** で以下を確認:
   - `Project URL`: `.env.local`の`VITE_SUPABASE_URL`と一致するか
   - `anon public key`: `.env.local`の`VITE_SUPABASE_ANON_KEY`と一致するか

### 2. データベースの初期化

#### 2.1 SQLスクリプトの実行

1. Supabase Dashboard で **SQL Editor** を開く
2. 左サイドバーの **New query** をクリック
3. [`supabase/init_database.sql`](file:///C:/Users/杉野弘樹/マイドライブ/Obsidian%20Vault/20_Projects/LegendaryArmoryAI/supabase/init_database.sql) の内容を全てコピー
4. SQL Editorに貼り付け
5. **Run** ボタンをクリックして実行

#### 2.2 実行結果の確認

実行が成功すると、以下のメッセージが表示されます:

```
Success. No rows returned
```

エラーが発生した場合は、エラーメッセージを確認し、必要に応じて修正してください。

### 3. テーブル作成の確認

1. Supabase Dashboard で **Table Editor** を開く
2. 以下のテーブルが作成されていることを確認:
   - `profiles`
   - `weapons`
   - `likes`

### 4. Row Level Security (RLS) の確認

1. **Table Editor** で各テーブルを選択
2. 右上の **RLS** タブをクリック
3. 各テーブルで以下のポリシーが設定されていることを確認:

#### profiles テーブル
- `profiles_select_policy`: SELECT (全ユーザー)
- `profiles_update_policy`: UPDATE (本人のみ)

#### weapons テーブル
- `weapons_select_policy`: SELECT (全ユーザー)
- `weapons_insert_policy`: INSERT (認証済みユーザー)
- `weapons_update_policy`: UPDATE (本人のみ)
- `weapons_delete_policy`: DELETE (本人のみ)

#### likes テーブル
- `likes_select_policy`: SELECT (全ユーザー)
- `likes_insert_policy`: INSERT (認証済みユーザー)
- `likes_delete_policy`: DELETE (本人のみ)

### 5. ストレージバケットの作成

#### 5.1 materials バケット (素材画像)

1. Supabase Dashboard で **Storage** を開く
2. **New bucket** をクリック
3. 以下の設定で作成:
   - **Name**: `materials`
   - **Public bucket**: **OFF** (チェックを外す)
   - **File size limit**: `5242880` (5MB)
   - **Allowed MIME types**: `image/jpeg,image/png,image/webp`

#### 5.2 artifacts バケット (生成された武器画像)

1. **New bucket** をクリック
2. 以下の設定で作成:
   - **Name**: `artifacts`
   - **Public bucket**: **ON** (チェックを入れる)
   - **File size limit**: `10485760` (10MB)
   - **Allowed MIME types**: `image/jpeg,image/png,image/webp`

### 6. 認証設定の確認

1. Supabase Dashboard で **Authentication** > **Providers** を開く
2. 以下のプロバイダーが有効になっていることを確認:
   - **Email** (デフォルトで有効)
   - **Google** (必要に応じて設定)

### 7. 動作確認

#### 7.1 トリガー関数のテスト

1. **SQL Editor** で以下のクエリを実行:

```sql
-- テストユーザーの作成 (Supabase Authを使用)
-- Authentication > Users > Add user から手動で作成

-- profiles テーブルに自動的にレコードが作成されているか確認
SELECT * FROM public.profiles;
```

#### 7.2 フロントエンドからの接続テスト

プロジェクトディレクトリで以下を実行:

```bash
npm run dev
```

ブラウザのコンソールで以下を実行:

```javascript
// Supabase接続テスト
import { supabase } from './src/supabase';

const { data, error } = await supabase.from('profiles').select('*').limit(1);
console.log('Connection test:', { data, error });
```

エラーがなく、データが取得できれば接続成功です。

## トラブルシューティング

### エラー: "relation does not exist"

**原因**: テーブルが作成されていない  
**解決策**: SQLスクリプトを再実行してください

### エラー: "permission denied for table"

**原因**: RLSポリシーが正しく設定されていない  
**解決策**: RLSポリシーの設定を確認し、必要に応じて再設定してください

### エラー: "Missing Supabase environment variables"

**原因**: `.env.local`が正しく設定されていない  
**解決策**: `.env.local`ファイルを確認し、`VITE_SUPABASE_URL`と`VITE_SUPABASE_ANON_KEY`が設定されているか確認してください

## 次のステップ

データベースのセットアップが完了したら、以下の作業に進んでください:

1. **フロントエンド開発**: 鍛造画面、ギャラリー、ランキングUIの実装
2. **Edge Functions開発**: AI連携・武器生成ロジックの実装
3. **認証システム**: Google/匿名ログインの実装

## 参考リンク

- [Supabase Documentation](https://supabase.com/docs)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)
- [Storage Guide](https://supabase.com/docs/guides/storage)
