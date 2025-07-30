import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase } from '@/lib/supabaseClient';

export async function handleEvent(event, client = supabase) {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'invoice.paid': {
      const data = event.data.object;
      const customer = data.customer;
      if (!customer) break;
      const update = {
        status: 'active',
        current_period_end: new Date(data.current_period_end * 1000).toISOString(),
      };
      await client
        .from('subscriptions')
        .update(update)
        .eq('stripe_customer_id', customer);
      break;
    }
    case 'customer.subscription.deleted': {
      const data = event.data.object;
      const customer = data.customer;
      if (!customer) break;
      const update = {
        status: 'canceled',
        plan: 'free'
      };
      await client
        .from('subscriptions')
        .update(update)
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
    await handleEvent(event);
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Webhook handler failed', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}