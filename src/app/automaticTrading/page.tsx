import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Box, Container } from "@mui/material";
import { AdjustmentTradingForm } from "@/components/automaticTrading/adjustmentTrading/AdjustmentTradingForm";
import { StaticOrderTradingForm } from "@/components/automaticTrading/staticTrading/StaticOrderTradingForm";
import { Loading } from "@/components/Loading";
import { Panel } from "@/components/Panel";
import { QuailHero } from "@/components/quail/QuailHero";
import { IS_ENABLED, ORDER_TYPE } from "@/feature/automaticTrading/constants";
import { t } from "@/i18n/server";
import { getRates, type Rates } from "@/server/data/rates";
import { getAdjustmentOrder, listStaticOrder } from "@/server/data/settings";

export const metadata: Metadata = { title: "自動取引" };

export default async function Page() {
  await connection();
  // レートの取得は待たず、届きしだい表示する
  const rates = getRates();
  const staticOrders = listStaticOrder();
  const adjustmentOrder = getAdjustmentOrder();

  return (
    <Container maxWidth="md">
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
        />
      </Suspense>
      <Box display="flex" gap={3} flexWrap="wrap" alignItems="flex-start">
        <TradingPanel title={t("repeatTrading.title")}>
          <StaticOrderSection orders={staticOrders} rates={rates} />
        </TradingPanel>
        <TradingPanel title={t("adjustmentTrading.title")}>
          <AdjustmentOrderSection order={adjustmentOrder} rates={rates} />
        </TradingPanel>
      </Box>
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
type RatesProps = { rates: Promise<Rates | null> };

// 起きているかどうかで、有効な注文があるかをひと目でわかるようにする
const OrderStatusHero = async ({
  staticOrders,
  adjustmentOrder,
}: {
  staticOrders: StaticOrders;
  adjustmentOrder: AdjustmentOrder;
}) => {
  const [orderList, adjustment] = await Promise.all([
    staticOrders,
    adjustmentOrder,
  ]);
  const isStaticEnabled = (orderType: number) =>
    orderList.find(({ type }) => type === orderType)?.isEnabled ===
    IS_ENABLED.TRUE;

  const enabledOrders = [
    isStaticEnabled(ORDER_TYPE.BUY) && t("quail.automaticTrading.buy"),
    isStaticEnabled(ORDER_TYPE.SELL) && t("quail.automaticTrading.sell"),
    adjustment?.isEnabled === IS_ENABLED.TRUE &&
      t("quail.automaticTrading.adjustment"),
  ].filter(Boolean);

  return (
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
