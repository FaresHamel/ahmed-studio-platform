import { RoleGuard } from "@/components/auth/RoleGuard";

import OperationsContainer from "@/containers/dashboard/admin/operations/OperationsContainer";

export default function OperationsPage() {
  return (
    <RoleGuard allow={["admin"]}>
      <OperationsContainer />
    </RoleGuard>
  );
}
