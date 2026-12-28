import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Container, Stack } from "@mui/material";
import { Loading } from "@/components/Loading";
import { Panel } from "@/components/Panel";
import { QuailHero } from "@/components/quail/QuailHero";
import { GmoForm } from "@/components/serviceSetting/GmoForm";
import { LineForm } from "@/components/serviceSetting/LineForm";
import { XForm } from "@/components/serviceSetting/XForm";
import { t } from "@/i18n/server";
import {
  getXStatus,
  isGmoConfigured,
  isLineConfigured,
} from "@/server/data/settings";
import { X_APP_ORIGIN } from "@/server/service/xApiService";

export const metadata: Metadata = { title: "各種設定" };

type PageProps = { searchParams: Promise<{ x?: string | string[] }> };

export default async function Page({ searchParams }: PageProps) {
  await connection();
  const { x } = await searchParams;

  return (
    <Container maxWidth="sm">
      <QuailHero
        title={t("quail.setting.title")}
        message={t("quail.setting.message")}
        mood="guide"
      />
      <Stack spacing={3}>
        <SettingPanel title={t("line.title")}>
          <LineSection />
        </SettingPanel>
        <SettingPanel title={t("gmo.title")}>
          <GmoSection />
        </SettingPanel>
        <SettingPanel title={t("x.title")}>
          <XSection
            connectResult={x === "connected" || x === "failed" ? x : undefined}
          />
        </SettingPanel>
      </Stack>
    </Container>
  );
}

const SettingPanel = ({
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

const LineSection = async () => (
  <LineForm isConfigured={await isLineConfigured()} />
);

const GmoSection = async () => (
  <GmoForm isConfigured={await isGmoConfigured()} />
);

const XSection = async ({
  connectResult,
}: {
  connectResult?: "connected" | "failed";
}) => (
  <XForm
    {...await getXStatus()}
    connectResult={connectResult}
    connectUrl={`${X_APP_ORIGIN}/setting/x/connect`}
  />
);
