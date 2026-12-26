// Import Dependencies
import PropTypes from "prop-types";
import { UserIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Avatar } from "components/ui";

// ----------------------------------------------------------------------

const colors = ["primary", "secondary", "info", "success", "warning", "error"];

/** A person's avatar: initials of their display name, or a user icon in a color picked from the address. */
export function WalletAvatar({
  address,
  name,
  size = 9,
  iconClassName = "size-5",
  ...rest
}) {
  if (name)
    return <Avatar size={size} name={name} initialColor="auto" {...rest} />;
  const color = colors[parseInt(address?.slice(-2) || "0", 16) % colors.length];
  return (
    <Avatar size={size} initialColor={color} {...rest}>
      <UserIcon className={iconClassName} />
    </Avatar>
  );
}

WalletAvatar.propTypes = {
  address: PropTypes.string,
  name: PropTypes.string,
  size: PropTypes.number,
  iconClassName: PropTypes.string,
};
