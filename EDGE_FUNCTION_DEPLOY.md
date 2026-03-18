# Edge Functionのデプロイ手順

## Supabase Dashboardからデプロイ

1. **Supabase Dashboard**を開く
   - https://supabase.com/dashboard

2. **Edge Functionsページに移動**
   - 左サイドバー → 「Edge Functions」

3. **新しいFunctionを作成**
   - 「Create a new function」をクリック
   - Function name: `generate-weapon`
   - 「Create function」をクリック

4. **コードを貼り付け**
   - エディタが開くので、以下のファイルの内容をコピー&ペースト
   - ファイル: `supabase/functions/generate-weapon/index.ts`

5. **デプロイ**
   - 「Deploy」ボタンをクリック

## 完了!

これでEdge Functionがデプロイされます。

次にフロントエンドのUIを完成させます。
