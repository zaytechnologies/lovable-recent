import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type PaystackCheckoutInput = {
  invoiceId?: string;
  quoteId?: string;
  projectId: string;
  amount: number;
  email: string;
  name: string;
  callbackPath: string;
};

export type PaystackVerifyInput = {
  reference: string;
};

export async function getPaystackSecretKey(): Promise<string> {
  const envKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (envKey) {
    return envKey;
  }

  const { data, error } = await supabaseAdmin
    .from("payment_settings")
    .select("paystack_secret_key")
    .single();

  if (error) {
    console.error("Error loading payment settings:", error);
    throw new Error("Unable to load Paystack secret key. Set PAYSTACK_SECRET_KEY or configure payment_settings in Supabase.");
  }

  const key = data?.paystack_secret_key?.trim();
  if (!key) {
    throw new Error("Paystack secret key is not configured. Set PAYSTACK_SECRET_KEY or configure payment_settings in Supabase.");
  }

  return key;
}

export async function createPaystackCheckout(input: PaystackCheckoutInput) {
  const secretKey = await getPaystackSecretKey();
  const appUrl =
    process.env.APP_URL || process.env.VITE_APP_URL || "http://localhost:4173";
  const callbackUrl = `${appUrl.replace(/\/$/, "")}${input.callbackPath}`;
  const reference = `paystack-${input.projectId}-${input.invoiceId ?? input.quoteId ?? "checkout"}-${Date.now()}`;
  const paymentAmount = Math.max(0, Math.round(input.amount * 100));

  const currency = process.env.PAYSTACK_CURRENCY?.trim().toUpperCase() || "NGN";
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: paymentAmount,
      currency,
      callback_url: callbackUrl,
      reference,
      metadata: {
        invoice_id: input.invoiceId,
        quote_id: input.quoteId,
        project_id: input.projectId,
        payer_name: input.name,
      },
    }),
  });

  const data = await response.json();
  if (!response.ok || !data?.status) {
    const message = data?.message || "Failed to initialize Paystack transaction.";
    throw new Error(`Paystack initialization failed: ${message}`);
  }

  return {
    authorizationUrl: data.data.authorization_url as string,
    reference,
    accessCode: data.data.access_code as string,
  };
}

export async function verifyPaystackTransaction(reference: string) {
  const secretKey = await getPaystackSecretKey();
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    },
  );

  const data = await response.json();
  if (!response.ok || !data?.status) {
    const message = data?.message || "Failed to verify Paystack transaction.";
    throw new Error(`Paystack verification failed: ${message}`);
  }

  const transaction = data.data;
  if (transaction.status !== "success") {
    throw new Error(`Paystack transaction status is ${transaction.status || "unknown"}`);
  }

  const metadata = transaction.metadata ?? {};
  const projectId = String(metadata.project_id ?? "");
  if (!projectId) {
    throw new Error("Paystack transaction metadata is missing project_id.");
  }

  const paymentAmount = Number(transaction.amount ?? 0);
  const amount = Math.max(0, Math.round(paymentAmount / 100));
  const invoiceId = metadata.invoice_id ? String(metadata.invoice_id) : undefined;

  let invoice: { id: string; amount: number; amount_paid: number; status: string } | null = null;
  if (invoiceId) {
    const { data: invoiceData, error: invoiceError } = await supabaseAdmin
      .from("invoices")
      .select("*")
      .eq("id", invoiceId)
      .single();

    if (invoiceError) {
      throw new Error(`Unable to load invoice for payment: ${invoiceError.message}`);
    }

    invoice = invoiceData;
  } else {
    const { data: invoiceData, error: invoiceError } = await supabaseAdmin
      .from("invoices")
      .select("*")
      .eq("project_id", projectId)
      .order("issued_at", { ascending: false })
      .limit(1)
      .single();

    if (!invoiceError && invoiceData) {
      invoice = invoiceData;
    }
  }

  async function updateInvoice(targetInvoice: {
    id: string;
    amount: number;
    amount_paid: number;
  }) {
    const settledAmount = Math.max(0, Number(targetInvoice.amount));
    const existingPaid = Number(targetInvoice.amount_paid ?? 0);
    const finalAmount = settledAmount > 0 ? settledAmount : amount;
    const newAmountPaid = Math.min(finalAmount, existingPaid + amount);
    const status = newAmountPaid >= finalAmount ? "Paid" : "Sent";

    const { error: updateError } = await supabaseAdmin
      .from("invoices")
      .update({
        amount: finalAmount,
        amount_paid: newAmountPaid,
        status,
      })
      .eq("id", targetInvoice.id);

    if (updateError) {
      throw new Error(`Unable to update invoice after payment: ${updateError.message}`);
    }

    return {
      invoiceId: targetInvoice.id,
      amount: finalAmount,
      amountPaid: newAmountPaid,
      status,
    };
  }

  if (invoice) {
    return updateInvoice(invoice);
  }

  const { data: inserted, error: insertError } = await supabaseAdmin
    .from("invoices")
    .insert({
      project_id: projectId,
      amount,
      amount_paid: amount,
      status: "Paid",
    })
    .select("*")
    .single();

  if (insertError || !inserted) {
    throw new Error(`Unable to create invoice after payment: ${insertError?.message ?? "unknown error"}`);
  }

  return {
    invoiceId: inserted.id,
    amount: inserted.amount,
    amountPaid: inserted.amount_paid,
    status: inserted.status,
  };
}
