import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { supabase } from '@/lib/supabaseClient';

const stripe = new Stripe(process.env.SANDBOX_STRIPE_SECRET_KEY);

export async function POST(req) {
  const sig = req.headers.get('stripe-signature');
  const buf = await req.arrayBuffer();

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      Buffer.from(buf),
      sig,
      process.env.SANDBOX_STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('Webhook signature failed', err.message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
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
        await supabase
          .from('subscriptions')
          .update(update)
          .eq('stripe_customer_id', customer);
        break;
      }
      default:
        console.log(`Unhandled event type ${event.type}`);
    }
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Webhook handler failed', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}