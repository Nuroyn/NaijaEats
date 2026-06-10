export type DeliveryStatus = "available" | "accepted" | "picked-up" | "delivered";

export type DeliveryStop = {
  label: string;
  address: string;
  note: string;
};

export type DeliveryOffer = {
  id: string;
  reference: string;
  status: DeliveryStatus;
  restaurant: DeliveryStop & {
    name: string;
  };
  customer: DeliveryStop & {
    name: string;
    phone: string;
  };
  items: string[];
  pickupEta: string;
  dropoffEta: string;
  distanceKm: number;
  fare: number;
  tip: number;
  paymentStatus: string;
};
