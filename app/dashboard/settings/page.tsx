"use client";

import { Settings } from "lucide-react";
import PageHeader from "../components/PageHeader";
import AccountSettings from "@/app/components/AccountSettings";
import PushToggle from "@/app/user/components/PushToggle";
import AdminAppSettings from "./AdminAppSettings";

export default function DashboardSettingsPage() {
  return (
    <div className="space-y-6 p-4 md:p-0">
      <PageHeader
        title="Parametres"
        description="Compte administrateur et configuration de l'application."
        icon={Settings}
      />
      <div className="max-w-3xl space-y-6">
        <AdminAppSettings />
        <AccountSettings pushToggle={<PushToggle />} />
      </div>
    </div>
  );
}
