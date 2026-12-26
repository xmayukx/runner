"use client";
import ActivityFeed, { ListeningStatus } from "@/components/activity/activity-feed";
import { useActivity } from "@/components/activity/use-activity";
import { Page } from "@/components/global/page";

export default function Runs() {
  const { data, error } = useActivity();
  return (
    <Page title="Runs" description={<ListeningStatus data={data} />}>
      <ActivityFeed data={data} error={error} />
    </Page>
  );
}
