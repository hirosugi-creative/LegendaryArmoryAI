# Legendary Armory AI：技術設計書 (Technical Design Document)

## 1. システムアーキテクチャ (System Architecture)

本アプリケーションは、**Supabase** をBaaS (Backend as a Service) として採用します。
RDB (PostgreSQL) の堅牢性と、Edge Functionsによる低レイテンシな処理を活用します。

### 1.1 構成図 (Overview)
*   **Client**: Web Browser (Mobile First Design)
*   **Frontend**: React (Vite), Tailwind CSS
*   **Backend / BaaS**: Supabase
    *   Authentication: ユーザー認証 (Google, Anonymous)
    *   Database: PostgreSQL (データ管理)
    *   Storage: 画像保存
    *   Edge Functions: 重い処理、機密情報の取り扱い（AI生成、決済）
*   **AI Service**: Google Gemini API (via Edge Functions)
*   **Payment**: Stripe (via Edge Functions)

## 2. フロントエンド設計 (Frontend Design)

### 2.1 技術選定
*   **Framework**: React 19 (予定) / Vite
*   **Language**: TypeScript
*   **State Management**: React Context API + Hooks
*   **UI Library**: Tailwind CSS + ShadcnUI
*   **Client Library**: `@supabase/supabase-js`

### 2.2 ディレクトリ構成案
```
src/
  ├── components/
  ├── hooks/           # useAuth, useWeapons...
  ├── pages/
  ├── services/        # supabase.ts (Client initialization)
  ├── types/           # Database Generated Types (Supabase CLI)
  └── utils/
```

## 3. バックエンド設計 (Backend Design)

### 3.1 Supabase Edge Functions (Deno)
TypeScriptで記述し、Denoランタイムで動作します。

1.  **`analyze-material`**
    *   入力: 画像データ (Storage Path)
    *   処理: Gemini 2.5 Flash に画像を送り、「何の武器になりそうか」を鑑定。
2.  **`forge-weapon`**
    *   入力: 画像Path, 職人ID, 武器種, ブースト有無
    *   処理:
        *   チケット消費チェック（DBトランザクション / RPC）
        *   Gemini/Imagen で武器生成
        *   DBへの保存
3.  **`stripe-webhook`**
    *   Stripeイベントのハンドリング。

## 4. データベース設計方針
*   **Row Level Security (RLS)**: 必須。フロントエンドからの直接アクセスを制御します。
*   **Trigger functions**: `auth.users` 作成時に `public.profiles` を自動作成するトリガーなどを設定します。

## 5. 課金システム (Payment Flow)
*   Stripe Checkoutを利用。
*   Stripeの顧客IDとSupabaseのUUIDの紐付けテーブルを用意管理します。
