/** What account deletion removes and what stays (ADR 0009). Shared by the account page and the public /delete-account page. */
export function DeletionFacts() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <h3 className="font-display text-lg font-semibold text-ink">Deleted straight away</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text">
          <li>Your sign-in, name and phone number</li>
          <li>Your pet profiles and their photos</li>
          <li>Your messages with salons</li>
          <li>Reviews you wrote, favourite salons and notifications</li>
        </ul>
      </div>
      <div>
        <h3 className="font-display text-lg font-semibold text-ink">Kept by the salon, no longer linked to you</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text">
          <li>Each salon&apos;s own customer record and grooming history for your visits</li>
          <li>Booking and payment records, which salons and Lyra Pet must keep for tax (generally five years)</li>
          <li>For staff: the appointments you worked, under your team name</li>
        </ul>
        <p className="mt-2 text-sm text-muted">To have a salon delete its records about you, contact the salon.</p>
      </div>
    </div>
  );
}
