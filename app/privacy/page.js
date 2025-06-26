import PrivacyBackLink from '@/components/privacy/PrivacyBackLink';

export const metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-black text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-pink">Privacy Policy & Terms of Service</h1>
        <p className='text-sm font-bold'>
          Last Updated: 21 June 2025 (06-21-2025)
        </p>
        <p>
          We use Sign in with Google and Github to authenticate users. We only access your name and
          email. We do not share your data with third parties.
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
        <h2 className="text-2xl font-semibold">Data We Collect</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>Authentication info (name, email via OAuth)</li>
          <li>Profile data (avatar, preferences, study logs)</li>
          <li>Additional profile or usage data stored via Supabase (study logs, preferences, etc.).</li>
          <li>Cookies & analytics (essential vs. optional)</li>
          <li>User-provided content (feedback, messages)</li>
        </ul>
        <h2 className="text-2xl font-semibold">How We Use the Data</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>Authenticating users via Google and GitHub OAuth and Supabase.</li>
          <li>Storing sessions or caching login tokens.</li>
          <li>Improving the app, providing user support and sending emails through services like Resend.</li>
        </ul>
        <h2 className="text-2xl font-semibold">Third-Party Sharing</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>Supabase hosts our database and processes user data on our behalf.</li>
          <li>If we send emails via a service such as Resend, your name and email may be shared with them.</li>
          <li>Google and GitHub is used for authentication and may set its own cookies.</li>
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
        <h2 className="text-2xl font-semibold">Cookies</h2>
        <ul className="list-disc list-outside space-y-2">
          <li>Essential cookies are required for authentication and site security.</li>
          <li>Optional cookies may be used for analytics to improve the app.</li>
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