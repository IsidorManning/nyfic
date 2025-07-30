import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { authenticateRequest } from '@/lib/supabaseServerClient';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export async function POST(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;

  const { sessionId } = await req.json();
  if (!sessionId) {
    return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });
  }

  try {
    const checkout = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription'],
    });
    if (checkout.subscription?.status !== 'active') {
      return NextResponse.json({ error: 'Subscription not active' }, { status: 400 });
    }

    const customerId = checkout.subscription?.customer || checkout.customer;
    const update = { plan: 'pro' };
    if (customerId) update.stripe_customer_id = customerId;

    const { data, err } = await supabase
      .from('subscriptions')
      .update(update)
      .eq('user_id', user.id);

    if (err) throw err

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Confirm subscription error:', err);
    return NextResponse.json({ error: 'Stripe error' }, { status: 500 });
  }
}