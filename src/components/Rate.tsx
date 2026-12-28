import { Suspense, use } from "react";
import { Container, Grid, Paper, Typography } from "@mui/material";
import type { Rates } from "@/server/data/rates";
import { Loading } from "./Loading";

type RateProps = { symbol: string; rates: Promise<Rates | null> };

export const Rate = ({ symbol, rates }: RateProps) => (
  <Container maxWidth="sm">
    <Typography variant="h4" gutterBottom>
      レート情報（{symbol}）
    </Typography>
    <Suspense fallback={<Loading />}>
      <RateTable symbol={symbol} rates={rates} />
    </Suspense>
  </Container>
);

const RateTable = ({ symbol, rates }: RateProps) => {
  const rate = use(rates)?.[symbol];
  if (!rate) {
    return (
      <Typography color="textSecondary">
        データが取得できませんでした。
      </Typography>
    );
  }

  const rows = [
    { label: "最終価格", value: rate.last },
    { label: "買い価格", value: rate.bid },
    { label: "売り価格", value: rate.ask },
    { label: "高値", value: rate.high },
    { label: "安値", value: rate.low },
    { label: "取引量", value: rate.volume },
  ];

  return (
    <Paper elevation={3} sx={{ p: 3, borderRadius: 2 }}>
      <Grid container spacing={1}>
        {rows.map(({ label, value }) => (
          <Grid container key={label}>
            <Grid item xs={6}>
              <Typography color="textSecondary">{label}</Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography>{value}</Typography>
            </Grid>
          </Grid>
        ))}
      </Grid>
    </Paper>
  );
};
