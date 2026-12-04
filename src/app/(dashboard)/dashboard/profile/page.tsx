import { RoleGuard } from "@/components/auth/RoleGuard";

import AccountProfileContainer from "@/containers/dashboard/account/AccountProfileContainer";

export default function AccountProfilePage() {
  return (
    <RoleGuard allow={["admin", "operator", "client"]}>
      <AccountProfileContainer />
    </RoleGuard>
  );
}
