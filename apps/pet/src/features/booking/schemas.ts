import { z } from "zod";

/** What a visitor submits on the booking page (validated here and again in the database). */
export const bookingInputSchema = z.object({
  locationId: z.uuid({ message: "chooseLocation" }),
  groomerId: z.union([z.literal(""), z.uuid()]).transform((v) => (v === "" ? null : v)),
  serviceIds: z.array(z.uuid()).min(1, "chooseAtLeastOne").max(5),
  startsAt: z.iso.datetime({ offset: true, message: "chooseTime" }),
  firstName: z.string().trim().min(1, "enterFirstName").max(80),
  lastName: z.string().trim().max(80),
  email: z.email("validEmailField").max(254),
  mobile: z.string().trim().regex(/^\+?[0-9 ]{8,20}$/, "enterMobileNumber"),
  petName: z.string().trim().min(1, "enterPetsName").max(60),
  species: z.enum(["dog", "cat", "other"]),
  size: z.enum(["", "toy", "small", "medium", "large", "giant"]).transform((v) => (v === "" ? null : v)),
  breed: z.string().trim().max(80),
  notes: z.string().trim().max(1000),
  marketingConsent: z.boolean(),
  agree: z.literal(true, { message: "agreeBookingPolicy" }),
  // Spam guards: a hidden field people never fill, and how long the form was open.
  website: z.string().max(0).optional(),
  openedAt: z.number(),
});
export type BookingInput = z.input<typeof bookingInputSchema>;

/** Database errors from the booking functions → what the visitor sees. */
export const BOOKING_ERRORS: Record<string, string> = {
  slot_unavailable: "sorryTimeWasJust",
  outside_window: "timeNoLongerAvailable",
  rate_limited: "tooManyBookingAttempts",
  online_off: "noOnlineBookings",
  invalid_services: "oneThoseServicesCant",
  invalid_email: "validEmail",
  invalid_mobile: "mobileRequired",
  too_late: "itsTooCloseAppointment",
  not_found: "weCouldntFindBooking",
};
