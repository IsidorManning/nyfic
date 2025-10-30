import { Resend } from 'resend';
import { NextResponse } from 'next/server';

const resend = new Resend(process.env.RESEND_API_KEY as string);

type FeedbackBody = {
  name?: string;
  email?: string;
  message?: string;
};

export async function POST(request: Request) {
  try {
    const { name, email, message } = (await request.json()) as FeedbackBody;

    const { data, error } = await resend.emails.send({
      from: 'Nyfic <support@nyfic.app>',
      to: ['support@nyfic.app', 'isidor@nyfic.app', 'isidormanning@gmail.com'],
      subject: 'New Feedback from Study Tracker',
      html: `
        <h2>New Feedback Received</h2>
        <p><strong>Name:</strong> ${name ?? ''}</p>
        <p><strong>Email:</strong> ${email ?? ''}</p>
        <p><strong>Message:</strong></p>
        <p>${message ?? ''}</p>
      `,
      replyTo: 'isidor@nyfic.app',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
