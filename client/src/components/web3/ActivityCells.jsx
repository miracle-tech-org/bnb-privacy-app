// Import Dependencies
import dayjs from "dayjs";
import PropTypes from "prop-types";

// Local Imports
import { Avatar, Badge } from "components/ui";
import { useLocaleContext } from "app/contexts/locale/context";
import { activityTypes, getActivity } from "constants/activity.constant";

// ----------------------------------------------------------------------

// Table cells for logged transactions, in the template's crypto activity table style.

export function ActivityCell({ getValue }) {
  const a = getActivity(getValue());
  return (
    <div className="flex items-center space-x-4">
      <Avatar
        classNames={{ display: "rounded-lg" }}
        initialColor={activityTypes[a.type]?.color ?? "neutral"}
        size={9}
      >
        <a.Icon className="size-5" />
      </Avatar>
      <div>
        <p className="dark:text-dark-100 truncate font-medium text-gray-800">
          {a.title}
        </p>
        <p className="dark:text-dark-300 mt-0.5 text-xs text-gray-400">
          {a.description}
        </p>
      </div>
    </div>
  );
}

export function ActionCell({ getValue }) {
  const a = getActivity(getValue());
  return (
    <Badge
      color={activityTypes[a.type]?.color ?? "neutral"}
      variant="soft"
      className="rounded-full"
    >
      {getValue()}
    </Badge>
  );
}

export function DateCell({ getValue }) {
  const { locale } = useLocaleContext();
  const v = getValue();
  if (!v) return <span>—</span>;
  return <span>{dayjs(v).locale(locale).format("ddd, DD MMM - HH:mm")}</span>;
}

const cellProps = { getValue: PropTypes.func, row: PropTypes.object };
ActivityCell.propTypes = cellProps;
ActionCell.propTypes = cellProps;
DateCell.propTypes = cellProps;
