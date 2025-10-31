import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import type { SupabaseClient, User } from '@supabase/supabase-js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

export async function POST(req: Request) {
  const auth = await authenticateRequest(req);

  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { supabase, user } = auth as { supabase: SupabaseClient; user: User };

  // Prevent creating multiple active subscriptions for the same user
  try {
    const { data: existing, error: subError } = await supabase
      .from('subscriptions')
      .select('status')
      .eq('user_id', user.id)
      .single();

    if (!subError && existing && ['active', 'trialing'].includes((existing as any).status)) {
      return NextResponse.json(
        { error: 'Active subscription already exists' },
        { status: 400 }
      );
    }
  } catch (err) {
    console.error('Subscription check failed:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }

  const origin = req.headers.get('origin') || process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:3000';

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [
        {
          price: process.env.STRIPE_PRO_PLAN_PRICE_ID as string,
          quantity: 1,
        },
      ],
      customer_email: user.email!,
      client_reference_id: user.id,
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout/cancel`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Create checkout session error:', err);
    return NextResponse.json({ error: 'Stripe error' }, { status: 500 });
  }
}

