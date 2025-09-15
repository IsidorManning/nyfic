import Link from 'next/link';

export const metadata = {
  title: 'About Nyfic',
  description: 'Learn about Nyfic\'s vision, and the community we\'re building together.'
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-black text-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="space-y-4">
          <p className="text-sm uppercase tracking-[0.3em] text-pink font-semibold">About</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-pink">
            Nyfic is a study companion built by a solo founder with a community-first vision.
          </h1>
          <p className="text-lg text-gray-200 leading-relaxed">
            Nyfic (pronounced “Nif-ig”) is my long-term commitment to help curious learners stay consistent,
            feel encouraged, and see their hard work add up. This page is where I share the beliefs guiding the
            product today and the promises I’m making to you as its founder.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Meet the Founder</h2>
          <p className="leading-relaxed text-gray-200">
            Hi, I’m building Nyfic as a one-person studio. Every feature, word of copy, customer reply, and bug fix comes
            from me. I started Nyfic because I needed a calmer, values-driven space to track my own studying while balancing
            work, relationships, and rest. I still spend most evenings learning something new, and I pour that same energy
            into making Nyfic feel like a companion—not a guilt trip.
          </p>
          <p className="leading-relaxed text-gray-200">
            My background spans community leadership, self-taught engineering, and plenty of late-night library sessions.
            Those experiences shaped the rituals, accountability structures, and tone you see throughout Nyfic. When you send
            in feedback or hop on a call, you get to talk directly with the person who ships the roadmap.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Nyfic&apos;s Product Vision</h2>
          <p className="leading-relaxed text-gray-200">
            Nyfic exists to make focused study time easier to start and more meaningful to celebrate. The product is built on
            a few simple principles:
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li><span className="font-semibold text-white">Clarity over overwhelm:</span> Simple planning tools, intentional rituals, and thoughtful defaults help you begin.</li>
            <li><span className="font-semibold text-white">Support over shame:</span> Your streaks and stats are there to cheer you on, not to scold you for being human.</li>
            <li><span className="font-semibold text-white">Craft over clout:</span> Features ship when they feel reliable, accessible, and genuinely useful for solo learners and small study groups.</li>
            <li><span className="font-semibold text-white">Human-first AI:</span> Automations and AI mentors exist to reduce friction and spark insight—never to replace your judgement or own the spotlight.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Community &amp; Culture</h2>
          <p className="leading-relaxed text-gray-200">
            A study tracker is only as inspiring as the community around it. Nyfic is intentionally small, crafted for learners
            who want a welcoming corner of the internet to build momentum together. Here’s what I want our community to feel like:
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li><span className="font-semibold text-white">Kindness by default:</span> We assume good intent, celebrate progress, and never mock “slow” days.</li>
            <li><span className="font-semibold text-white">Inclusive curiosity:</span> Whether you are studying for exams, learning to code, or rediscovering a hobby, you belong here.</li>
            <li><span className="font-semibold text-white">Shared accountability:</span> Tools like streaks, check-ins, and community events exist to help you keep going—and I use them alongside you.</li>
            <li><span className="font-semibold text-white">Transparency:</span> Roadmaps, priorities, and pricing changes are communicated openly so you can plan with confidence.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">Promises to the Community</h2>
          <p className="leading-relaxed text-gray-200">
            Being a solo founder means I can move quickly, but it also means I need guardrails. These promises keep Nyfic sustainable:
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li>I will always respond to member feedback, even if it takes a few days to find the right answer.</li>
            <li>Core study features stay part of the base experience. Paid plans are reserved for power-ups that cost real time or infrastructure.</li>
            <li>Any AI usage is opt-in, clearly explained, and aligned with the privacy commitments outlined in our policies.</li>
            <li>Big shifts—whether in pricing, features, or data practices—will be discussed with the community first.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-pink">How to Get Involved</h2>
          <p className="leading-relaxed text-gray-200">
            Nyfic grows through conversations with people like you. If you want to help shape what comes next, here are a few easy ways to jump in:
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-200">
            <li>Send a message with your study goals or workflow—every story helps improve the roadmap.</li>
            <li>Join upcoming community sessions and share what tools or rituals keep you learning.</li>
            <li>Invite a friend who needs encouragement, and co-work together in the app.</li>
            <li>Support the mission by upgrading when the premium plan makes sense for you.</li>
          </ul>
          <p className="leading-relaxed text-gray-200">
            I read every note personally. Feel free to reach out at{' '}
            <Link href="mailto:contact@nyfic.app" className="underline text-pink font-semibold">
              contact@nyfic.app
            </Link>{' '}or inside the feedback portal in the app.
          </p>
        </section>

        <section className="space-y-4 border border-pink/40 rounded-xl p-6 bg-pink/5">
          <h2 className="text-2xl font-semibold text-pink">Thank you for being here</h2>
          <p className="leading-relaxed text-gray-200">
            Building Nyfic is a long game, and the fact that you’re reading this page means we’re already in it together. Keep
            showing up for your future self. I’ll be right here building the tools to make that easier.
          </p>
        </section>
      </div>
    </div>
  );
}