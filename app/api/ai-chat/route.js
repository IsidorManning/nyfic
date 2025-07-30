// app/api/ai-chat/route.js
import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { getUserSummary, retrieveRelevantContext } from '@/lib/server/rag';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getCache, setCache } from '@/lib/utils/cache';
import { canSendMentorMessage, recordMentorMessage } from '@/lib/utils/subscriptionUtils';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const SYSTEM_PROMPT = `
You are a study mentor that helps users analyze their study learning habits 
and provide suggestions for improvement. Reply with inspiring, motivational language. 
You will use Markdown formatting to structure your responses,
including headings, bullet points, and other blocks where appropriate.
`.trim();

export async function POST(req) {
  // 1. Authenticate and get the supabase client with JWT
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ summary: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;

  // 2. Parse incoming chat messages
  let clientMessages = [];
  let conversationId = null;
  try {
    const body = await req.json();
    clientMessages = Array.isArray(body.messages) ? body.messages : [];
    conversationId = body.conversationId || null;
  } catch {
    clientMessages = [];
  }

  const allowed = await canSendMentorMessage(user.id, supabase);
  if (!allowed) {
    return NextResponse.json({ summary: 'Message limit reached' }, { status: 403 });
  }

  if (clientMessages.length === 0) {
    return NextResponse.json(
      {
        summary: `Hey, curious learner! What do you want to talk about?

        Here are a few things I can do for you:
        - Summarize your current study habits
        - Help you plan your next study week
        - Generate flashcards from your materials
        - Recommend topics based on your study patterns
        - Reflect with you on what’s working or not`
      },
      { status: 200 }
    );
  }

  // 3. Build the system prompt array
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];

  // 4. Try to load cached summary
  let summary = await getCache(user.id, supabase);
  if (!summary) {
    // Cache miss: generate and then cache it
    summary = await getUserSummary(user.id, supabase);
    if (summary) {
      await setCache(user.id, summary, supabase);
    }
  }

  // 5. If still no summary, bail out
  if (!summary) {
    return NextResponse.json(
      { summary: 'No study sessions found :-)' },
      { status: 200 }
    );
  }

  // 6. Inject the rolling summary
  messages.push({
    role: 'system',
    content: `User profile summary:\n${summary}`
  });

  // 7. If the user has said something already, append their history + RAG
  if (clientMessages.length > 0) {
    messages.push(...clientMessages);

    const lastUserMsg = clientMessages.at(-1).content;
    const context = await retrieveRelevantContext(user.id, lastUserMsg, 3, supabase);
    if (context) {
      messages.push({
        role: 'system',
        content: `Relevant prior context:\n${context}`
      });
    }
  }

  // 8. Call the LLM
  const chat = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages,
    temperature: 0.7,
  });

  const text = chat.choices?.[0]?.message?.content.trim() || '';
  const userMsgForLog = clientMessages.at(-1)?.content || '';
  let newConversationId = conversationId;
  const isNewConversation = !conversationId && clientMessages.length === 1;
  if (isNewConversation) {
    const { data } = await supabase
      .from('ai_conversations')
      .insert({ user_id: user.id })
      .select('id')
      .single();
    newConversationId = data?.id || null;
  }

  await recordMentorMessage(
    user.id,
    userMsgForLog,
    newConversationId,
    isNewConversation,
    supabase
  );

  // 9. Return the AI’s reply and conversation id
  return NextResponse.json(
    { summary: text, conversationId: newConversationId },
    { status: 200 }
  );
}
