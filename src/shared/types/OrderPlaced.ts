export type OrderPlaced = { orderId: string; chain: string };
export type OrderPlacedReport = OrderPlaced & { hash: string };
