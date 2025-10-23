import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createAdminSupabase } from '@/lib/supabase/admin';

// Ensure Node.js runtime (Stripe SDK requires Node, not Edge)
export const runtime = 'nodejs';

async function handleEvent(event, client, stripe) {
  const supabase = client;
  switch (event.type) {
    case 'checkout.session.completed': {
      try {
        const session = event.data.object;
        const customer = session.customer;
        const subscriptionId = session.subscription;
        if (!customer || !subscriptionId) break;

        // Retrieve subscription to get current period and status
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const currentPeriodEnd = subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000).toISOString()
          : null;

        // Try to update existing row by customer; if none, insert a new one
        const { data: existing, error: findErr } = await supabase
          .from('subscriptions')
          .select('id')
          .eq('stripe_customer_id', customer)
          .maybeSingle();

        if (findErr) {
          console.error('subscriptions lookup error', findErr);
        }

        if (existing?.id) {
          const { error: updErr } = await supabase
            .from('subscriptions')
            .update({
              stripe_subscription_id: subscriptionId,
              status: subscription.status,
              current_period_end: currentPeriodEnd,
            })
            .eq('id', existing.id);
          if (updErr) console.error('subscriptions update error', updErr);
        } else {
          const { error: insErr } = await supabase
            .from('subscriptions')
            .insert({
              stripe_customer_id: customer,
              stripe_subscription_id: subscriptionId,
              status: subscription.status,
              current_period_end: currentPeriodEnd,
            });
          if (insErr) console.error('subscriptions insert error', insErr);
        }
      } catch (e) {
        console.error('checkout.session.completed handler error', e);
      }
      break;
    }
    case 'invoice.paid': {
      const invoice = event.data.object;
      const customer = invoice.customer;
      if (!customer) break;
      await supabase
        .from('subscriptions')
        .update({
          status: 'active',
          current_period_end: new Date(invoice.current_period_end * 1000).toISOString(),
        })
        .eq('stripe_customer_id', customer);
      break;
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const sub = event.data.object;
      await supabase
        .from('subscriptions')
        .update({
          status: sub.status,
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
        })
        .eq('stripe_subscription_id', sub.id);
      break;
    }
    case 'customer.subscription.deleted': {
      const data = event.data.object;
      const customer = data.customer;
      if (!customer) break;
      await supabase
        .from('subscriptions')
        .update({
          status: 'canceled',
          plan: 'free'
        })
        .eq('stripe_customer_id', customer);
      break;
    }
    default:
      console.log(`Unhandled event type ${event.type}`);
  }
}

export async function POST(req) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const sig = req.headers.get('stripe-signature');
  const buf = await req.arrayBuffer();

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      Buffer.from(buf),
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature failed', err.message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    const supabase = createAdminSupabase();
    await handleEvent(event, supabase, stripe);
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Webhook handler failed', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
