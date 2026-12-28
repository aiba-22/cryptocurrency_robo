import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Alert, Container, Stack, Typography } from "@mui/material";
import { AdjustmentTradingForm } from "@/components/automaticTrading/adjustmentTrading/AdjustmentTradingForm";
import { CandleTradingForm } from "@/components/automaticTrading/candleTrading/CandleTradingForm";
import { StaticOrderTradingForm } from "@/components/automaticTrading/staticTrading/StaticOrderTradingForm";
import { TradingMethodProvider } from "@/components/automaticTrading/TradingMethod";
import { Loading } from "@/components/Loading";
import { Panel } from "@/components/Panel";
import { QuailHero } from "@/components/quail/QuailHero";
import { IS_ENABLED, ORDER_TYPE } from "@/feature/automaticTrading/constants";
import { t } from "@/i18n/server";
import { getRates, type Rates } from "@/server/data/rates";
import {
  getAdjustmentOrder,
  getCandleOrder,
  listStaticOrder,
} from "@/server/data/settings";

export const metadata: Metadata = { title: "自動取引" };

export default async function Page() {
  await connection();
  // レートの取得は待たず、届きしだい表示する
  const rates = getRates();
  const staticOrders = listStaticOrder();
  const adjustmentOrder = getAdjustmentOrder();
  const candleOrder = getCandleOrder();

  return (
    <Container maxWidth="sm">
      <Suspense
        fallback={
          <QuailHero
            title={t("automaticTrading.title")}
            message={t("quail.automaticTrading.loading")}
            mood="watch"
          />
        }
      >
        <OrderStatusHero
          staticOrders={staticOrders}
          adjustmentOrder={adjustmentOrder}
          candleOrder={candleOrder}
        />
      </Suspense>
      <Typography color="textSecondary" sx={{ mb: 2 }}>
        {t("automaticTrading.notice")}
      </Typography>
      <TradingMethodProvider>
        <Stack spacing={3}>
          <TradingPanel title={t("repeatTrading.title")}>
            <StaticOrderSection orders={staticOrders} rates={rates} />
          </TradingPanel>
          <TradingPanel title={t("adjustmentTrading.title")}>
            <AdjustmentOrderSection order={adjustmentOrder} rates={rates} />
          </TradingPanel>
          <TradingPanel title={t("candleTrading.title")}>
            <CandleOrderSection order={candleOrder} rates={rates} />
          </TradingPanel>
        </Stack>
      </TradingMethodProvider>
    </Container>
  );
}

const TradingPanel = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <Panel title={title}>
    <Suspense fallback={<Loading />}>{children}</Suspense>
  </Panel>
);

type StaticOrders = ReturnType<typeof listStaticOrder>;
type AdjustmentOrder = ReturnType<typeof getAdjustmentOrder>;
type CandleOrder = ReturnType<typeof getCandleOrder>;
type RatesProps = { rates: Promise<Rates | null> };

// 起きているかどうかで、有効な注文があるかをひと目でわかるようにする
const OrderStatusHero = async ({
  staticOrders,
  adjustmentOrder,
  candleOrder,
}: {
  staticOrders: StaticOrders;
  adjustmentOrder: AdjustmentOrder;
  candleOrder: CandleOrder;
}) => {
  const [orderList, adjustment, candle] = await Promise.all([
    staticOrders,
    adjustmentOrder,
    candleOrder,
  ]);
  const isStaticEnabled = (orderType: number) =>
    orderList.find(({ type }) => type === orderType)?.isEnabled ===
    IS_ENABLED.TRUE;

  const isBuyEnabled = isStaticEnabled(ORDER_TYPE.BUY);
  const isSellEnabled = isStaticEnabled(ORDER_TYPE.SELL);
  const isAdjustmentEnabled = adjustment?.isEnabled === IS_ENABLED.TRUE;
  const isCandleEnabled = candle?.setting.isEnabled === IS_ENABLED.TRUE;

  const enabledOrders = [
    isBuyEnabled && t("quail.automaticTrading.buy"),
    isSellEnabled && t("quail.automaticTrading.sell"),
    isAdjustmentEnabled && t("quail.automaticTrading.adjustment"),
    isCandleEnabled && t("quail.automaticTrading.candle"),
  ].filter(Boolean);
  // 1つに制限する前に保存した設定では、複数が有効なことがある
  const hasMultipleMethods =
    [
      isBuyEnabled || isSellEnabled,
      isAdjustmentEnabled,
      isCandleEnabled,
    ].filter(Boolean).length > 1;

  return (
    <>
      <QuailHero
        title={t("automaticTrading.title")}
        message={
          enabledOrders.length > 0
            ? t("quail.automaticTrading.working", {
                orders: enabledOrders.join("、"),
              })
            : t("quail.automaticTrading.sleeping")
        }
        mood={enabledOrders.length > 0 ? "work" : "sleep"}
      />
      {hasMultipleMethods && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t("automaticTrading.multiple")}
        </Alert>
      )}
    </>
  );
};

const StaticOrderSection = async ({
  orders,
  rates,
}: RatesProps & { orders: StaticOrders }) => (
  <StaticOrderTradingForm orderList={await orders} rates={rates} />
);

const AdjustmentOrderSection = async ({
  order,
  rates,
}: RatesProps & { order: AdjustmentOrder }) => (
  <AdjustmentTradingForm setting={await order} rates={rates} />
);

const CandleOrderSection = async ({
  order,
  rates,
}: RatesProps & { order: CandleOrder }) => (
  <CandleTradingForm order={await order} rates={rates} />
);
