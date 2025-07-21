import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { authenticateRequest } from '@/lib/supabaseServerClient';

const stripe = new Stripe(process.env.SANDBOX_STRIPE_SECRET_KEY);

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

    await supabase
      .from('user_roles')
      .update({ role: 'pro' })
      .eq('user_id', user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Confirm subscription error:', err);
    return NextResponse.json({ error: 'Stripe error' }, { status: 500 });
  }
}