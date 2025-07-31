import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { authenticateRequest } from '@/lib/supabaseServerClient';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-04-10',
});

export async function POST(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const customers = await stripe.customers.list({ email: auth.user.email, limit: 1 });
    const customerId = customers.data[0]?.id;
    if (!customerId) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const subs = await stripe.subscriptions.list({
      customer: customerId,
      status: 'active',
      limit: 1
    });

    const subscriptionId = subs.data[0]?.id;
    if (!subscriptionId) {
      return NextResponse.json({ error: 'No active subscription' }, { status: 404 });
    }

    await stripe.subscriptions.cancel(subscriptionId);

    await auth.supabase
      .from('subscriptions')
      .update({
        plan: 'free',
        status: 'canceled'
      })
      .eq('user_id', auth.user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Cancel subscription error:', err);
    return NextResponse.json({ error: 'Stripe error' }, { status: 500 });
  }
}