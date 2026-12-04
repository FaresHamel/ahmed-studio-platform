import { RoleGuard } from "@/components/auth/RoleGuard";

import AccountSettingsContainer from "@/containers/dashboard/account/AccountSettingsContainer";

export default function AccountSettingsPage() {
  return (
    <RoleGuard allow={["admin", "operator", "client"]}>
      <AccountSettingsContainer />
    </RoleGuard>
  );
}
