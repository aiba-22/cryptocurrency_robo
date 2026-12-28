import type { Metadata } from "next";
import Link from "next/link";
import {
  Alert,
  Box,
  Container,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { Panel } from "@/components/Panel";
import { QuailHero } from "@/components/quail/QuailHero";
import { CandleRangeFigure } from "./CandleRangeFigure";

export const metadata: Metadata = { title: "使い方" };

const STEPS = [
  {
    title: "GMOコインのキーを登録する",
    body: "GMOコインの会員ページでAPIキーを作り、各種設定に保存します。残高と約定の確認、注文ができる権限が必要です。",
    href: "/setting",
    link: "各種設定を開く",
  },
  {
    title: "お知らせの届け先を登録する",
    body: "LINEのトークンとユーザーIDを保存し、「通知テスト」で届くか確かめます。Xへの投稿は、使いたい人だけ連携してください。",
    href: "/setting",
    link: "各種設定を開く",
  },
  {
    title: "稼ぎ方を1つ選んでオンにする",
    body: "選んだ方法のスイッチをオンにして、条件を入れて保存します。保存するまでは動きません。",
    href: "/automaticTrading",
    link: "自動取引を開く",
  },
];

const METHODS = [
  {
    title: "定量トレード",
    summary: "決めた価格になったら、決めた数量を1回だけ売買します。",
    suited: "買いたい価格や売りたい価格が決まっているとき",
    caution: "注文したら自動でオフになります。",
  },
  {
    title: "可変トレード",
    summary:
      "基準価格から決めた割合だけ下がったら買い、上がったら売ります。基準価格は、売買するたびにその価格へ変わります。",
    suited: "上がり下がりのたびに、少しずつ売買したいとき",
    caution:
      "比べるのは基準価格だけです。下がるたびに買い足すので、買った平均より安く売ることがあります。",
  },
  {
    title: "ローソク足トレード",
    summary:
      "最近の値動きを見て、安くなったら買い、高くなったら売ります。短い足を選ぶとこまめに、長い足を選ぶとのんびり売買します。1回買ったら、売り切るまで次は買いません。",
    suited: "価格を自分で決めずに、相場に合わせてほしいとき",
    caution:
      "買ったときの支払額（手数料込み）を下回る価格では売りません。そのかわり、値下がりすると戻るまで持ち続けます。",
    hasFigure: true,
  },
];

const NOTICES = [
  { event: "価格アラート", line: "届く", x: "―" },
  { event: "買い注文の成功", line: "届く", x: "―" },
  { event: "売り注文の成功", line: "届く", x: "投稿する" },
  { event: "注文の失敗や停止", line: "届く", x: "―" },
];

const CAUTIONS = [
  "本物のお金で注文します。利益は約束されていないので、少ない金額から始めてください。",
  "損切りはしません。値下がりした通貨をどうするかは、自分で判断してください。",
  "パソコンやアプリが止まっている間は、売買もお知らせも動きません。",
  "価格アラートは、条件を満たしている間、30分ごとに届き続けます。",
  "ログイン機能がないので、ほかの人が使えるパソコンやインターネット上には置かないでください。",
];

export default function Page() {
  return (
    <Container maxWidth="sm">
      <QuailHero
        title="使い方"
        message="出稼ぎして豆を買うっぴ！"
        mood="guide"
      />
      <Stack spacing={3}>
        <Panel title="はじめかた">
          <Stack component="ol" spacing={2.5} sx={{ m: 0, p: 0 }}>
            {STEPS.map(({ title, body, href, link }, index) => (
              <Box
                component="li"
                key={title}
                sx={{ display: "flex", gap: 1.5, listStyle: "none" }}
              >
                <StepNumber>{index + 1}</StepNumber>
                <Box>
                  <Typography variant="h6" component="h3">
                    {title}
                  </Typography>
                  <Typography color="textSecondary">{body}</Typography>
                  <Typography
                    sx={{ "& a": { color: "secondary.main", fontWeight: 700 } }}
                  >
                    <Link href={href}>{link}</Link>
                  </Typography>
                </Box>
              </Box>
            ))}
          </Stack>
        </Panel>

        <Panel title="3つの稼ぎ方">
          <Typography color="textSecondary" sx={{ mb: 2.5 }}>
            使えるのは1つだけです。オンにした方法の条件を5分ごとに確認し、そろったら注文します。
          </Typography>
          <Stack spacing={3}>
            {METHODS.map(({ title, summary, suited, caution, hasFigure }) => (
              <Box key={title}>
                <Typography variant="h6" component="h3" gutterBottom>
                  {title}
                </Typography>
                <Typography>{summary}</Typography>
                {hasFigure && <CandleRangeFigure />}
                <Box component="dl" sx={{ mt: 1, mb: 0 }}>
                  <Definition term="向いているとき">{suited}</Definition>
                  <Definition term="気をつけること">{caution}</Definition>
                </Box>
              </Box>
            ))}
          </Stack>
        </Panel>

        <Panel title="お知らせの届き方">
          <Table size="small" sx={{ "& th, & td": { px: 0.5 } }}>
            <TableHead>
              <TableRow>
                <TableCell>できごと</TableCell>
                <TableCell>LINE</TableCell>
                <TableCell>X</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {NOTICES.map(({ event, line, x }) => (
                <TableRow key={event}>
                  <TableCell component="th" scope="row">
                    {event}
                  </TableCell>
                  <TableCell>{line}</TableCell>
                  <TableCell>{x}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Typography color="textSecondary" sx={{ mt: 2 }}>
            Xには通貨と日時を載せます。ローソク足トレードでは、手数料を引いて稼いだ額も載せます。価格と数量は載せません。最初はオフなので、使うときは各種設定でオンにしてください。
          </Typography>
        </Panel>

        <Panel title="大事なこと">
          <Alert severity="warning" icon={false}>
            <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.5 }}>
              {CAUTIONS.map((caution) => (
                <li key={caution}>{caution}</li>
              ))}
            </Stack>
          </Alert>
        </Panel>
      </Stack>
    </Container>
  );
}

const StepNumber = ({ children }: { children: React.ReactNode }) => (
  <Box
    aria-hidden="true"
    sx={{
      flexShrink: 0,
      display: "grid",
      placeItems: "center",
      width: 32,
      height: 32,
      borderRadius: "50%",
      bgcolor: "primary.main",
      color: "#FFF3DA",
      fontWeight: 700,
    }}
  >
    {children}
  </Box>
);

const Definition = ({
  term,
  children,
}: {
  term: string;
  children: React.ReactNode;
}) => (
  <Box sx={{ mt: 1 }}>
    <Typography component="dt" variant="body2" sx={{ fontWeight: 700 }}>
      {term}
    </Typography>
    <Typography component="dd" color="textSecondary" sx={{ m: 0 }}>
      {children}
    </Typography>
  </Box>
);
