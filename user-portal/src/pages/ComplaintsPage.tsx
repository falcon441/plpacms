import { LoadError, Loading } from "@shared/components/content";
import { Card } from "@shared/components/ui/card";
import { useQuery } from "@shared/lib/api";
import type { Complaint } from "@shared/lib/types";
import { ComplaintTable, TitleCard } from "@/components/panel";

export function ComplaintsPage() {
  const { data, error, reload } = useQuery<Complaint[]>("/complaints");
  return (
    <>
      <TitleCard title="Your complaints" sub="You can have one open at a time." />
      {error ? <LoadError message={error.message} retry={reload} /> : data ? <ComplaintTable items={data} /> : <Card><Loading /></Card>}
    </>
  );
}
