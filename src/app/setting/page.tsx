import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Container, Stack } from "@mui/material";
import { Loading } from "@/components/Loading";
import { Panel } from "@/components/Panel";
import { QuailHero } from "@/components/quail/QuailHero";
import { GmoForm } from "@/components/serviceSetting/GmoForm";
import { LineForm } from "@/components/serviceSetting/LineForm";
import { t } from "@/i18n/server";
import { isGmoConfigured, isLineConfigured } from "@/server/data/settings";

export const metadata: Metadata = { title: "各種設定" };

export default async function Page() {
  await connection();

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
