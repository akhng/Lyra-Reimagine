import { getSessionUser } from "@lyra/platform/auth/session";
import { myBusinesses } from "@lyra/platform/tenancy/context";
import { Bell } from "@/components/notifications/Bell";
import { LiveNotifications } from "@/components/notifications/LiveNotifications";
import { CustomerShell } from "@/components/portal/CustomerShell";
import { unreadConversations } from "@/features/messages/queries";
import { unreadCount } from "@/features/notifications/queries";

/**
 * The pet owner portal (ADR 0003). Any signed-in person can use it, staff
 * included. A signed-out guest can look around its guest pages (ADR 0014);
 * the proxy keeps them out of the rest.
 */
export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    return (
      <CustomerShell staff={false} guest>
        {children}
      </CustomerShell>
    );
  }
  const [businesses, unread, unreadMessages] = await Promise.all([myBusinesses(), unreadCount("customer"), unreadConversations({ customer: true })]);
  return (
    <CustomerShell staff={businesses.length > 0} unreadMessages={unreadMessages} bell={<Bell href="/me/notifications" count={unread} />}>
      <LiveNotifications userId={user.id} />
      {children}
    </CustomerShell>
  );
}
