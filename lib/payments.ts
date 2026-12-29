import "server-only";

/**
 * Online payment needs a Moyasar account. Until then it is offered only in test
 * mode, which works only while the Edge Functions use the fake provider.
 */
export const onlinePaymentEnabled = () => process.env.PAYMENT_TEST_MODE === "true";
