import type { Metadata } from "next";
import { PayScreen } from "@/components/member/PayScreen";
import { MembersOnly } from "@/components/member/PortalPage";
import { MemberSignIn } from "@/components/member/SignIn";
import { loadAccountView } from "../load-view";

export const metadata: Metadata = { title: "Pay" };
// Always per request: it shows the signed-in member's own number, payments and proofs.
export const dynamic = "force-dynamic";

export default async function PayPage() {
  const { view, configured } = await loadAccountView(["money"]);
  if (!view) return <MemberSignIn configured={configured} />;
  if (!view.membership || !view.contributions) return <MembersOnly what="Pay" />;
  const c = view.contributions;
  return (
    <PayScreen
      memberNo={view.membership.memberNo}
      homeCurrency={c.currency}
      thisMonth={c.thisMonth}
      recent={c.items.slice(0, 5)}
      proofs={c.proofs.slice(0, 3)}
      fee={view.payment}
    />
  );
}
