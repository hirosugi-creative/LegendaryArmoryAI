# Legendary Armory AI：データベース設計書 (Database Design Document)

## 1. 概要
Supabase (PostgreSQL) を使用したリレーショナルデータベース設計です。
全テーブルで **Row Level Security (RLS)** を有効化し、セキュリティを担保します。

## 2. テーブル設計 (Schema)

### 2.1 profiles (Users)
`auth.users` テーブルと 1:1 で紐づくユーザー情報テーブル。

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | uuid | PK, FK -> `auth.users.id` |
| `display_name` | text | |
| `avatar_url` | text | |
| `level` | int4 | default: 1 |
| `exp` | int4 | default: 0 |
| `total_forges` | int4 | default: 0 |
| `is_premium` | boolean | default: false |
| `boost_tickets` | int4 | default: 0 |
| `max_weapon_slots` | int4 | default: 10 |
| `created_at` | timestamptz | default: now() |

### 2.2 weapons
生成された武器データ。

| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | uuid | PK, default: gen_random_uuid() |
| `user_id` | uuid | FK -> `profiles.id` |
| `name` | text | |
| `type` | text | sword, axe, etc. |
| `rank` | text | F ~ Legend |
| `element` | text | |
| `atk` | int4 | |
| `description` | text | |
| `image_url` | text | |
| `original_image_url` | text | |
| `is_boosted` | boolean | |
| `artisan_id` | text | |
| `status` | text | active, retired, featured |
| `likes_count` | int4 | default: 0 (Triggerで自動更新推奨) |
| `created_at` | timestamptz | default: now() |
| `retired_at` | timestamptz | nullable |

### 2.3 likes
いいね管理。複合PK `(weapon_id, user_id)` でユニーク制約。

| Column | Type | Notes |
| :--- | :--- | :--- |
| `weapon_id` | uuid | PK, FK -> `weapons.id` |
| `user_id` | uuid | PK, FK -> `profiles.id` |
| `created_at` | timestamptz | default: now() |

## 3. RLS ポリシー (Security Policies)

*   **profiles**:
    *   `SELECT`: Public (誰でも見れる)
    *   `UPDATE`: Users can update own profile.
*   **weapons**:
    *   `SELECT`: Public
    *   `INSERT`: Authenticated users only (or allow only via Server-side functions)
    *   `UPDATE`: Users can update own weapons.
    *   `DELETE`: Users can delete own weapons (Logical delete preferred).

## 4. Storage Buckets
*   `materials`: 公開/非公開設定。ユーザーアップロード用。
*   `artifacts`: 公開設定。生成された武器画像の保存用。
