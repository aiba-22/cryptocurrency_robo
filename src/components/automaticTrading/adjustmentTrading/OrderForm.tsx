import {
  Grid,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  FormHelperText,
  Typography,
} from "@mui/material";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { CryptocurrencyAdjustmentOrderForm } from "./AdjustmentTradingForm";

type OrderFormProps = {
  control: Control<CryptocurrencyAdjustmentOrderForm>;
  errors: FieldErrors<CryptocurrencyAdjustmentOrderForm>;
};

const percentOptions = Array.from({ length: 100 }, (_, i) => i + 1);

export const OrderForm: React.FC<OrderFormProps> = ({ control, errors }) => {
  const { t } = useTranslation("translation", {
    keyPrefix: "adjustmentTrading.orderForm",
  });
  return (
    <>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Controller
            name={"basePrice"}
            control={control}
            rules={{
              required: t("validation.required"),
              min: { value: 0.001, message: t("validation.minValue") },
            }}
            render={({ field }) => (
              <TextField
                {...field}
                label={t("basePriceLabel")}
                type="number"
                inputProps={{ step: 0.001 }}
                fullWidth
                error={!!errors.basePrice}
                helperText={errors.basePrice?.message}
                onChange={(e) =>
                  field.onChange(
                    e.target.value === "" ? undefined : Number(e.target.value)
                  )
                }
                value={field.value ?? ""}
              />
            )}
          />
        </Grid>

        <Grid item xs={12}>
          <Typography
            variant="subtitle1"
            sx={{ mt: 2, mb: 1, fontWeight: "bold" }}
          >
            {t("buySectionLabel")}
          </Typography>
        </Grid>

        <Grid item xs={6}>
          <PercentSelect
            name="buyPriceAdjustmentRate"
            control={control}
            errors={errors}
          />
        </Grid>

        <Grid item xs={6}>
          <PercentSelect
            name="buyVolumeAdjustmentRate"
            control={control}
            errors={errors}
          />
        </Grid>

        <Grid item xs={12}>
          <Typography
            variant="subtitle1"
            sx={{ mt: 3, mb: 1, fontWeight: "bold" }}
          >
            {t("sellSectionLabel")}
          </Typography>
        </Grid>

        <Grid item xs={6}>
          <PercentSelect
            name="sellPriceAdjustmentRate"
            control={control}
            errors={errors}
          />
        </Grid>

        <Grid item xs={6}>
          <PercentSelect
            name="sellVolumeAdjustmentRate"
            control={control}
            errors={errors}
          />
        </Grid>
      </Grid>
    </>
  );
};

type PercentSelectProps = OrderFormProps & {
  name:
    | "buyPriceAdjustmentRate"
    | "buyVolumeAdjustmentRate"
    | "sellPriceAdjustmentRate"
    | "sellVolumeAdjustmentRate";
};

const PercentSelect = ({ name, control, errors }: PercentSelectProps) => {
  const { t } = useTranslation("translation", {
    keyPrefix: "adjustmentTrading.orderForm",
  });
  const label = t(`${name}Label`);

  return (
    <Controller
      name={name}
      control={control}
      rules={{ required: t("validation.required") }}
      render={({ field }) => (
        <FormControl fullWidth error={!!errors[name]}>
          <InputLabel>{label}</InputLabel>
          <Select
            // 0.07 * 100 が 7.000000000000001 になり選択肢と一致しないのを防ぐ
            value={field.value ? Math.round(field.value * 100) : ""}
            label={label}
            onChange={(e) => field.onChange(Number(e.target.value) / 100)}
          >
            {percentOptions.map((p) => (
              <MenuItem key={p} value={p}>
                {p}%
              </MenuItem>
            ))}
          </Select>
          <FormHelperText>{errors[name]?.message}</FormHelperText>
        </FormControl>
      )}
    />
  );
};
