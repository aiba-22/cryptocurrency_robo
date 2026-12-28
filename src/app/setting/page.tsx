import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Container, Typography } from "@mui/material";
import { Loading } from "@/components/Loading";
import { GmoForm } from "@/components/serviceSetting/GmoForm";
import { LineForm } from "@/components/serviceSetting/LineForm";
import { t } from "@/i18n/server";
import { isGmoConfigured, isLineConfigured } from "@/server/data/settings";

export const metadata: Metadata = { title: "各種設定" };

export default async function Page() {
  await connection();

  return (
    <Container>
      <SettingPanel title={t("line.title")}>
        <LineSection />
      </SettingPanel>
      <SettingPanel title={t("gmo.title")}>
        <GmoSection />
      </SettingPanel>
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
  <Container maxWidth="sm">
    <Typography variant="h4" gutterBottom>
      {title}
    </Typography>
    <Suspense fallback={<Loading />}>{children}</Suspense>
  </Container>
);

const LineSection = async () => (
  <LineForm isConfigured={await isLineConfigured()} />
);

const GmoSection = async () => (
  <GmoForm isConfigured={await isGmoConfigured()} />
);
