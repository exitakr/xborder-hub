# メール配信の復旧手順

2027-01-01 時点の公開 DNS では、Resend 用レコードが 3 つとも
**ホスト名が空(= ドメイン直下)** で登録されていた。Resend と受信側のメール
サーバーは下表の名前を見に行くため、存在しない扱いになる。

| レコード | 現在の場所 | 正しいホスト名(Xserver の入力欄) |
|---|---|---|
| DKIM `p=MIGf...` | ドメイン直下 | `resend._domainkey` |
| SPF `v=spf1 include:amazonses.com ~all` | ドメイン直下 | `send` |
| DMARC `v=DMARC1; p=none;` | ドメイン直下 | `_dmarc` |

## 1. DNS を直す(Xserver → DNS レコード設定)

1. Resend → Domains → `xbordercareer.com` を開き、表示される値を正とする
   (ホスト名が上表と違えば Resend の表示を優先する)。
2. 上表の 3 つを正しいホスト名で追加する。`send` の **MX** も Resend の表示どおり追加する。
3. ドメイン直下の DKIM と DMARC を削除する。
4. ドメイン直下の SPF は、`contact@xbordercareer.com` などを Xserver から
   **送信**するなら Xserver 指定の SPF に置き換える。送信しないなら削除する。
5. Resend で Verify を押し、**Verified** になるまで次へ進まない。

## 2. Supabase → Authentication

- **Emails → SMTP Settings**: Enable custom SMTP を ON。
  Host `smtp.resend.com` / Port `465` / User `resend` / Password は Resend の API Key /
  Sender `noreply@xbordercareer.com`
- **Rate Limits**: カスタム SMTP の初期値は 1 時間 30 通。告知前に引き上げる。
  ログインはサーバー経由なので、全会員が Vercel の IP を共有して数えられる。
  Sign-ups and sign-ins の上限も余裕を持たせる。
- **URL Configuration**: Site URL を `https://www.xbordercareer.com`、
  Redirect URLs に `https://www.xbordercareer.com/**` を追加
- **Email Templates**: PRELAUNCH.md A の `token_hash` 形式に差し替える
  (別の端末でリンクを開くと失敗する問題の対策)

## 3. Vercel の環境変数

| 変数 | 値 |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://www.xbordercareer.com` |
| `RESEND_API_KEY` | Resend の API Key(Sensitive) |
| `RATE_LIMIT_SECRET` | `openssl rand -hex 32` の出力(Sensitive) |

## 4. ボット対策(推奨)

Supabase の URL と anon key は公開情報なので、攻撃者はこのサイトを通さず
Supabase Auth を直接叩ける。アプリ側のログイン制限はそこには効かない。
塞ぐには CAPTCHA が必要。**順番を間違えると全員ログインできなくなる。**

1. Cloudflare Turnstile でサイトを作成
2. Vercel に `NEXT_PUBLIC_TURNSTILE_SITE_KEY` を設定して再デプロイ
3. ログイン画面にウィジェットが出ることを確認
4. 最後に Supabase → Authentication → Attack Protection で Secret を設定して ON

## 5. 通知メール(任意)

Coffee Chat の申請・承認、返信、DM の通知は、これまで**メール送信自体が未実装**だった。
使う場合だけ設定する。未設定なら何も送られない。

1. Vercel に `NOTIFY_WEBHOOK_SECRET` と `SUPABASE_SERVICE_ROLE_KEY` を設定(どちらも Sensitive)。
   service role キーは全データに触れられるため `NEXT_PUBLIC_` を絶対に付けない。
2. Supabase → Database → Webhooks → Create:
   Table `notifications` / Events `Insert` / `POST https://www.xbordercareer.com/api/hooks/notification-email`
   / Timeout は最大値 / HTTP Header `x-webhook-secret` に 1 と同じ値
3. 会員はマイページのプライバシー設定から停止できる。

## 6. 確認

- Gmail で新規登録し、「メッセージのソースを表示」で SPF / DKIM / DMARC がすべて PASS
- PC で登録し、スマホでリンクを開いてもログインできる
- 届かないときは Resend → Emails にログがあるかを見る。
  無い → Supabase の SMTP 設定。ある → DNS か受信側の迷惑メール判定。
