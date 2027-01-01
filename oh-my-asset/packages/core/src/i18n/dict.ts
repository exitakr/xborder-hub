/**
 * Locale dictionary. Japan and Singapore are the launch markets, so ja + en are
 * both first-class; en is the fallback for every other market.
 *
 * Keys are flat and explicit so a missing translation is a type error, not a
 * silent fallback to a key name at runtime.
 */
export const LOCALES = ["ja", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ja";

export function isLocale(v: string | undefined): v is Locale {
  return v === "ja" || v === "en";
}

const ja = {
  // --- navigation ---
  // Nav labels are deliberately shorter than the page headings they lead to
  // (pfTitle / mkTitle / myTitle). Spelled out in full, the Japanese set is
  // ~23 characters and cannot share a row with the wordmark on a phone.
  navPortfolio: "資産",
  navMarket: "さがす",
  navMypage: "マイページ",
  navAdmin: "管理",
  navLogin: "ログイン",
  navLogout: "ログアウト",
  navSignup: "はじめる",
  themeToggle: "表示テーマを切り替え",
  themeLabel: "表示テーマ",
  themeLight: "ライト",
  themeDark: "ダーク",

  // --- landing ---
  landingHeadline: "手持ちのコレクションを、ひと目で。",
  landingSub:
    "カード・時計・バッグ・スニーカー。買った値段と現在の推定市場価値を並べて記録できます。値上がりや収益を約束するものではありません。",
  landingCta: "無料ではじめる",
  landingLogin: "ログイン",
  landingF1Title: "ひと画面で全部わかる",
  landingF1Body: "カテゴリをまたいだ合計評価額と増減を、開いた瞬間に表示します。",
  landingF2Title: "売買をチャートに重ねる",
  landingF2Body: "買った日・売った日が価格推移の上にマークされ、判断の履歴が残ります。",
  landingF3Title: "出どころのわかる価格",
  landingF3Body: "価格には必ず参照元と取得日時が付きます。推測値は「データ不足」と表示します。",
  landingShotPortfolio: "評価額合計",
  landingShotPicker: "エルメス ケリー25",
  landingShotItem: "楽天市場・2026年8月11日 取得",
  landingShotNote: "実際の画面。表示している銘柄と数値は説明用の構成です。",
  landingSeeTitle: "登録すると、こう見えます",
  landingSeeBody:
    "合計評価額と推移がひとつの画面にまとまります。そのままスクリーンショットして共有できます。",
  landingPickTitle: "名前を打つだけ",
  landingPickBody:
    "入力すると、画像と現在価格つきの候補が出ます。カードは絵柄で見分けられるので、同名の別バージョンを選び間違えません。",
  landingTradeTitle: "売買が推移の上に残る",
  landingTradeBody:
    "買った日と売った日が価格チャートに重なります。いくらで入っていくらで出たかが、あとから一目でわかります。",
  landingPriceTitle: "価格の出どころ",
  landingPriceBody:
    "カードは Scryfall と Pokémon TCG API、日本の相場は楽天市場、海外は eBay から取得しています。銘柄ごとに出典と取得日時を表示し、根拠が足りないときは数字を出しません。",
  landingStatItems: "登録できる銘柄",
  landingStatTracked: "利用者が記録中の点数",
  landingStatSources: "価格データ提供元",
  landingPlanTitle: "無料でどこまで使えるか",
  landingPlanBody:
    "{max}件まで無料です。価格・グラフ・出典表示に制限はありません。それ以上登録したい場合のみ、買い切り{price}で無制限になります。",

  // --- auth ---
  authEmail: "メールアドレス",
  authPassword: "パスワード",
  authSignIn: "ログイン",
  authSignUp: "アカウント作成",
  authGoogle: "Google で続ける",
  authMagic: "メールでログインリンクを受け取る",
  authMagicSent: "ログインリンクを送信しました。メールをご確認ください。",
  authToSignUp: "アカウントをお持ちでない方",
  authToSignIn: "すでにアカウントをお持ちの方",
  authDisplayName: "表示名",
  authPasswordHint: "8文字以上",
  authErrGeneric: "アカウントを作成できませんでした。時間をおいて再度お試しください。",
  authErrRate:
    "確認メールの送信回数が上限に達しました。しばらく時間をおいてから、もう一度お試しください。",
  authErrWeakPassword: "パスワードは8文字以上で、推測されにくいものにしてください。",
  authErrEmail: "このメールアドレスは使用できません。入力内容をご確認ください。",
  authErrInvalidLogin: "メールアドレスまたはパスワードが正しくありません。",
  authErrNotConfirmed:
    "メールアドレスの確認が完了していません。確認メールのリンクを開いてください。",
  authErrLinkExpired:
    "確認リンクの有効期限が切れているか、すでに使用済みです。下記から再送できます。",
  authConfirmTitle: "確認メールを送信しました",
  authConfirmBody:
    "{email} 宛にメールを送信しました。本文のリンクを開くと登録が完了し、そのままログインした状態で始められます。",
  authConfirmSpam: "数分待っても届かない場合は、迷惑メールフォルダをご確認ください。",
  authResend: "確認メールを再送する",
  authResent: "再送しました。メールをご確認ください。",
  authBackToLogin: "ログイン画面へ",
  authForgot: "パスワードをお忘れですか？",
  authResetTitle: "パスワードの再設定",
  authResetLead:
    "登録済みのメールアドレスを入力してください。再設定用のリンクをお送りします。",
  authResetSend: "再設定リンクを送る",
  authResetSent:
    "入力されたアドレスにアカウントがある場合、再設定リンクを送信しました。メールをご確認ください。",
  authNewPassword: "新しいパスワード",
  authNewPasswordSave: "パスワードを変更する",
  authPasswordChanged: "パスワードを変更しました。",



  // --- collector levels ---
  lvName1: "ビギナー",
  lvName2: "コレクター",
  lvName3: "目利き",
  lvName4: "愛好家",
  lvName5: "収集家",
  lvName6: "鑑定士",
  lvName7: "名匠",
  lvName8: "大収集家",
  lvName9: "館長",
  lvName10: "伝説",
  lvLabel: "レベル",
  lvTitle: "コレクターレベル",
  lvLead:
    "登録した点数、または評価額の合計に応じてレベルが上がります。到達したレベルは下がりません。",
  lvNext: "次のレベルまで",
  lvNextItems: "あと{n}点",
  lvNextValue: "あと{amount}",
  lvOr: "または",
  lvMax: "最高レベルに到達しました。",
  lvViaItems: "登録点数で到達",
  lvViaValue: "評価額で到達",
  lvHowTitle: "レベルの決まり方",
  lvHowBody:
    "レベルは「登録した点数」と「評価額の合計」の2つで判定し、高い方を採用します。カードを数多く集める方も、少数の時計やバッグを持つ方も、それぞれの集め方で上がります。",
  lvHowNeverDown:
    "一度到達したレベルは下がりません。売却してもレベルは維持されます。売却の記録を残していただきたいためです。",
  lvHowValueNote:
    "評価額は円換算で判定します。価格が取得できていない銘柄は0円として扱います。",
  lvTableLevel: "レベル",
  lvTableName: "称号",
  lvTableItems: "登録点数",
  lvTableValue: "評価額合計",
  lvSee: "レベルについて",
  // --- portfolio ---
  pfTitle: "ポートフォリオ",
  pfTotalValue: "評価額合計",
  pfValueChart: "評価額の推移",
  pfValueChartEmpty:
    "価格履歴を蓄積中です。1日1回の自動更新で1点ずつ記録され、数日で推移として表示されます。",
  // --- contact ---
  dsTitle: "価格データについて",
  dsLead:
    "このアプリが表示する価格が、どこから来て、どう計算され、どんなときに表示されないかをすべて記載します。",
  dsSourcesTitle: "利用しているデータソース",
  dsMethodTitle: "価格の決め方",
  dsMethodBody:
    "まず検索対象を絞ります。カテゴリごとに出品先のカテゴリ（例：車なら「Cars & Trucks」）を指定し、ミニカー・エンブレム・パーツなどの付属品を除外語で外し、銘柄ごとの下限価格を検索条件そのものに含めます。" +
    "そのうえで、残った出品の上下10%を除いた中央値を採用します。価格帯（下限・上限）を指定できた銘柄は3件以上、指定できない銘柄は5件以上の出品がある場合にのみ価格を出します。" +
    "四分位範囲が中央値を超えるほど価格がばらついているときは、ひとつの商品の相場とみなせないため価格を表示しません。" +
    "それでも下限価格を下回った結果、および前日比で8割以上下落した結果は、別の商品を拾ったものとみなして破棄します。",
  dsLimitsTitle: "限界と、正直に言えること",
  dsLimitsBody:
    "eBay と楽天市場から取得しているのは出品価格であり、実際に売れた価格ではありません。実売価格を無料で提供する公開 API は、時計・バッグ・スニーカーには存在しません。そのため利用者が登録した売却実績を併記し、3人以上の投稿が集まった銘柄でのみ公開しています。",
  dsHistoryTitle: "価格履歴の作り方",
  dsHistoryBody:
    "1日1回の自動更新で1点ずつ記録します。過去の相場をさかのぼって購入することはできないため、登録直後の銘柄はグラフが短くなります。Pokémon TCG API のみ、過去平均から数週間分をさかのぼって記録できます。",
  dsImagesTitle: "画像について",
  dsImagesBody:
    "カード画像は Scryfall と Pokémon TCG API が配信しているものです。時計・バッグ・スニーカー・車は、出品者の撮影した写真を再配布しないため、画像を表示していません。",

  ctTitle: "お問い合わせ",
  ctLead: "ご質問・不具合のご報告はこちらから。内容は運営に直接届きます。",
  ctSubject: "件名",
  ctBody: "お問い合わせ内容",
  ctSubmit: "送信する",
  ctSent: "送信しました。お問い合わせありがとうございます。",
  ctErrEmail: "メールアドレスの形式が正しくありません。",
  ctErrRate:
    "短時間に複数回送信されています。しばらく時間をおいてから再度お試しください。",
  ctPrivacy:
    "ご記入いただいた内容とメールアドレスは、お問い合わせへの対応にのみ使用します。",

  pfRange1w: "1週間",
  pfRange1m: "1ヶ月",
  pfRangeYtd: "年初来",
  pfRangeAll: "全期間",
  pfUnrealized: "評価損益",
  pfCost: "取得額合計",
  pfRealized: "実現損益",
  pfBreakdown: "カテゴリ構成",
  pfHoldings: "保有一覧",
  pfEmptyTitle: "まだ登録がありません",
  pfEmptyBody: "銘柄をさがして、買った記録を1件追加すると評価額が出ます。",
  pfEmptyCta: "銘柄をさがす",
  pfQty: "保有数",
  pfAvgCost: "平均取得",
  pfValue: "評価額",
  pfPl: "損益",
  pfExcluded: "価格データがない銘柄は合計に含めていません。",
  pfPartialCoverage: "保有{total}件のうち{priced}件の価格をもとに算出しています。",
  pfViewList: "リスト",
  pfViewGrid: "画像",
  pfViewLabel: "表示形式",
  pfNotesLabel: "この数値について",
  pfNotesShort: "算出の前提",



  // --- market ---
  mkTitle: "銘柄をさがす",
  mkSearch: "銘柄名・型番で検索",
  mkAll: "すべて",
  mkNoResults: "該当する銘柄がありません。",

  // --- add-your-own item ---
  mkAddOwn: "自分でアイテムを追加",
  mkAddOwnTitle: "アイテムを追加",
  mkAddOwnLead:
    "一覧にない銘柄は、ここから追加できます。市場価格が取得できるものは自動で表示され、取得できない場合は自分で評価額を登録できます。",
  mkAddOwnErrName: "名称を入力してください。",
  mkAddOwnErrModel:
    "ブランド名だけでは価格を取得できません。モデル名まで入力してください（例：「シャネル」ではなく「シャネル 19」、「ロレックス」ではなく「ロレックス サブマリーナ 126610LN」）。ブランド名だけで検索すると、そのブランドの全商品の平均になり、どの商品の価格でもない数値になります。",
  mkCategory: "カテゴリ",
  mkAddOwnName: "名称",
  mkAddOwnNameHint:
    "モデル名やサイズまで入れてください（例:「バッグ」ではなく「ボッテガヴェネタ カセット」）。ブランド名だけだと、そのブランドの全商品が混ざり価格が出せません。",
  mkAddOwnPickExisting: "似た銘柄が登録済みです。こちらを使うと価格が取得できます:",
  mkAddOwnPickModel:
    "モデル名を選ぶと、検証済みの検索条件で価格を取得します。タップで入力されます:",
  mkAddOwnDetail: "詳細（任意）",
  mkAddOwnDetailPlaceholder: "例: レザー、カラー、サイズなど",
  mkAddOwnIdentifier: "型番・リファレンス（任意）",
  mkAddOwnNote:
    "追加すると同時にあなたの保有リストに加わります。市場価格は次回の自動更新（1日1回）で反映されます。",
  mkAddOwnSubmit: "追加して保有に加える",
  mkAdd: "保有に追加",
  mkAdded: "保有中",
  mkUpdated: "更新",
  mkNoPrice: "データ不足",

  // --- item detail ---
  itChart: "価格推移",
  itNoChart: "価格履歴がまだありません。取得できしだい表示されます。",
  itRecordBuy: "購入を記録",
  itRecordSell: "売却を記録",
  itTransactions: "取引履歴",
  itNoTransactions: "取引の記録がありません。",
  itSource: "出典",
  itUpdatedAt: "最終更新",
  itConfidence: "データ信頼度",
  itLowConfidenceWarn:
    "この銘柄は参照できた出品件数が少ない、または出品ごとの価格差が大きく、実際の売買価格と大きく異なる場合があります。",
  itNoPriceWhy:
    "検索結果の価格差が大きすぎるか、件数が足りないため、価格を表示していません。" +
    "ブランド名だけで登録した銘柄では、別カテゴリの商品が混ざり、どの商品の価格でもない数値になるためです。" +
    "型番や品名を具体的にすると精度が上がります。",
  itNoPriceOwnCta: "自分で評価額を入力する",
  itPhoto: "写真",
  itPhotoAdd: "写真を追加",
  itPhotoReplace: "写真を変更",
  itMarkerBuy: "購入",
  itMarkerSell: "売却",
  itVisitorLead:
    "無料で登録すると、この銘柄を保有資産として記録し、価格の推移を追えます。",

  // --- community-reported prices ---
  cmTitle: "みんなの取引実績",
  cmLead: "利用者が実際に売買した価格として登録したものの中央値です。購入・売却のどちらも登録できます。",
  cmContributors: "投稿者数",
  cmReports: "投稿件数",
  cmMarker: "売却実績",
  cmNone: "まだ公開できる取引実績がありません。3人以上の投稿が集まると表示されます。",
  cmWhyThreshold: "1人や2人の投稿は相場ではなく個別の事例のため、公開していません。",
  cmAsking: "出品価格",
  cmRealised: "売却実績",
  cmReport: "取引実績を登録",
  cmReportTitle: "あなたの取引を登録",
  cmReportLead:
    "実際に売買した価格を登録すると、同じ銘柄を持つ人の参考になります。個々の投稿が他の人に見えることはありません。",
  cmKind: "種別",
  cmKindSold: "売却した",
  cmKindBought: "購入した",
  cmVenue: "取引した場所",
  cmVenueMercari: "メルカリ",
  cmVenueYahoo: "ヤフオク",
  cmVenueStore: "店舗・買取",
  cmVenueOther: "その他",
  cmCondition: "状態",
  cmConditionNew: "新品・未使用",
  cmConditionUsed: "中古",
  cmConditionGraded: "鑑定済み",
  cmSubmit: "登録する",
  cmSubmitted: "登録しました。ありがとうございます。",
  cmPrivacyNote:
    "登録内容は集計にのみ使われ、個別の金額や日付が他の利用者に表示されることはありません。",
  cmMyReports: "登録した売却実績",
  cmStatsReports: "登録件数",
  cmStatsItems: "登録した銘柄数",
  cmStatsUnlocked: "相場公開に貢献した銘柄数",
  cmStatsLead: "あなたの投稿は、同じ銘柄を見ている人の判断材料になっています。",
  cmDelete: "削除",

  // --- self-reported valuation ---
  srTitle: "自分で登録した評価額",
  srLead:
    "自動取得できない銘柄は、買取査定や販売店の相場など、ご自身が確認した金額を登録できます。任意です。",
  srAdd: "評価額を登録",
  srEdit: "評価額を変更",
  srPrice: "評価額",
  srSource: "情報源",
  srSourcePlaceholder: "例: ◯◯買取 査定額、店頭表示価格",
  srSourceHelp: "どこで確認した金額かを書いてください。あとで見返すときの判断材料になります。",
  srAsOf: "その金額を確認した日",
  srSave: "保存",
  srRemove: "登録を削除",
  srRemoveConfirm: "この評価額を削除しますか？",
  srErrSource: "情報源を入力してください。",
  srBadge: "自己申告",
  srSaved: "保存しました。",
  srAsOfShort: "評価日",
  srUsedFor: "この銘柄の評価額は自己申告値です",
  // {asOf} / {source} / {count} are substituted by `fill()`. Kept as plain
  // strings so the dictionary stays one flat, type-checked shape.
  srNote: "{asOf} 時点・出典: {source}",
  srPrivate: "登録した金額はあなたのポートフォリオにのみ反映され、他の利用者には表示されません。",
  srPortfolioNotice:
    "合計評価額のうち {count} 件は、あなたが登録した自己申告値を使っています。" +
    "登録時点の情報に基づくため、現在の市場価格をそのまま反映しているとは限りません。",
  itAddToHoldings: "保有に追加",
  itRemoveHolding: "保有から削除",

  // --- transaction form ---
  txType: "種別",
  txBuy: "購入",
  txSell: "売却",
  txDate: "日付",
  txQty: "数量",
  txUnitPrice: "1点あたりの単価",
  txSave: "保存",
  txCancel: "キャンセル",
  txDelete: "削除",
  txEdit: "編集",
  txDeleteConfirm: "この取引を削除しますか？",
  txErrFuture: "未来の日付は登録できません。",
  txErrQty: "数量は1以上の整数で入力してください。",
  txErrPrice: "単価は0より大きい数値で入力してください。",
  txErrOversell: "売却数量が保有数を超えています。",
  txErrGeneric: "保存できませんでした。時間をおいて再度お試しください。",

  // --- mypage ---
  // --- plans & billing ---
  planTitle: "プラン",
  planLead: "登録できる銘柄数が変わります。価格・グラフ・出典はどのプランでも同じです。",
  planCurrent: "現在のプラン",
  planFree: "無料プラン",
  planUnlimited: "無制限プラン",
  planRegistered: "登録数",
  planUnitItems: "件",
  planUpgradeTitle: "無制限プラン",
  planPriceMonthly: "¥500",
  planPriceYearly: "¥5,000",
  planPerMonth: "／月",
  planPerYear: "／年",
  planYearlySave: "2ヶ月分お得",
  planPickMonthly: "月額で申し込む",
  planPickYearly: "年額で申し込む",
  planManage: "支払い方法・解約",
  planManageLead:
    "お支払い方法の変更、領収書のダウンロード、解約はすべてこちらから行えます。",
  planRenews: "次回更新日",
  planEndsOn: "ご利用期限",
  planCanceledNotice:
    "解約済みです。{date} までは引き続きご利用いただけます。その後は無料プランに戻ります。",
  planPastDue:
    "お支払いの確認が取れていません。カード情報をご確認ください。{date} までは引き続きご利用いただけます。",
  /*
   * 特定商取引法（令和4年改正）が定期購入について最終確認画面での明示を
   * 義務づけている事項。省略すると取消権の対象になります。
   */
  planSubTermsTitle: "お申し込み内容の確認",
  planSubTerms1: "自動更新の継続課金です。解約されるまで自動的に更新されます。",
  planSubTerms2: "更新のタイミング：月額プランは毎月、年額プランは毎年、同日に更新されます。",
  planSubTerms3:
    "解約はいつでも可能です。「支払い方法・解約」からお手続きいただくと、その期間の終了日まで有料機能をご利用いただけます。",
  planSubTerms4:
    "お支払いは申し込み時および各更新日に、ご登録のクレジットカードから決済されます。",
  planSubTerms5: "提供開始時期：決済完了後ただちにご利用いただけます。",
  planSubTerms6:
    "デジタルサービスの性質上、決済後の返金は原則としてお受けできません（法令上必要な場合を除く）。",
  planPrice: "¥100",
  planPriceNote: "買い切り・月額なし",
  planBenefit1: "銘柄の登録数が無制限",
  planBenefit2: "追加費用なし。一度のお支払いのみ",
  planBenefit3: "価格・グラフ・出典表示は無料プランと同じ",
  planUpgrade: "アップグレード",
  planComingSoon: "決済は準備中です",
  planComingSoonBody:
    "現在プランを購入いただくことはできません。上限に達した場合はお問い合わせください。",
  planActive: "ご利用中",
  planFullTitle: "無料プランの上限に達しました",
  planFullBody:
    "無料プランでは{max}件まで登録できます。これ以上追加するには無制限プランへ変更してください。",
  planWhyTitle: "なぜ登録数で区切るのか",
  planWhyBody:
    "価格やグラフを有料にすると、無料プランをわざと悪くする動機が生まれます。数字の正確さがこのアプリの価値なので、機能ではなく規模で区切っています。",
  planNearLimit: "残り{left}件で上限です。",
  planContact: "お問い合わせ",
  planBuyCta: "{price}で無制限にする",
  planPayNote: "決済はStripeの画面で行われます。カード番号を当サービスが受け取ることはありません。",
  planPaidTitle: "お支払いありがとうございます",
  planPaidBody:
    "反映まで数秒かかる場合があります。表示が変わらない場合はページを再読み込みしてください。",
  planPayError: "決済画面を開けませんでした。時間をおいて再度お試しください。",

  myTitle: "マイページ",
  myDisplayName: "表示名",
  myCurrency: "表示通貨",
  myLanguage: "言語",
  mySave: "保存する",
  mySaved: "保存しました。",
  myStats: "統計",
  myRealizedTotal: "実現損益（累計）",
  myItemCount: "保有銘柄数",
  myDanger: "アカウントの削除",
  myDangerBody:
    "保有・取引・アップロードした画像をすべて削除します。この操作は取り消せません。",
  myDeleteAccount: "アカウントを削除する",
  myDeleteConfirm: "削除するには DELETE と入力してください。",

  // --- admin ---
  adTitle: "価格キュレーション",
  adBody: "eBay で自動取得できないカテゴリの価格を手動で登録します。",
  adItem: "銘柄",
  adPrice: "価格",
  adSourceUrl: "参照元 URL",
  adSave: "登録",
  adDupTitle: "表記ゆれ・重複アイテム",
  adDupLead:
    "名称の大文字小文字・スペース・記号を無視すると同じになるアイテムです。統合すると保有者数と取引実績がひとつにまとまり、3人以上の投稿が必要な売却実績が公開されるようになります。統合は取り消せません。",
  adDupNone: "重複の候補はありません。",
  adDupKeep: "残す",
  adDupUnapproved: "未承認",
  adDupMerge: "統合",
  adDupRename: "名称を統一",
  adDeleteUser: "削除",
  adDeleteUserWarn:
    "このユーザーと、保有・取引・写真・評価額のすべてを削除します。取り消せません。確認のためメールアドレスを入力してください。",
  adDeleteUserConfirm: "確認のためメールアドレスを入力",
  adDeleteUserReason: "削除理由（監査ログに記録されます）",
  adCancel: "キャンセル",
  adAuditTitle2: "管理操作の記録",
  adAuditLead2:
    "取り消せない操作を、実行者とともに記録しています。「誰がいつ削除したか」は、規制当局・買い手・本人のいずれからも問われ得る情報です。",
  adAuditNone: "記録はありません。",
  adAuditAction: "操作",
  adAuditActor: "実行者",
  adAuditSubject: "対象",
  adAuditDetail: "詳細",
  adAuditWhen: "日時",
  adRevenueTitle: "売上（月次）",
  adRevenueNone: "まだ売上の記録がありません。",
  adRevMonth: "月",
  adRevCharges: "件数",
  adRevGross: "総額",
  adRevFees: "決済手数料",
  adRevNet: "純額",
  adHistoryTitle: "指標の推移",
  adHistoryLead:
    "1日1回、自動更新と同時に記録しています。MAUや継続率は時系列でしか示せないため、記録を始めた日より前には遡れません。",
  adHistDays: "記録日数",
  adHistMau: "MAU（30日）",
  adHistPaying: "有料会員",
  adHistMrr: "MRR",
  adAuditTitle: "価格の根拠",
  adAuditLead:
    "自動取得が判断できなかった銘柄です。検索リンクを開くと、中央値の計算対象になった出品そのものを確認できます。",
  adAuditEmpty: "確認が必要な銘柄はありません。",
  adAuditNoRecord: "この銘柄はまだ自動取得が実行されていません。",
  adAuditOpenSearch: "同じ検索を開く",
  adAuditQuery: "送信した検索語",
  adAuditExcluded: "除外語",
  adAuditCategoryId: "カテゴリID",
  adAuditFloor: "下限価格",
  adAuditCeiling: "上限価格",
  adAuditReason: "判定理由",
  adAuditReasonOk: "価格を採用",
  adAuditReasonNoKey: "APIキー未設定",
  adAuditReasonHttp: "API通信エラー",
  adAuditReasonEmpty: "検索結果が0件",
  adAuditReasonTooFew: "出品件数が不足",
  adAuditReasonTooSpread: "価格のばらつきが大きすぎる",
  adAuditReturned: "取得件数",
  adAuditUsed: "採用件数",
  adAuditSample: "中央値の母数",
  adAuditSpread: "ばらつき",
  adAuditRange: "価格帯",
  adAuditMedian: "中央値",
  adAuditPrevious: "前回価格",
  adAuditHolders: "人が保有",
  adAuditPublished: "公開",
  adAuditBelowFloor: "下限割れで棄却",
  adAuditAboveCeiling: "上限超えで棄却",
  adAuditCollapsed: "急落で棄却",
  adAuditNoResult: "該当なし",
  adAuditApiUrl: "API リクエスト",
  adForbidden: "この画面にアクセスする権限がありません。",

  // --- admin dashboard ---
  adDashTitle: "管理ダッシュボード",
  adDashLead: "利用状況・データ品質・お問い合わせをまとめて確認できます。",
  adKpiPlans: "課金",
  adKpiPaid: "有料会員",
  adKpiPaid30: "新規有料（30日）",
  adKpiAtLimit: "上限到達",
  adKpiNearLimit: "上限間近",
  adKpiConversion: "有料転換率",
  adPortfolios: "会員とポートフォリオ",
  adTracked: "評価額(JPY)",
  adCost: "取得額(JPY)",
  adCategories: "カテゴリ",
  adConfirmed: "確認済",
  adPlanCol: "プラン",
  adTopItems: "登録の多い銘柄",
  adHolders: "保有者数",
  adExport: "CSVダウンロード",
  adExportMembers: "会員一覧",
  adExportItems: "銘柄別",
  adExportMessages: "問い合わせ",
  adExportNote: "個人情報を含みます。取り扱いにご注意ください。",
  adPending: "公開待ちの銘柄",
  adPendingLead:
    "利用者が追加した銘柄です。承認するまで、追加した本人以外には表示されません。表記を整えてから公開してください。",
  adPendingNone: "公開待ちの銘柄はありません。",
  adApprove: "修正して公開",
  adReject: "非公開のまま",
  adSearchQuery: "検索クエリ",
  adAliases: "別名（日本語検索用）",
  adMinPrice: "下限価格",
  adCurrentPrice: "取得中の価格",
  adAddedBy: "追加日",
  adEmailTitle: "確認メールの到達状況",
  adEmailUnconfirmed: "未確認アカウント",
  adEmailUnconfirmed7: "未確認（7日）",
  adEmailConfirmRate: "7日間の確認率",
  adEmailOldest: "最古の未確認",
  adEmailHours: "時間",
  adEmailWarn:
    "未確認が多い場合、確認メールが届いていない可能性があります。Supabase の Custom SMTP 設定をご確認ください（LAUNCH.md A-2.5）。",
  adEmailTestTitle: "テスト送信",
  adEmailTestLead:
    "既存アカウントのメールアドレスにログインリンクを送ります。新規アカウントは作成されません。届けば送信設定は正常です。",
  adEmailTestSend: "送信",
  adEmailTestOk: "送信しました。受信箱と迷惑メールをご確認ください。",
  adSetupTitle: "集計関数が見つかりません",
  adSetupBody:
    "Supabase の SQL Editor で 0011_contact_and_admin_kpis.sql（および未適用のマイグレーション）を実行してください。実行後にこのページを再読み込みすると数値が表示されます。",
  adKpiUsers: "会員",
  adKpiTotalUsers: "総会員数",
  adKpiNew7: "新規（7日）",
  adKpiNew30: "新規（30日）",
  adKpiGrowth: "前月比",
  adKpiActive7: "アクティブ（7日）",
  adKpiActive30: "アクティブ（30日）",
  adKpiWithHoldings: "保有登録済み",
  adKpiActivation: "登録到達率",
  adKpiEngagement: "利用状況",
  adKpiHoldings: "保有銘柄数",
  adKpiTx: "取引記録",
  adKpiTx30: "取引（30日）",
  adKpiTracked: "管理資産額（JPY換算）",
  adKpiCommunity: "売却実績の投稿",
  adKpiSelfReported: "自己申告評価額",
  adKpiUserItems: "利用者が追加した銘柄",
  adKpiOpenContact: "未対応の問い合わせ",
  adKpiData: "データ品質",
  adKpiItems: "カタログ銘柄数",
  adKpiCoverage: "価格取得率",
  adKpiSnapshots: "価格履歴の点数",
  adKpiLastRefresh: "最終更新",
  adRefreshNow: "価格を今すぐ更新",
  adRefreshRunning: "更新中…（最大1分）",
  adContact: "お問い合わせ",
  adNoContact: "お問い合わせはありません。",
  adContactMember: "会員",
  adContactGuest: "ゲスト",
  adContactDone: "対応済みにする",
  adContactReopen: "未対応に戻す",
  adMembers: "会員一覧",
  adMemberJoined: "登録日",
  adMemberLastSeen: "最終操作",

  // --- shared ---
  loading: "読み込み中…",
  errorTitle: "問題が発生しました",
  errorBody: "時間をおいて再度お試しください。",
  retry: "再試行",
  noData: "—",
  confidenceHigh: "高",
  confidenceMedium: "中",
  confidenceLow: "低",
  confidenceInsufficient: "データ不足",
  catPokemon: "ポケモンカード",
  catTcg: "トレーディングカード",
  catWatch: "時計",
  catBag: "バッグ",
  catSneaker: "スニーカー",
  catCar: "高級車",
  catOther: "その他",

  // --- legal (SPEC §1.3 — must appear on every screen) ---
  disclaimer:
    "本サービスの情報は、コレクションの記録・管理を目的とした参考情報です。投資・金融・税務・法務その他の専門的助言を構成するものではありません。" +
    "表示価格は公開されている市場情報に基づく推定値であり、実際の取引価格と異なる場合があります。将来の価値・値上がり・運用成果について、いかなる保証も表明も行いません。",
  trademarkNotice:
    "記載されている商標・ブランド名は、すべて各権利者に帰属します。Oh My Asset は、本サービスに掲載されるいかなるブランドとも提携・推奨・後援の関係にありません。",
  legalTerms: "利用規約",
  legalCommerce: "特定商取引法に基づく表記",
  legalPrivacy: "プライバシーポリシー",
  legalContact: "お問い合わせ",
} as const;

/**
 * Widen the literal string types from `ja` to plain `string`, while keeping the
 * key set exact — that is what makes a missing or misspelled key in `en` a
 * compile error without demanding that translations match word for word.
 */
type Dict = { readonly [K in keyof typeof ja]: string };

const en: Dict = {
  navPortfolio: "Portfolio",
  navMarket: "Browse",
  navMypage: "Account",
  navAdmin: "Admin",
  navLogin: "Log in",
  navLogout: "Log out",
  navSignup: "Get started",
  themeToggle: "Switch theme",
  themeLabel: "Appearance",
  themeLight: "Light",
  themeDark: "Dark",

  landingHeadline: "Your collection, at a glance.",
  landingSub:
    "Cards, watches, bags, sneakers. Catalogue, organise and monitor the estimated market value of your collectibles in one place. Not a forecast, and no promise of any gain.",
  landingCta: "Start free",
  landingLogin: "Log in",
  landingF1Title: "One screen, everything",
  landingF1Body:
    "Total value and gain/loss across every category, the moment you open the app.",
  landingF2Title: "Your trades on the chart",
  landingF2Body:
    "Buys and sells are marked directly on the price history, so your decisions stay visible.",
  landingShotPortfolio: "Total value",
  landingShotPicker: "Hermes Kelly 25",
  landingShotItem: "Rakuten · fetched 11 Aug 2026",
  landingShotNote: "The actual screen. The holdings shown are arranged for the example.",
  landingSeeTitle: "This is what you get",
  landingSeeBody:
    "Your total and its trend in one card — ready to screenshot and send to someone.",
  landingPickTitle: "Just type the name",
  landingPickBody:
    "Suggestions come back with the artwork and the current price, so you pick the right printing rather than one that shares its name.",
  landingTradeTitle: "Your trades sit on the chart",
  landingTradeBody:
    "The day you bought and the day you sold are marked on the price history, so what you paid and what you got is legible at a glance.",
  landingPriceTitle: "Where the prices come from",
  landingPriceBody:
    "Cards from Scryfall and the Pokémon TCG API, Japanese market prices from Rakuten, everything else from eBay. Every item shows its source and when it was fetched — and when the evidence is thin, we show no number at all.",
  landingStatItems: "Items you can track",
  landingStatTracked: "Items being tracked",
  landingStatSources: "Price sources",
  landingPlanTitle: "What you get for nothing",
  landingPlanBody:
    "{max} items free, with no limits on prices, charts or sources. Only if you want more than that does unlimited cost {price}, once.",
  landingF3Title: "Prices you can trace",
  landingF3Body:
    "Every price carries its source and the time it was fetched. Thin data is labelled, never guessed.",

  authEmail: "Email",
  authPassword: "Password",
  authSignIn: "Log in",
  authSignUp: "Create account",
  authGoogle: "Continue with Google",
  authMagic: "Email me a login link",
  authMagicSent: "Login link sent. Please check your inbox.",
  authToSignUp: "Don't have an account?",
  authToSignIn: "Already have an account?",
  authDisplayName: "Display name",
  authPasswordHint: "8 characters or more",
  authErrGeneric: "We could not create the account. Please try again shortly.",
  authErrRate:
    "Too many confirmation emails have been sent. Please wait a little and try again.",
  authErrWeakPassword: "Use at least 8 characters, and something hard to guess.",
  authErrEmail: "That email address cannot be used. Please check it and try again.",
  authErrInvalidLogin: "That email address or password is not correct.",
  authErrNotConfirmed: "Your email is not confirmed yet. Open the link we sent you.",
  authErrLinkExpired:
    "That confirmation link has expired or has already been used. You can send a new one below.",
  authConfirmTitle: "Check your email",
  authConfirmBody:
    "We sent a message to {email}. Open the link in it and your account is ready — you will be signed in straight away.",
  authConfirmSpam: "If it has not arrived after a few minutes, check your spam folder.",
  authResend: "Send it again",
  authResent: "Sent. Please check your email.",
  authBackToLogin: "Back to sign in",
  authForgot: "Forgot your password?",
  authResetTitle: "Reset your password",
  authResetLead: "Enter your email address and we will send you a reset link.",
  authResetSend: "Send reset link",
  authResetSent:
    "If that address has an account, a reset link is on its way. Please check your email.",
  authNewPassword: "New password",
  authNewPasswordSave: "Change password",
  authPasswordChanged: "Password changed.",


  // --- collector levels ---
  lvName1: "Beginner",
  lvName2: "Collector",
  lvName3: "Sharp Eye",
  lvName4: "Enthusiast",
  lvName5: "Curator",
  lvName6: "Appraiser",
  lvName7: "Maestro",
  lvName8: "Grand Collector",
  lvName9: "Director",
  lvName10: "Legend",
  lvLabel: "Level",
  lvTitle: "Collector level",
  lvLead:
    "Your level rises with the number of items you register, or with their total value. It never falls once reached.",
  lvNext: "To the next level",
  lvNextItems: "{n} more items",
  lvNextValue: "{amount} more",
  lvOr: "or",
  lvMax: "You have reached the highest level.",
  lvViaItems: "Reached on item count",
  lvViaValue: "Reached on total value",
  lvHowTitle: "How levels work",
  lvHowBody:
    "A level is judged on two things: how many items you have registered, and what they are worth in total. The higher of the two wins, so someone who collects many cards and someone who owns a few watches both rise, each in their own way.",
  lvHowNeverDown:
    "A level, once reached, is never taken away. Selling does not demote you \u2014 we would rather you recorded the sale.",
  lvHowValueNote:
    "Total value is judged in JPY equivalent. Items with no price yet count as zero.",
  lvTableLevel: "Level",
  lvTableName: "Title",
  lvTableItems: "Items",
  lvTableValue: "Total value",
  lvSee: "About levels",
  pfTitle: "Portfolio",
  pfTotalValue: "Total value",
  pfValueChart: "Value over time",
  pfValueChartEmpty:
    "Building price history. The daily refresh records one point per day, so a trend appears within a few days.",
  // --- contact ---
  dsTitle: "About our price data",
  dsLead:
    "Where every price comes from, how it is calculated, and when we deliberately show none.",
  dsSourcesTitle: "Sources we use",
  dsMethodTitle: "How a price is decided",
  dsMethodBody:
    "We narrow the search first: each category is confined to the marketplace's own category for it (cars to Cars & Trucks, not Toys), accessory terms such as die-cast models, emblems and parts are excluded, and the item's floor price goes into the request itself. " +
    "The median of what remains is then taken after trimming the top and bottom 10%. An item with a validated price band needs at least three surviving listings; one without a band needs five, since nothing has narrowed the sample in advance. If the interquartile spread exceeds the median the listings are not describing one product, and we publish nothing. " +
    "A result that still lands below the floor, or that has fallen by more than four fifths since the previous day, is discarded as a match on a different product.",
  dsLimitsTitle: "Limits, stated plainly",
  dsLimitsBody:
    "eBay and Rakuten give us asking prices, not realised sale prices. No free public API publishes realised prices for watches, bags or sneakers. We therefore also collect sale prices reported by users, and publish them only once at least three people have reported on an item.",
  dsHistoryTitle: "How the history is built",
  dsHistoryBody:
    "One point a day, from the scheduled refresh. Past market history cannot be bought back, so a newly added item starts with a short chart. The Pokémon TCG API is the exception: its trailing averages let us seed a few weeks immediately.",
  dsImagesTitle: "About images",
  dsImagesBody:
    "Card artwork is published by Scryfall and the Pokémon TCG API. Watches, bags, sneakers and cars show no image: their prices come from marketplaces whose photographs belong to the sellers who took them.",

  ctTitle: "Contact",
  ctLead: "Questions or bug reports go straight to the people running this.",
  ctSubject: "Subject",
  ctBody: "Message",
  ctSubmit: "Send",
  ctSent: "Sent. Thank you for getting in touch.",
  ctErrEmail: "That email address does not look right.",
  ctErrRate:
    "Several messages have been sent in a short time. Please try again a little later.",
  ctPrivacy: "Your message and address are used only to answer this enquiry.",

  pfRange1w: "1W",
  pfRange1m: "1M",
  pfRangeYtd: "YTD",
  pfRangeAll: "All",
  pfUnrealized: "Unrealised P/L",
  pfCost: "Total cost",
  pfRealized: "Realised P/L",
  pfBreakdown: "By category",
  pfHoldings: "Holdings",
  pfEmptyTitle: "Nothing here yet",
  pfEmptyBody: "Find an item and record one purchase to see your first valuation.",
  pfEmptyCta: "Browse items",
  pfQty: "Qty",
  pfAvgCost: "Avg cost",
  pfValue: "Value",
  pfPl: "P/L",
  pfExcluded: "Items without price data are excluded from the totals.",
  pfPartialCoverage: "Based on {priced} of your {total} holdings.",
  pfViewList: "List",
  pfViewGrid: "Gallery",
  pfViewLabel: "Layout",
  pfNotesLabel: "About this figure",
  pfNotesShort: "How this is calculated",



  mkTitle: "Browse items",
  mkSearch: "Search by name or reference",
  mkAll: "All",
  mkNoResults: "No items match your search.",

  // --- add-your-own item ---
  mkAddOwn: "Add your own item",
  mkAddOwnTitle: "Add an item",
  mkAddOwnLead:
    "Not in the list? Add it here. If a market price is available it will show automatically; if not, you can record your own valuation.",
  mkAddOwnErrName: "Please enter a name.",
  mkAddOwnErrModel:
    "A brand name alone cannot be priced. Please include the model — \u201cChanel 19\u201d rather than \u201cChanel\u201d, \u201cRolex Submariner 126610LN\u201d rather than \u201cRolex\u201d. Searching a brand on its own averages that brand\u2019s entire product line, which is a price for nothing in particular.",
  mkCategory: "Category",
  mkAddOwnName: "Name",
  mkAddOwnNameHint:
    "Include the model and size (\"Bottega Veneta Cassette\", not \"bag\"). A brand name alone matches that brand's whole product line and cannot be priced.",
  mkAddOwnPickExisting: "Already in the catalogue — these can be priced:",
  mkAddOwnPickModel:
    "Pick a model and it is priced with a search we have already checked. Tap to fill in:",
  mkAddOwnDetail: "Detail (optional)",
  mkAddOwnDetailPlaceholder: "e.g. leather, colour, size",
  mkAddOwnIdentifier: "Reference number (optional)",
  mkAddOwnNote:
    "Adding it also adds it to your holdings. A market price, if one is available, appears after the next daily refresh.",
  mkAddOwnSubmit: "Add and hold it",
  mkAdd: "Add to holdings",
  mkAdded: "In holdings",
  mkUpdated: "Updated",
  mkNoPrice: "No data",

  itChart: "Price history",
  itNoChart: "No price history yet. It will appear once data is collected.",
  itRecordBuy: "Record a buy",
  itRecordSell: "Record a sell",
  itTransactions: "Transactions",
  itNoTransactions: "No transactions recorded.",
  itSource: "Source",
  itUpdatedAt: "Last updated",
  itConfidence: "Data confidence",
  itLowConfidenceWarn:
    "Priced from few listings, or from listings that disagree widely, so it may differ materially from what this actually trades for.",
  itNoPriceWhy:
    "No price is shown because the listings found either disagree too much or are too few. " +
    "An item recorded under a brand name alone matches that brand's whole product line, and the middle of that describes no single product. " +
    "A model number or fuller name narrows it.",
  itNoPriceOwnCta: "Enter your own valuation",
  itPhoto: "Photo",
  itPhotoAdd: "Add photo",
  itPhotoReplace: "Replace photo",
  itMarkerBuy: "Buy",
  itMarkerSell: "Sell",
  itVisitorLead:
    "Create a free account to track this item as part of your portfolio and follow its price.",

  // --- community-reported prices ---
  cmTitle: "Community trades",
  cmLead: "The median of what users reported actually selling this for.",
  cmContributors: "Contributors",
  cmReports: "Reports",
  cmMarker: "Reported sale",
  cmNone: "No community prices yet. They appear once three or more people report.",
  cmWhyThreshold:
    "One or two reports describe individual sales rather than a market, so they are not published.",
  cmAsking: "Asking price",
  cmRealised: "Sold for",
  cmReport: "Report a trade",
  cmReportTitle: "Report your trade",
  cmReportLead:
    "Reporting what you sold for helps others holding the same item. Individual reports are never shown to anyone else.",
  cmKind: "Type",
  cmKindSold: "I sold it",
  cmKindBought: "I bought it",
  cmVenue: "Where",
  cmVenueMercari: "Mercari",
  cmVenueYahoo: "Yahoo! Auctions",
  cmVenueStore: "Shop / buyback",
  cmVenueOther: "Other",
  cmCondition: "Condition",
  cmConditionNew: "New / unused",
  cmConditionUsed: "Used",
  cmConditionGraded: "Graded",
  cmSubmit: "Submit",
  cmSubmitted: "Recorded. Thank you.",
  cmPrivacyNote:
    "Reports are used only in aggregate. Individual amounts and dates are never shown to other users.",
  cmMyReports: "Your reported sales",
  cmStatsReports: "Reports filed",
  cmStatsItems: "Items covered",
  cmStatsUnlocked: "Items whose published price you helped build",
  cmStatsLead: "Your reports are part of what other holders of these items see.",
  cmDelete: "Delete",

  // --- self-reported valuation ---
  srTitle: "Your own valuation",
  srLead:
    "For items with no automatic price, you can record a figure you have seen yourself — a buyback quote, a dealer's asking price. Optional.",
  srAdd: "Add a valuation",
  srEdit: "Change valuation",
  srPrice: "Valuation",
  srSource: "Source",
  srSourcePlaceholder: "e.g. buyback quote, shop price tag",
  srSourceHelp: "Where you saw this figure. It is what makes the number judgeable later.",
  srAsOf: "Date you saw it",
  srSave: "Save",
  srRemove: "Remove valuation",
  srRemoveConfirm: "Remove this valuation?",
  srErrSource: "Please enter where the figure came from.",
  srBadge: "Self-reported",
  srSaved: "Saved.",
  srAsOfShort: "Valued",
  srUsedFor: "This item is valued from your own figure",
  srNote: "As of {asOf} · source: {source}",
  srPrivate: "Your figure affects only your own portfolio and is never shown to other users.",
  // Deliberately phrased to read correctly at any count, rather than carrying a
  // plural rule the dictionary has no machinery for.
  srPortfolioNotice:
    "{count} of your holdings are valued from figures you entered yourself. Those reflect the " +
    "information available when you recorded them, not necessarily the current market price.",
  itAddToHoldings: "Add to holdings",
  itRemoveHolding: "Remove from holdings",

  txType: "Type",
  txBuy: "Buy",
  txSell: "Sell",
  txDate: "Date",
  txQty: "Quantity",
  txUnitPrice: "Price per unit",
  txSave: "Save",
  txCancel: "Cancel",
  txDelete: "Delete",
  txEdit: "Edit",
  txDeleteConfirm: "Delete this transaction?",
  txErrFuture: "Future dates cannot be recorded.",
  txErrQty: "Quantity must be a whole number of 1 or more.",
  txErrPrice: "Price must be greater than 0.",
  txErrOversell: "Sell quantity exceeds the quantity you hold.",
  txErrGeneric: "Could not save. Please try again shortly.",

  // --- plans & billing ---
  planTitle: "Plan",
  planLead:
    "Plans differ only in how many items you can track. Prices, charts and sources are identical on both.",
  planCurrent: "Current plan",
  planFree: "Free",
  planUnlimited: "Unlimited",
  planRegistered: "Registered",
  planUnitItems: "items",
  planUpgradeTitle: "Unlimited",
  planPriceMonthly: "¥500",
  planPriceYearly: "¥5,000",
  planPerMonth: "/month",
  planPerYear: "/year",
  planYearlySave: "Two months free",
  planPickMonthly: "Subscribe monthly",
  planPickYearly: "Subscribe yearly",
  planManage: "Billing and cancellation",
  planManageLead:
    "Change your card, download receipts or cancel — all from the same place.",
  planRenews: "Renews on",
  planEndsOn: "Access until",
  planCanceledNotice:
    "Cancelled. You keep access until {date}, after which the free plan applies again.",
  planPastDue:
    "We could not take the last payment. Please check your card. Access continues until {date}.",
  planSubTermsTitle: "What you are agreeing to",
  planSubTerms1: "This is a recurring subscription. It renews automatically until you cancel.",
  planSubTerms2: "Monthly plans renew every month; yearly plans renew every year, on the same date.",
  planSubTerms3:
    "You can cancel at any time from \u201cBilling and cancellation\u201d, and keep the paid features until the end of the period you have paid for.",
  planSubTerms4:
    "Your card is charged when you subscribe and again on each renewal date.",
  planSubTerms5: "Access begins immediately once payment completes.",
  planSubTerms6:
    "Because this is a digital service delivered immediately, payments are not generally refundable, except where required by law.",
  planPrice: "¥100",
  planPriceNote: "One-time. No subscription.",
  planBenefit1: "Track as many items as you like",
  planBenefit2: "Pay once. Nothing recurring",
  planBenefit3: "Same prices, charts and sources as the free plan",
  planUpgrade: "Upgrade",
  planComingSoon: "Payments are not live yet",
  planComingSoonBody:
    "You cannot buy a plan just yet. If you have hit the limit, get in touch and we will sort it out.",
  planActive: "Active",
  planFullTitle: "Your free plan is full",
  planFullBody:
    "The free plan holds {max} items. Upgrade to unlimited to add more.",
  planWhyTitle: "Why the limit is a count",
  planWhyBody:
    "Charging for prices or charts would give us a reason to make the free tier worse. The honesty of the numbers is the product, so the plans differ in scale rather than in features.",
  planNearLimit: "{left} left before the limit.",
  planContact: "Contact us",
  planBuyCta: "Go unlimited for {price}",
  planPayNote:
    "Payment is handled on Stripe's own page. Your card details never reach this service.",
  planPaidTitle: "Thank you — payment received",
  planPaidBody:
    "It can take a few seconds to apply. Reload the page if the plan still shows as free.",
  planPayError: "We could not open the payment page. Please try again in a moment.",

  myTitle: "Account",
  myDisplayName: "Display name",
  myCurrency: "Display currency",
  myLanguage: "Language",
  mySave: "Save",
  mySaved: "Saved.",
  myStats: "Statistics",
  myRealizedTotal: "Realised P/L (all time)",
  myItemCount: "Items held",
  myDanger: "Delete account",
  myDangerBody:
    "Permanently deletes your holdings, transactions and uploaded photos. This cannot be undone.",
  myDeleteAccount: "Delete my account",
  myDeleteConfirm: "Type DELETE to confirm.",

  adTitle: "Price curation",
  adBody: "Manually record prices for categories eBay cannot cover automatically.",
  adItem: "Item",
  adPrice: "Price",
  adSourceUrl: "Source URL",
  adSave: "Save",
  adDupTitle: "Duplicate spellings",
  adDupLead:
    "Items whose names match once case, spacing and punctuation are ignored. Merging pools their holders and their price reports, which is what lets a realised price clear the three-reporter threshold. Merging cannot be undone.",
  adDupNone: "No duplicate candidates.",
  adDupKeep: "Keep",
  adDupUnapproved: "Unapproved",
  adDupMerge: "Merge",
  adDupRename: "Rename",
  adDeleteUser: "Delete",
  adDeleteUserWarn:
    "This deletes the account and every holding, transaction, photo and valuation it owns. It cannot be undone. Type the email address to confirm.",
  adDeleteUserConfirm: "Type the email address to confirm",
  adDeleteUserReason: "Reason (recorded in the audit log)",
  adCancel: "Cancel",
  adAuditTitle2: "Administrative actions",
  adAuditLead2:
    "Irreversible actions, recorded with who performed them. \u201cWho deleted this account, and when\u201d is a question a regulator, a buyer and the user themselves may all ask.",
  adAuditNone: "Nothing recorded.",
  adAuditAction: "Action",
  adAuditActor: "By",
  adAuditSubject: "Subject",
  adAuditDetail: "Detail",
  adAuditWhen: "When",
  adRevenueTitle: "Revenue by month",
  adRevenueNone: "No revenue recorded yet.",
  adRevMonth: "Month",
  adRevCharges: "Payments",
  adRevGross: "Gross",
  adRevFees: "Fees",
  adRevNet: "Net",
  adHistoryTitle: "Metrics over time",
  adHistoryLead:
    "Captured once a day alongside the price refresh. MAU and retention only exist as a series, so this cannot reach back before the day capture started.",
  adHistDays: "Days captured",
  adHistMau: "MAU (30d)",
  adHistPaying: "Subscribers",
  adHistMrr: "MRR",
  adAuditTitle: "How prices were reached",
  adAuditLead:
    "Items the automation could not settle on its own. Opening the search shows the very listings the median was taken over.",
  adAuditEmpty: "Nothing needs a second look.",
  adAuditNoRecord: "This item has not been fetched yet.",
  adAuditOpenSearch: "Open the same search",
  adAuditQuery: "Query sent",
  adAuditExcluded: "Excluded",
  adAuditCategoryId: "Category ID",
  adAuditFloor: "Floor",
  adAuditCeiling: "Ceiling",
  adAuditReason: "Verdict",
  adAuditReasonOk: "Price accepted",
  adAuditReasonNoKey: "API key not configured",
  adAuditReasonHttp: "API request failed",
  adAuditReasonEmpty: "Search returned nothing",
  adAuditReasonTooFew: "Too few listings",
  adAuditReasonTooSpread: "Listings too scattered to be one product",
  adAuditReturned: "Returned",
  adAuditUsed: "Used",
  adAuditSample: "Median sample",
  adAuditSpread: "Spread",
  adAuditRange: "Range",
  adAuditMedian: "Median",
  adAuditPrevious: "Previous price",
  adAuditHolders: " holding",
  adAuditPublished: "Published",
  adAuditBelowFloor: "Refused: below floor",
  adAuditAboveCeiling: "Refused: above ceiling",
  adAuditCollapsed: "Refused: collapsed",
  adAuditNoResult: "No results",
  adAuditApiUrl: "API request",
  adForbidden: "You do not have access to this page.",

  // --- admin dashboard ---
  adDashTitle: "Admin dashboard",
  adDashLead: "Usage, data quality and support enquiries in one place.",
  adKpiPlans: "Billing",
  adKpiPaid: "Paid members",
  adKpiPaid30: "New paid (30d)",
  adKpiAtLimit: "At limit",
  adKpiNearLimit: "Near limit",
  adKpiConversion: "Paid conversion",
  adPortfolios: "Members and portfolios",
  adTracked: "Value (JPY)",
  adCost: "Cost (JPY)",
  adCategories: "Categories",
  adConfirmed: "Confirmed",
  adPlanCol: "Plan",
  adTopItems: "Most tracked items",
  adHolders: "Holders",
  adExport: "Download CSV",
  adExportMembers: "Members",
  adExportItems: "By item",
  adExportMessages: "Messages",
  adExportNote: "Contains personal data. Handle accordingly.",
  adPending: "Items awaiting review",
  adPendingLead:
    "Added by users. Until approved they are visible only to the person who added them. Tidy the wording before publishing.",
  adPendingNone: "Nothing is waiting for review.",
  adApprove: "Fix and publish",
  adReject: "Keep private",
  adSearchQuery: "Search query",
  adAliases: "Aliases (for Japanese search)",
  adMinPrice: "Price floor",
  adCurrentPrice: "Fetched price",
  adAddedBy: "Added",
  adEmailTitle: "Confirmation email delivery",
  adEmailUnconfirmed: "Unconfirmed accounts",
  adEmailUnconfirmed7: "Unconfirmed (7d)",
  adEmailConfirmRate: "Confirm rate (7d)",
  adEmailOldest: "Oldest pending",
  adEmailHours: "h",
  adEmailWarn:
    "A high unconfirmed count usually means the email is not arriving. Check Custom SMTP in Supabase (LAUNCH.md A-2.5).",
  adEmailTestTitle: "Send a test",
  adEmailTestLead:
    "Sends a login link to an address that already has an account. No new account is created. If it arrives, sending works.",
  adEmailTestSend: "Send",
  adEmailTestOk: "Sent. Check the inbox and the spam folder.",
  adSetupTitle: "Aggregate functions not found",
  adSetupBody:
    "Run 0011_contact_and_admin_kpis.sql — and any other pending migrations — in the Supabase SQL editor, then reload this page.",
  adKpiUsers: "Members",
  adKpiTotalUsers: "Total members",
  adKpiNew7: "New (7d)",
  adKpiNew30: "New (30d)",
  adKpiGrowth: "vs prior 30d",
  adKpiActive7: "Active (7d)",
  adKpiActive30: "Active (30d)",
  adKpiWithHoldings: "With holdings",
  adKpiActivation: "Activation",
  adKpiEngagement: "Engagement",
  adKpiHoldings: "Holdings",
  adKpiTx: "Transactions",
  adKpiTx30: "Transactions (30d)",
  adKpiTracked: "Tracked value (JPY)",
  adKpiCommunity: "Community reports",
  adKpiSelfReported: "Self-reported prices",
  adKpiUserItems: "User-added items",
  adKpiOpenContact: "Open enquiries",
  adKpiData: "Data quality",
  adKpiItems: "Catalogue items",
  adKpiCoverage: "Price coverage",
  adKpiSnapshots: "Price snapshots",
  adKpiLastRefresh: "Last refresh",
  adRefreshNow: "Refresh prices now",
  adRefreshRunning: "Refreshing… (up to a minute)",
  adContact: "Enquiries",
  adNoContact: "No enquiries yet.",
  adContactMember: "member",
  adContactGuest: "guest",
  adContactDone: "Mark handled",
  adContactReopen: "Reopen",
  adMembers: "Members",
  adMemberJoined: "Joined",
  adMemberLastSeen: "Last active",

  loading: "Loading…",
  errorTitle: "Something went wrong",
  errorBody: "Please try again shortly.",
  retry: "Retry",
  noData: "—",
  confidenceHigh: "High",
  confidenceMedium: "Medium",
  confidenceLow: "Low",
  confidenceInsufficient: "Insufficient data",
  catPokemon: "Pokémon cards",
  catTcg: "Trading cards",
  catWatch: "Watches",
  catBag: "Bags",
  catSneaker: "Sneakers",
  catCar: "Cars",
  catOther: "Others",

  disclaimer:
    "Information provided on this platform is for informational and collection management purposes only. It does not constitute investment, financial, tax, legal or professional advice. " +
    "Asset values are estimates based on publicly available market information and may differ from actual transaction prices. " +
    "No representation or warranty is made regarding future value, appreciation, or investment performance.",
  trademarkNotice:
    "All trademarks belong to their respective owners. Oh My Asset is not affiliated with, endorsed by, or sponsored by any brand listed on the platform.",
  legalTerms: "Terms of Service",
  legalCommerce: "Specified Commercial Transactions Act",
  legalPrivacy: "Privacy Policy",
  legalContact: "Contact",
};

const dicts: Record<Locale, Dict> = { ja, en };

export type TranslationKey = keyof Dict;

export function getDict(locale: Locale): Dict {
  return dicts[locale];
}

/**
 * Substitute `{name}` placeholders in a translated string.
 *
 * The dictionary stays a flat map of strings — that is what lets the `Dict` type
 * catch a missing translation at compile time — so the few entries needing a
 * value interpolate at the call site instead of being functions.
 */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
