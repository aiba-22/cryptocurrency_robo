"use client";

import { useState } from "react";
import { Alert, TextField, Button, Box } from "@mui/material";
import { useForm, Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { saveGmo } from "@/app/setting/actions";
import { callAction } from "../callAction";
import { Snackbar } from "../SnackBar";

type GmoAccount = {
  apiKey: string;
  secretKey: string;
};

export const GmoForm = ({ isConfigured }: { isConfigured: boolean }) => {
  const { t } = useTranslation("translation", {
    keyPrefix: "gmo",
  });

  const [snackBarMessage, setSnackBarMessage] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GmoAccount>({
    defaultValues: {
      apiKey: "",
      secretKey: "",
    },
  });

  const showResult = (key: string, status: string) =>
    setSnackBarMessage(
      t(`${key}.${status}`, { defaultValue: t("systemError") })
    );

  const onSubmit = async (form: GmoAccount) => {
    const status = await callAction(() => saveGmo(form));
    if (status === "success") reset();
    showResult("save", status);
  };

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)}>
        {isConfigured && (
          <Alert severity="success">{t("form.configured")}</Alert>
        )}
        <Controller
          name="apiKey"
          control={control}
          rules={{ required: t("validation.required") }}
          render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              margin="normal"
              label={t("form.apiKeyLabel")}
              type="password"
              error={!!errors.apiKey}
              helperText={errors.apiKey?.message}
            />
          )}
        />

        <Controller
          name="secretKey"
          control={control}
          rules={{ required: t("validation.required") }}
          render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              margin="normal"
              label={t("form.secretKeyLabel")}
              type="password"
              error={!!errors.secretKey}
              helperText={errors.secretKey?.message}
            />
          )}
        />

        <Box mt={2} display="flex" justifyContent="flex-end">
          <Button
            type="submit"
            disabled={isSubmitting}
            variant="contained"
            color="primary"
          >
            {t("form.saveButton")}
          </Button>
        </Box>
      </form>

      {snackBarMessage && <Snackbar message={snackBarMessage} />}
    </>
  );
};
