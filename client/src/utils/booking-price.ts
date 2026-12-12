const MAX_TICKET_PRICE = 9_999_999_999.99;

const MAX_TICKETS = 2_147_483_647;

export function calculateBookingTotal(
  ticketPrice: number,
  tickets: number
): string {
  if (
    !Number.isFinite(ticketPrice) ||
    ticketPrice < 0 ||
    ticketPrice > MAX_TICKET_PRICE
  ) {
    throw new Error("Invalid ticket price");
  }

  if (
    !Number.isInteger(tickets) ||
    tickets < 1 ||
    tickets > MAX_TICKETS
  ) {
    throw new Error("Invalid ticket quantity");
  }

  // Convert the price into integer paise.
  const [rupees, paise] =
    ticketPrice.toFixed(2).split(".");

  const priceInPaise =
    BigInt(rupees) * 100n + BigInt(paise);

  const totalInPaise =
    priceInPaise * BigInt(tickets);

  const totalRupees = totalInPaise / 100n;

  const remainingPaise = totalInPaise % 100n;

  return `${totalRupees}.${remainingPaise
    .toString()
    .padStart(2, "0")}`;
}

export function formatBookingPrice(
  amount: string
): string {
  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new Error("Invalid booking amount");
  }

  const [rupees, paise = ""] =
    amount.split(".");

  const formattedRupees =
    new Intl.NumberFormat("en-IN").format(
      BigInt(rupees)
    );

  return `₹${formattedRupees}.${paise.padEnd(2, "0")}`;
}