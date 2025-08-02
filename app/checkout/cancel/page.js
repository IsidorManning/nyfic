import Link from 'next/link';

export const metadata = {
  title: 'Checkout Canceled',
};

export default function CheckoutCancel() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-white">
      <h1 className="text-3xl font-bold text-pink mb-4">Checkout canceled</h1>
      <p className="mb-6 text-center">It looks like you didn&apos;t complete the purchase. You can try again whenever you&apos;re ready.</p>
      <Link href="/" className="text-pink underline">
        Return Home
      </Link>
    </div>
  );
}