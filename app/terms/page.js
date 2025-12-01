import PrivacyBackLink from '@/components/privacy/PrivacyBackLink';

export const metadata = {
  title: 'Terms of Service',
};

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-black text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-pink">Terms of Service</h1>
        <p className='text-sm font-bold'>
          Last Updated: 9 September 2025 (9-9-2025)
        </p>

        <h2 className="text-2xl font-semibold">Acceptance of Terms</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>By accessing or using Nyfic.app (the “Service”), whether through the website on your desktop, mobile, or any related software, you (“you” or “User”) agree to be bound by these Terms of Service (“Terms”). If you do not agree to all of these Terms, you may not access or use the Service.</li>
          <li>We may modify these Terms at any time. When changes are made, we’ll update the “Last Updated” date above and notify you. Continued use of the Service after notice constitutes acceptance of the revised Terms.</li>
        </ul>
        <h3 className="text-xl font-semibold">Age Requirement & Parental Consent</h3>
        <ul className="list-disc list-outside space-y-2">
          <li>If you are under 13 (U.S.) or under 16 (EU/EEA), you must obtain verifiable parental permission before providing us with any personal data.</li>
          <li>Parents may review or delete their child’s data by contacting us at contact@nyfic.app.</li>
        </ul>

        <h2 className="text-2xl font-semibold">Use of the Service</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>You may only use the Service for lawful purposes and in accordance with these Terms. You are responsible for any content you upload or generate.</li>
          <li>AI features are provided via OpenAI’s ChatGPT API and learn from your study data. Responses may be inaccurate or incomplete, so always verify important information.</li>
          <li>We reserve the right to suspend or terminate accounts that violate these Terms or misuse the Service.</li>
        </ul>

        <h2 className="text-2xl font-semibold">Third-Party Services</h2>
        <p>
          The Service integrates with authentication providers such as Google, GitHub, Notion, and Discord solely for OAuth sign-in. These providers issue us tokens containing your basic profile so we can verify your identity. Any data that flows through their services remains subject to their respective terms and privacy policies.
        </p>

        <h2 className="text-2xl font-semibold">Cookies and Essential Technologies</h2>
        <p>
          We rely on strictly necessary cookies and similar technologies provided through Supabase to support core features such as authentication, real-time updates, and server-side rendering. These essential tools help the app function and are not used for advertising, analytics, marketing, or A/B testing.
        </p>

        <h2 className="text-2xl font-semibold">User Research Communications</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>By creating an account, you agree that Nyfic may occasionally contact you by email for user research purposes, such as requesting feedback on new features, usability, or product direction.</li>
          <li>These communications will never be promotional marketing. You can opt out at any time by replying to the email or contacting us at support@nyfic.app</li>
        </ul>

        <h2 className="text-2xl font-semibold">Ownership of Content</h2>
        <p>
          You retain all rights to the content you upload or create while using the Service. By submitting content,
          you grant us a limited license to process and display it solely for the purpose of operating and improving the Service.
        </p>
        <h2 className="text-2xl font-semibold">Subscriptions and Billing</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>Paid plans are billed through Stripe. Current prices are displayed on the Pricing page.</li>
          <li>You can start or cancel a subscription from the Settings page at any time. Cancellation stops future charges immediately.</li>
          <li>No refunds are provided for partial billing periods.</li>
        </ul>

        <h2 className="text-2xl font-semibold">Termination</h2>
        <p>
          We may suspend or terminate your access to the Service immediately and without prior notice if you violate these Terms. Upon termination, your right to use the Service will cease at once.
        </p>
        <h2 className="text-2xl font-semibold">Limitation of Liability</h2>
        <p>
          To the fullest extent, Nyfic disclaims all warranties—express or implied—including merchantability,
          fitness for a particular purpose and non-infringement. Nyfic will not be liable for indirect, incidental or consequential
          damages arising from your use of the Service or reliance on AI-generated content.
        </p>
        <h2 className="text-2xl font-semibold">Contact Us</h2>
        <p>
          Reach us at <a href="mailto:contact@nyfic.app" className="underline text-pink">contact@nyfic.app</a> with any questions.
        </p>
        <PrivacyBackLink />
      </div>
    </div>
  );
}
