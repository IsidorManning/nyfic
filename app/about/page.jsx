import Link from 'next/link';

export const metadata = {
  title: 'About Nyfic',
  description: "Learn about Nyfic's vision, and the community we're building together.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-black text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="space-y-4">
          <p className="text-sm uppercase text-pink font-bold">About</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-pink">Motivation is data. Nyfic helps you prove it to yourself.</h1>
          <p className="text-lg text-gray-200 leading-relaxed">
            Nyfic (pronounced “Nif-ic”) is my long-term commitment to help curious learners feel momentum every time they
            study. When you can see your effort, you stay motivated. That belief shapes every page of the app and every
            conversation with our community.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Meet the Founder</h2>
          <p className="leading-relaxed text-gray-200">
            My name is Isidor, I'm from Sweden, and I study mathematics, AI, and physics. I needed a calmer, data-rich way to track my own studying while
            balancing work, relationships, and rest. Each feature, every line of copy, and every customer reply comes from
            me—and from the stories you share about what keeps you learning.
          </p>
          <p className="leading-relaxed text-gray-200">
            My background spans community leadership, self-taught engineering, and plenty of late-night study sessions. Those
            experiences shaped Nyfic’s focus on clarity, compassion, and rituals that make progress obvious. When you reach
            out, you speak directly with the person shaping the roadmap.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Nyfic&apos;s Product Vision</h2>
          <p className="leading-relaxed text-gray-200">
            Motivation fades when progress is invisible. Nyfic keeps every session, topic, flashcard, and quiz connected so
            your study history reads like a story.
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li><span className="font-semibold text-white">Clarity over overwhelm:</span> Lightweight planning tools and thoughtful defaults make it easy to start a session.</li>
            <li><span className="font-semibold text-white">Support over shame:</span> Streaks, stats, and reflections are here to cheer you on, not scold you for being human.</li>
            <li><span className="font-semibold text-white">Evidence over guesswork:</span> When you can see time-on-task, topic coverage, and spaced reviews, motivation stops being a feeling and becomes data.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">How AI fits the mission</h2>
          <p className="leading-relaxed text-gray-200">
            Nyfic Pro doesn’t replace your tracker—it builds on it. AI reads the data you already trust and turns it into
            insights, smarter flashcards, and personalized guidance. If you love the motivation you get from tracking, Pro is
            the natural next step when you want the app to think alongside you.
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li><span className="font-semibold text-white">Grounded reflections:</span> Mentor conversations pull from your actual study history.</li>
            <li><span className="font-semibold text-white">Adaptive practice:</span> Flashcards and quizzes update based on what you’re reviewing.</li>
            <li><span className="font-semibold text-white">Personalized nudges:</span> Analytics surface wins, bottlenecks, and suggested focus areas automatically.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Community commitments</h2>
          <p className="leading-relaxed text-gray-200">
            A tracker is only as motivating as the people who believe in it. Nyfic is intentionally small and collaborative.
            We welcome learners studying for exams, building skills, or rekindling old passions.
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li><span className="font-semibold text-white">Kindness by default:</span> We assume good intent and celebrate progress in every form.</li>
            <li><span className="font-semibold text-white">Inclusive curiosity:</span> Bring your whole learning journey—academic, professional, or personal.</li>
            <li><span className="font-semibold text-white">Transparent pacing:</span> Roadmaps, pricing updates, and big decisions are shared openly so you can plan with confidence.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Promises to you</h2>
          <p className="leading-relaxed text-gray-200">
            Being a solo founder means listening carefully and moving intentionally. These promises keep Nyfic sustainable and
            aligned with the Motivation = Data philosophy:
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li>I read and respond to every member message—even if it takes a moment to give a thoughtful answer.</li>
            <li>Core tracking stays in the free tier. Paid plans are for AI features that take extra time and infrastructure.</li>
            <li>AI features remain opt-in, clearly explained, and grounded in our privacy commitments.</li>
            <li>Big shifts in pricing, features, or data practices are discussed with the community first.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Help shape what&apos;s next</h2>
          <p className="leading-relaxed text-gray-200">
            Nyfic grows through honest conversations with learners like you. If Motivation = Data resonates, I’d love to hear
            how you study and what keeps you going.
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li>Share your workflows and goals—every story informs the roadmap.</li>
            <li>Join community sessions and compare the rituals that keep you consistent.</li>
            <li>Invite a friend who needs accountability and build your motivation datasets together.</li>
            <li>Upgrade when the AI insights feel right for you, and tell me what to build next.</li>
          </ul>
          <p className="leading-relaxed text-gray-200">
            I read every note personally. Reach out at{' '}
            <Link href="mailto:contact@nyfic.app" className="underline text-pink font-semibold">
              contact@nyfic.app
            </Link>{' '}
            or inside the feedback portal in the app.
          </p>
        </section>

        <section className="space-y-4 border border-pink/40 rounded-xl p-6 bg-pink/5">
          <h2 className="text-2xl font-semibold text-pink">Thank you for being here</h2>
          <p className="leading-relaxed text-gray-200">
            Building Nyfic is a long game. If you&apos;re reading this, you already care about seeing your learning pay off.
            Keep collecting your data and celebrating the wins. I&apos;ll keep shipping the tools that make motivation measurable.
          </p>
        </section>
      </div>
    </div>
  );
}