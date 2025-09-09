import PrivacyBackLink from '@/components/privacy/PrivacyBackLink';

export const metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-black text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-pink">Privacy Policy</h1>
        <p className='text-sm font-bold'>
          Last Updated: 9 September 2025 (9-9-2025)
        </p>
        <p>
          We use Sign in with Google and GitHub to authenticate users.
          Your name and email are stored in our Supabase database and
          are not shared with third parties.
        </p>
        <h2 className="text-2xl font-semibold">Data We Collect</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>Authentication info (name, email via OAuth)</li>
          <li>Profile data (avatar, preferences, study logs)</li>
          <li>Additional usage data stored via Supabase such as study logs and preferences</li>
          <li>AI conversation history and message counts</li>
          <li>Files you upload, stored in Supabase Buckets</li>
          <li>Subscription status and related Stripe identifiers</li>
          <li>Cookies & analytics (essential vs. optional)</li>
          <li>User-provided content (feedback, messages)</li>
          <li>Notion access tokens and imported content when you connect your workspace</li>
        </ul>
        <h2 className="text-2xl font-semibold">How We Use the Data</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>Authenticating users via Google and GitHub OAuth and Supabase.</li>
          <li>Storing sessions or caching login tokens.</li>
          <li>Providing AI mentor conversations and flashcard generation via OpenAI’s ChatGPT API.</li>
          <li>Tracking usage metrics to improve the app and personalize your learning experience.</li>
          <li>Processing subscription payments and renewals through Stripe.</li>
          <li>Allowing you to start or cancel your plan from the Settings page.</li>
          <li>Sending service-related emails through providers like Resend.</li>
          <li>Accessing connected Notion pages to import study material and generate flashcards.</li>
        </ul>


        <h2 className="text-2xl font-semibold">Legal Basis for Processing</h2>
        <p>
          We process your personal data only when we have a legal reason to do so. This may be
          {` `} <strong>your consent</strong>, the <strong>performance of a contract</strong> (for example, to deliver the service
          you have requested) or compliance with our <strong>legal obligations</strong>.
        </p>

        <h2 className="text-2xl font-semibold">AI Data Handling</h2>
        <p>
          Your conversation data is sent securely to OpenAI’s servers to generate responses. We do not use your
          prompts or files to train our own models or repurpose them for unrelated features.
        </p>

        <h2 className="text-2xl font-semibold">Data Retention</h2>
        <p>
          We retain your personal data while your account is active or as long as needed to provide our services.
          Deleting your account from the Settings page triggers removal of associated data within 30 days.
        </p>

        <h2 className="text-2xl font-semibold">Data Hosting & Transfers</h2>
        <p>
          Our Supabase database is hosted in the EU, which means your data is processed and stored within the
          European Economic Area. Some processors such as OpenAI and Stripe may store data in the United States,
          and we rely on their Data Processing Addendums and standard contractual clauses for these transfers.
        </p>

        <h2 className="text-2xl font-semibold">Third-Party Sharing</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>Supabase hosts our database and processes user data on our behalf.</li>
          <li>Supabase Buckets store your uploaded files.</li>
          <li>If we send emails via a service such as Resend, your name and email may be shared with them.</li>
          <li>OpenAI processes your messages to provide AI responses.</li>
          <li>Stripe handles subscription billing information.</li>
          <li>Google and GitHub are used for authentication and may set their own cookies.</li>
          <li>Notion receives requests for data from any workspace you connect; your use of Notion is governed by their own terms and privacy policy.</li>
        </ul>

        <h2 className="text-2xl font-semibold">User Rights</h2>
        <ul className="list-disc list-outside space-y-2">
          <li><strong>Access:</strong> You can request a copy of your personal data.</li>
          <li><strong>Rectification:</strong> You may correct inaccurate or incomplete data.</li>
          <li><strong>Erasure:</strong> (“Right to be forgotten”) You can request deletion of your data. To delete your account, navigate to Settings → Delete Account</li>
          <li><strong>Restriction:</strong> Request that we limit processing while a dispute is resolved.</li>
          <li><strong>Portability:</strong> You may receive your data in a structured, machine-readable format.</li>
          <li><strong>Withdraw Consent:</strong> If processing is based on consent, you can withdraw it anytime.</li>
          <li><strong>Opt-out of Sale:</strong> We do <em>not</em> sell your data; if we ever do, you’ll be able to opt out.</li>
          <li><strong>How to Exercise Rights:</strong> Email <a href="mailto:contact@nyfic.app">contact@nyfic.app</a> with “Privacy Request” in the subject. We’ll verify your identity (e.g. sending a confirmation link) and respond within 30 calendar days.</li>
        </ul>

        <h2 className="text-2xl font-semibold">Security Measures</h2>
        <p>We protect data using HTTPS, authentication checks and role-based access controls.</p>


        <h2 className="text-2xl font-semibold">AI Data Usage</h2>
        <p>
          AI features may personalize your experience using your study data, but only after you grant consent.
          You&apos;ll be asked the first time you use an AI feature, and you can change your choice in the
          settings page.
        </p>

        <h2 className="text-2xl font-semibold">Cookies</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>Essential cookies are required for authentication and site security.</li>
          <li>
            Optional analytics cookies help us understand usage patterns. We obtain your consent for these
            cookies through the banner displayed when you first visit the app.
          </li>
          <li>Supabase, Google and Resend may also set their own cookies.</li>
          <li>You can manage or delete cookies in your browser settings.</li>
        </ul>
        <h2 className="text-2xl font-semibold">Contact Us</h2>
        <p>
          Reach us at <a href="mailto:contact@nyfic.app" className="underline text-pink">contact@nyfic.app</a>
          {" "}with any questions about your data. To exercise any of your rights as a user, please email us at contact@nyfic.app with the subject ‘Data Request’. We may ask you to verify your identity; we’ll respond within 30 calendar days.
        </p>

        <p className="text-sm">
          This policy is a starting point for our team and will be updated as our service evolves.
        </p>
        <PrivacyBackLink />
      </div>
    </div>
  );
}