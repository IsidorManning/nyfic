import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createAdminSupabase } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Stripe SDK at module scope; allow optional pin via env for TS safety
const stripeConfig: Stripe.StripeConfig = {};
if (process.env.STRIPE_API_VERSION) {
  // Allow any string here to avoid TS narrowing issues if your version is newer
  (stripeConfig as any).apiVersion = process.env.STRIPE_API_VERSION;
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? 'sk_missing', stripeConfig);

// Helpers
function asIsoOrNull(unixOrNull: number | null | undefined): string | null {
  if (unixOrNull == null) return null;
  const d = new Date(unixOrNull * 1000);
  return isNaN(d.getTime()) ? null : d.toISOString();
}
function asCustomerId(c: string | { id?: string } | null | undefined): string | null {
  if (!c) return null;
  return typeof c === 'string' ? c : c.id ?? null;
}
function asSubId(s: string | { id?: string } | null | undefined): string | null {
  if (!s) return null;
  return typeof s === 'string' ? s : s.id ?? null;
}

async function handleEvent(event: Stripe.Event, client: ReturnType<typeof createAdminSupabase>, stripeClient: Stripe) {
  const supabase = client;
  switch (event.type) {
    case 'checkout.session.completed': {
      try {
        const session = event.data.object as any;
        const customerId = asCustomerId(session?.customer);
        const subscriptionId = asSubId(session?.subscription);
        if (!customerId || !subscriptionId) break;

        // Retrieve subscription to get current period and status
        let subscription: Stripe.Subscription | null = null;
        try {
          subscription = await stripeClient.subscriptions.retrieve(subscriptionId);
        } catch (e) {
          console.error('Stripe retrieve subscription failed', { subscriptionId, error: e });
        }

        // Update existing by customer; else insert
        const { data: existing, error: findErr } = await supabase
          .from('subscriptions')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .maybeSingle();
        if (findErr) console.error('subscriptions lookup error', findErr);

        if (existing?.id) {
          const { error: updErr } = await supabase
            .from('subscriptions')
            .update({
              stripe_subscription_id: subscriptionId,
              status: subscription?.status ?? 'active',
            })
            .eq('id', existing.id);
          if (updErr) console.error('subscriptions update error', updErr);
        } else {
          const { error: insErr } = await supabase
            .from('subscriptions')
            .insert({
              stripe_customer_id: customerId,
              stripe_subscription_id: subscriptionId,
              status: subscription?.status ?? 'active',
            });
          if (insErr) console.error('subscriptions insert error', insErr);
        }
      } catch (e) {
        console.error('checkout.session.completed handler error', e);
      }
      break;
    }
    case 'invoice.paid': {
      try {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = asCustomerId(invoice.customer as any);
        if (!customerId) break;
        const currentPeriodEnd = asIsoOrNull(invoice.period_end);
        const { error } = await supabase
          .from('subscriptions')
          .update({ status: 'active', current_period_end: currentPeriodEnd })
          .eq('stripe_customer_id', customerId);
        if (error) console.error('invoice.paid update error', error);
      } catch (e) {
        console.error('invoice.paid handler error', e);
      }
      break;
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      try {
        const sub = event.data.object as Stripe.Subscription;
        const { error } = await supabase
          .from('subscriptions')
          .update({ status: sub.status })
          .eq('stripe_subscription_id', sub.id);
        if (error) console.error('subscription upsert error', error);
      } catch (e) {
        console.error('customer.subscription.* handler error', e);
      }
      break;
    }
    case 'customer.subscription.deleted': {
      try {
        const data = event.data.object as Stripe.Subscription;
        const customerId = asCustomerId(data.customer as any);
        if (!customerId) break;
        const { error } = await supabase
          .from('subscriptions')
          .update({ status: 'canceled', plan: 'free' })
          .eq('stripe_customer_id', customerId);
        if (error) console.error('subscription delete update error', error);
      } catch (e) {
        console.error('customer.subscription.deleted handler error', e);
      }
      break;
    }
    default:
      console.log(`Unhandled event type ${event.type}`);
  }
}

export async function POST(req: Request) {
  const sig = req.headers.get('stripe-signature');
  const raw = await req.arrayBuffer();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error('Missing STRIPE_WEBHOOK_SECRET');
    // Cannot verify signature; return 400 to prompt correct config
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(Buffer.from(raw), sig as string, webhookSecret);
  } catch (err: any) {
    console.error('Webhook signature failed', err?.message || err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    const supabase = createAdminSupabase();
    await handleEvent(event, supabase, stripe);
  } catch (err) {
    // Log but do not fail delivery; Stripe will retry on 5xx, which we want to avoid
    console.error('Webhook handler failed (non-fatal)', err);
  }

  // Always acknowledge after verification to avoid repeated retries
  return NextResponse.json({ received: true });
}
