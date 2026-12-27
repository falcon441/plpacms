import { Facts } from "@shared/components/content";
import { Card } from "@shared/components/ui/card";
import { TitleCard } from "@/components/panel";
import { useSession } from "@/lib/session";

export function ProfilePage() {
  const u = useSession().user!;
  return (
    <>
      <TitleCard title="Profile" sub="Your name and CNIC cannot be changed once NADRA has confirmed them." />
      <Card><Facts columns items={[["Name", `${u.firstName} ${u.lastName}`], ["CNIC", u.cnicMasked], ["CNIC check", "Confirmed with NADRA"], ["Mobile", u.mobile], ["Email", u.email], ["Password", "Hidden"]]} /></Card>
    </>
  );
}
