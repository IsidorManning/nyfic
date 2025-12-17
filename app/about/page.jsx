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
          <p className="text-sm uppercase text-pink font-bold">Vision</p>

          <h1 className="text-3xl sm:text-4xl font-bold text-pink">Nyfic is built around a simple belief: learning isn’t something to optimize. It’s something to live inside.</h1>
          {/* <h1 className="text-3xl sm:text-4xl font-bold text-pink">(2) Nyfic is built around a simple belief: studying isn’t about productivity. It’s about life-long learning led by curiosity.</h1> */}

          <p className="text-lg text-gray-200 leading-relaxed">
            Nyfic is my long-term commitment to help curious learners feel momentum every time they
            study. When you can see your effort, you stay motivated. And that belief shapes every page of the app and every
            conversation with our community.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Meet the Founder (Me)</h2>
          <p className="leading-relaxed text-gray-200">
            My name is Isidor, I'm from Sweden, and I study mathematics, AI, and physics. I built Nyfic because I needed a calmer, more minimalistic study app that isn't disconnected. Most study tools today are disconnected and I used to juggle 4-6 different tools for timers, pomodoro, topic tracking, AI mentoring, flashcards, and so on...
            Each feature, every line of copy, and every customer reply comes from me.
          </p>
          <p className="leading-relaxed text-gray-200">
            On top of that, one problem I see today is that AI isn't grounded in your actual study data. Most study tools just add AI as a gimmick or a wrapper that isn't actually useful. So I wanted to build something where AI is actually useful and works with your real data. An AI mentor that learns with you and not for you.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Nyfic&apos;s Product Vision</h2>
          <p className="leading-relaxed text-gray-200">
            Motivation fades when progress is invisible. Nyfic keeps every session, topic, flashcard, and quiz connected so
            your study history reads like a story. And when you're ready for more, AI mentoring build on the data you already trust.
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li><span className="font-semibold text-white">Clarity:</span> Lightweight planning tools and thoughtful defaults make it easy to start a session.</li>
            <li><span className="font-semibold text-white">Support:</span> Streaks, stats, and reflections are here to cheer you on, not scold you for being human.</li>
            <li><span className="font-semibold text-white">Evidence:</span> When you can see time-on-task, topic coverage, and spaced reviews, motivation stops being a feeling and becomes data.</li>
            <li><span className="font-semibold text-white">Growth:</span> AI mentoring designed to help you draw valuable insights from your trusted data.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">How AI fits the mission</h2>
          <p className="leading-relaxed text-gray-200">
            I want all data sources from Nyfic to be connected by AI features. It reads the data you collect and turns it into
            insights, smarter flashcards, and actually personalized guidance. If you love the motivation you get from tracking, then I want the AI to be
            the natural next step: to have a mentor that think alongside you on your learning journey.
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li><span className="font-semibold text-white">Grounded reflections:</span> Mentor conversations pull from your actual study history.</li>
            <li><span className="font-semibold text-white">Adaptive practice:</span> Flashcards and quizzes update based on what you’re reviewing.</li>
            <li><span className="font-semibold text-white">Personalized nudges:</span> Analytics surface wins, bottlenecks, and suggested focus areas automatically.</li>
            <li><span className="font-semibold text-white">Conversational:</span> It should feel as if you're "talking to your study data". No bombarding you with statistics and plots!</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Community commitments</h2>
          <p className="leading-relaxed text-gray-200">
            A tracker is only as motivating as the people who believe in it. I am at heart a student, a curious person who loves learning about stuff! Nyfic is collaborative.
            I welcome learners studying for exams, building skills, or rekindling old passions. It doesn't matter as long as you're curious.
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li><span className="font-semibold text-white">Kindness by default:</span> We assume good intent and celebrate progress in every form.</li>
            <li><span className="font-semibold text-white">Feedback:</span>I see all users of Nyfic as co-builders. Feedback is the most important thing for me. I don't want to just ship features. I want to make this the most useful, modern study app, and this can only be achieved through collaborating with you. You help me shape the app.</li>
            <li><span className="font-semibold text-white">Inclusive curiosity:</span> Bring your whole learning journey—academic, professional, or personal.</li>
            <li><span className="font-semibold text-white">Transparent pacing:</span> Roadmaps, pricing updates, and big decisions are shared openly so you can plan with confidence.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Promises to you</h2>
          <p className="leading-relaxed text-gray-200">
            Being a solo founder means listening carefully and moving intentionally. These promises keep Nyfic sustainable and
            aligned with the "Motivation = Data" philosophy:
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
            Nyfic grows through honest conversations with learners like you. I’d love to hear
            how you study and what keeps you going. Even if it's telling me about what's not working, what you wish the app did, or just sharing your story, it all helps.
          </p>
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
            Building Nyfic is a long game. If you&apos;re reading this, thank you! Your curiosity and trust mean the world to me.
            I&apos;m excited to build this together.
          </p>
        </section>
      </div>
    </div>
  );
}