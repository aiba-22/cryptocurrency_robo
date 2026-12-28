import { FormControlLabel, Switch } from "@mui/material";
import {
  IS_ENABLED,
  type IsEnabled,
} from "../../feature/automaticTrading/constants";

type ToggleOrderSwitchProps = {
  field: {
    value: IsEnabled;
    onChange: (value: IsEnabled) => void;
  };
  label: string;
};
const ToggleOrderSwitch: React.FC<ToggleOrderSwitchProps> = ({
  field,
  label,
}) => {
  const handleSwitchButtonClick = (e: React.ChangeEvent<HTMLInputElement>) => {
    field.onChange(e.target.checked ? IS_ENABLED.TRUE : IS_ENABLED.FALSE);
  };
  return (
    <FormControlLabel
      control={
        <Switch
          checked={field.value === IS_ENABLED.TRUE}
          onChange={handleSwitchButtonClick}
          color="secondary"
        />
      }
      label={label}
    />
  );
};
export default ToggleOrderSwitch;
