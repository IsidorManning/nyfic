import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

export async function POST(req: Request) {
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;

  try {
    const customerParams: Stripe.CustomerListParams = { limit: 1 };
    if (user.email) {
      customerParams.email = user.email;
    }
    const customers = await stripe.customers.list(customerParams);
    const customerId = customers.data[0]?.id;
    if (!customerId) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const subs = await stripe.subscriptions.list({
      customer: customerId,
      status: 'active',
      limit: 1,
    });

    const subscriptionId = subs.data[0]?.id;
    if (!subscriptionId) {
      return NextResponse.json({ error: 'No active subscription' }, { status: 404 });
    }

    await stripe.subscriptions.cancel(subscriptionId);

    await supabase
      .from('subscriptions')
      .update({
        plan: 'free',
        status: 'canceled',
      })
      .eq('user_id', user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Cancel subscription error:', err);
    return NextResponse.json({ error: 'Stripe error' }, { status: 500 });
  }
}
