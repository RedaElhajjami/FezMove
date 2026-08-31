"use client";

import { Bell } from "lucide-react";
import PageHeader from "../components/PageHeader";
import NotificationsView from "@/app/components/NotificationsView";

export default function DashboardNotificationsPage() {
  return (
    <div className="space-y-6 p-4 md:p-0">
      <PageHeader
        title="Notifications"
        description="Alertes reçues : incidents signalés par les chauffeurs, informations système."
        icon={Bell}
      />
      <div className="max-w-3xl">
        <NotificationsView />
      </div>
    </div>
  );
}
