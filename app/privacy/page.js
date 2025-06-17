import PrivacyBackLink from '@/components/privacy/PrivacyBackLink';

export const metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-black text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-pink">Privacy Policy & Terms of Service</h1>
        <p>
          We use Sign in with Google to authenticate users. We only access your name and
          email. We do not share your data with third parties.
        </p>
        <h2 className="text-2xl font-semibold">Data We Collect</h2>
        <ul className="list-disc list-inside space-y-2">
          <li>Email address, name and other details received from Google login.</li>
          <li>Additional profile or usage data stored via Supabase (study logs, preferences, etc.).</li>
          <li>Feedback form submissions or other communications.</li>
        </ul>
        <h2 className="text-2xl font-semibold">How We Use the Data</h2>
        <ul className="list-disc list-inside space-y-2">
          <li>Authenticating users via Google OAuth and Supabase.</li>
          <li>Storing sessions or caching login tokens.</li>
          <li>Improving the app, providing user support and sending emails through services like Resend.</li>
        </ul>
        <h2 className="text-2xl font-semibold">Third-Party Sharing</h2>
        <ul className="list-disc list-inside space-y-2">
          <li>Supabase hosts our database and processes user data on our behalf.</li>
          <li>If we send emails via a service such as Resend, your name and email may be shared with them.</li>
          <li>Google is used for authentication and may set its own cookies.</li>
        </ul>
        <h2 className="text-2xl font-semibold">User Rights</h2>
        <ul className="list-disc list-inside space-y-2">
          <li>You can request access to or deletion of your data.</li>
          <li>You may opt out of non-essential communications.</li>
          <li>If you reside where specific privacy laws apply (e.g., GDPR or CCPA), you may exercise those rights by contacting us.</li>
        </ul>
        <h2 className="text-2xl font-semibold">Security Measures</h2>
        <p>We protect data using HTTPS, authentication checks and role-based access controls.</p>
        <h2 className="text-2xl font-semibold">Cookies</h2>
        <ul className="list-disc list-inside space-y-2">
          <li>Essential cookies are required for authentication and site security.</li>
          <li>Optional cookies may be used for analytics to improve the app.</li>
          <li>Supabase, Google and Resend may also set their own cookies.</li>
          <li>You can manage or delete cookies in your browser settings.</li>
        </ul>
        <h2 className="text-2xl font-semibold">Contact Us</h2>
        <p>
          Reach us at <a href="mailto:privacy@stydis.example" className="underline text-pink">privacy@stydis.example</a>
          {" "}with any questions about your data.
        </p>
        <p className="text-sm">
          This policy is a starting point for our team and will be updated as our service evolves.
        </p>
        <PrivacyBackLink />
      </div>
    </div>
  );
}