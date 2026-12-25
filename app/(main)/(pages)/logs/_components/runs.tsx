"use client";
import ActivityFeed, { ListeningStatus } from "@/components/activity/activity-feed";
import { useActivity } from "@/components/activity/use-activity";

export default function Runs() {
  const { data, error } = useActivity();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Runs</h1>
        <ListeningStatus data={data} />
      </div>
      <ActivityFeed data={data} error={error} />
    </div>
  );
}
