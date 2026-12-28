# 出稼ぎウズラ（暗号通貨ロボ）
本システムは、暗号通貨（仮想通貨）のレートをリアルタイムで監視し、指定した条件で通知や自動売買を行う個人向けのトレード支援ツールです。ユーザーの取引効率と利便性を高めます。

##  主な機能

###  価格アラート機能
- 概要
  - 通知の条件を設定、一定時間レート情報をチェックし、条件に達した時にLINEに通知を行う
- 設定できる条件
  - 対象通貨
  - 目標価格
  - 価格が上回った場合 or 下回った場合
- その他
  - 選択した通貨に対して、最新のレート情報を表示する
<img width="843" alt="スクリーンショット 0007-05-21 14 20 45" src="https://github.com/user-attachments/assets/8a7cebe6-6bab-4f4c-aa26-4a550c1946ad" />


###  自動取引機能
- 使える方法は、次の3つのうち1つだけ。1つを有効にして保存すると、ほかの方法は無効になる

#### 定量トレード
- 概要
  - 売買条件を設定し、条件達成時に自動で注文する
- 設定できる条件
  - 買い注文
    - 有効化 or 無効化
    - 目標価格
    - 数量  
  - 売り注文
    - 有効化 or 無効化
    - 目標価格
    - 数量
  <img width="390" alt="スクリーンショット 0007-06-08 15 42 35" src="https://github.com/user-attachments/assets/cd21ac02-60a1-4a0c-bbbd-95ee36a7eed5" />



#### 可変トレード
- 概要
  - 基準価格から売買設定の割合率に達した時に自動で注文する。基準価格は売買成功した価格に都度更新される
- 設定できる条件
  - 有効化 or 無効化
  - 基準価格
  - 買い注文
    - 下落率
    - 数量率
  - 売り注文
    - 上昇率
    - 数量率
  <img width="387" alt="スクリーンショット 0007-06-08 15 41 43" src="https://github.com/user-attachments/assets/5bf569f3-5345-4578-8c20-18f9700858c6" />

#### ローソク足トレード
- 概要
  - 選んだ足の確定した直近20本の高値と安値から、買値（値幅の下から20%）と売値（上から20%）を計算し直しながら自動で注文する
  - 1回買ったら、売り切るまで次は買わない
  - 買ったときの支払額（手数料込み）を下回る価格では売らない。値下がりしても損切りはしない
  - すぐに約定しなかった分は取り消し、次回あらためて判断する
- 設定できる条件
  - 有効化 or 無効化
  - 対象通貨
  - ローソク足（1時間、4時間、1日、1週、1か月）
  - 1回の購入額
- 注意
  - 買った通貨が残ったまま、同じ通貨でほかの方法に切り替えると、その分も新しい方法で売られることがある




### 使い方ページ
- 概要
  - はじめかた、3つの自動取引の違い、お知らせの届き方、注意点をまとめたページ（`/guide`）

### 各種設定機能
- 概要
  - 自動売買とLINE通知に必要な設定を行うための画面
- 設定項目
  - LINE
    - LINEトークン
    - LINEユーザーID
  - X（売り注文が成功したことを投稿する。ローソク足トレードでは稼いだ額も載せる。初期状態は無効）
    - クライアントID、クライアントシークレット（OAuth 2.0）
    - Xの開発者画面では、アプリの種類を「Web App, Automated App or Bot」、権限を「Read and write」にし、コールバックURLに`http://127.0.0.1:3000/setting/x/callback`を登録する
    - 保存した後に「Xと連携する」を押し、投稿したいアカウントで許可する
  - GMO
    - APIキー
    - シークレットキー
<img width="829" alt="スクリーンショット 0007-05-21 14 20 00" src="https://github.com/user-attachments/assets/2e14f41c-aa7e-4988-aa4a-d9175247b6ca" />

---

##  使用技術

- Next.js（App Router）/ React / TypeScript
- MUI / React Hook Form
- Prisma / MySQL
- node-cron（自動売買・価格アラートのバッチ）

## 構成

- `src/app`: 画面。サーバー側でDBを読んで表示し、保存は各画面の`actions.ts`（Server Actions）で行う
- `src/components`, `src/feature`: 入力フォームなど、ブラウザで動く処理
- `src/server/data`: 画面からのDBアクセスの窓口。キーやトークンはここから外に出さない
- `src/server`: DBアクセス、GMO・LINEとの連携、売買の処理（画面とバッチで共用）
- `src/batch.ts`: バッチ。二重注文を防ぐため、Next.jsとは別のプロセスで1つだけ動かす

ログイン機能がないため、ローカル専用です。`localhost` 以外からのアクセスは拒否します。

## 開始手順

### 1. リポジトリをクローン

git clone https://github.com/aiba-22/cryptocurrency_robo.git

### 2. Docker コンテナのビルドと起動

docker compose up -d --build

バッチも同時に起動し、有効な売買設定があれば実際に注文します。画面だけを起動する場合は次のコマンドを使います。

docker compose up -d --build web

ソースを変更したときは、同じコマンドで作り直すと反映されます。変更をすぐ反映しながら開発する場合は次のコマンドを使います。

docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build web

自動売買だけを止める場合は次のコマンドを使います。

docker compose stop batch

### 3. アプリケーションへのアクセス

http://localhost:3000

## 開発

Node.js 20.9以上が必要です。

npm ci
npm run prisma:generate
npm run typecheck
npm run lint
npm test
