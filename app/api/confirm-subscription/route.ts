import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type SubscriptionUpdate = Record<string, unknown>;

type ExtendedSubscription = Stripe.Subscription & {
  current_period_end?: number | null;
};

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

export async function POST(req: Request) {
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;

  const body = (await req.json()) as { sessionId?: string };
  const { sessionId } = body;
  if (!sessionId) {
    return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });
  }

  try {
    const checkout = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription'],
    });
    const subscriptionData = checkout.subscription;

    if (
      !subscriptionData ||
      typeof subscriptionData !== 'object' ||
      !('status' in subscriptionData)
    ) {
      return NextResponse.json(
        { error: 'Subscription not active' },
        { status: 400 }
      );
    }

    const subscription = subscriptionData as ExtendedSubscription;
    if (!['active', 'trialing'].includes(subscription.status)) {
      return NextResponse.json(
        { error: 'Subscription not active' },
        { status: 400 }
      );
    }

    const update: SubscriptionUpdate = {
      plan: 'pro',
      stripe_customer_id: checkout.customer,
      stripe_subscription_id: subscription.id,
      status: subscription.status,
    };

    const currentPeriodEnd = subscription.current_period_end;
    if (typeof currentPeriodEnd === 'number') {
      update.current_period_end = new Date(
        currentPeriodEnd * 1000
      ).toISOString();
    }

    await supabase.from('subscriptions').update(update).eq('user_id', user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Confirm subscription error:', err);
    return NextResponse.json({ error: 'Stripe error' }, { status: 500 });
  }
}
