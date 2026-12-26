import React from "react";
import { ensureUser } from "@/lib/ensure-user";
import Sidebar from "@/components/sidebar";
import ModalProvider from "@/providers/modal-provider";
import { geist } from "@/lib/fonts";
import NotificationBar from "@/components/notification-bar";

type Props = {
  children: React.ReactNode;
};

const Layout = async ({ children }: Props) => {
  await ensureUser();
  return (
    <ModalProvider>
      {/* <NotificationBar /> */}
      <div className={`${geist.className} flex h-dvh flex-col overflow-hidden md:flex-row`}>
        <Sidebar />
        <main className="min-h-0 min-w-0 flex-1 overflow-auto">{children}</main>
      </div>
    </ModalProvider>
  );
};

export default Layout;
