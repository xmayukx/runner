import React from "react";
import { ensureUser } from "@/lib/ensure-user";
import Sidebar from "@/components/sidebar";
import InfoBar from "@/components/infobar";
import ModalProvider from "@/providers/modal-provider";
import NotificationBar from "@/components/notification-bar";

type Props = {
  children: React.ReactNode;
};

const Layout = async ({ children }: Props) => {
  await ensureUser();
  return (
    <ModalProvider>
      {/* <NotificationBar /> */}
      <div className="flex overflow-hidden h-screen">
        <Sidebar />
        <div className=" w-full">
          <InfoBar />
          {children}
        </div>
      </div>
    </ModalProvider>
  );
};

export default Layout;
