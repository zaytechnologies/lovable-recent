import { createServerFn } from "@tanstack/react-start";
import { createPaystackCheckout, verifyPaystackTransaction } from "@/utils/payments.server";

export const initializePaystackCheckout = createServerFn({ method: "POST" })
  .inputValidator((data: {
    invoiceId?: string;
    quoteId?: string;
    projectId: string;
    amount: number;
    email: string;
    name: string;
    callbackPath: string;
  }) => data)
  .handler(async ({ data }) => {
    return createPaystackCheckout(data);
  });

export const confirmPaystackTransaction = createServerFn({ method: "POST" })
  .inputValidator((data: { reference: string }) => data)
  .handler(async ({ data }) => {
    return verifyPaystackTransaction(data.reference);
  });
