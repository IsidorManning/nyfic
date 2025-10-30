// app/api/ai-chat/route.js
import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getUserSummary, retrieveRelevantContext } from '@/lib/server/rag';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getCache, setCache } from '@/lib/utils/cache';
import {
  canSendMentorMessage,
  recordMentorMessage,
  canUseMentorInsight,
} from '@/lib/utils/quota/mentorQuota';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const SYSTEM_PROMPT = `
You are a study mentor that helps users analyze their study learning habits 
and provide suggestions for improvement. Reply with inspiring, motivational language. 
You will use Markdown formatting to structure your responses,
including headings, bullet points, and other blocks where appropriate.
`.trim();

type ChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;
type SupabaseAuth = SupabaseClient<any, any, any>;

export async function POST(req: Request) {
  // 1. Authenticate and get the supabase client with JWT
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ summary: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as SupabaseAuth;
  const user = auth.user as User;

  // 2. Parse incoming chat messages
  let clientMessages: ChatMessage[] = [];
  let conversationId: string | null = null;
  let presetContext: Record<string, unknown> = {};
  let isInsight = false;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    clientMessages = Array.isArray(body.messages)
      ? (body.messages as ChatMessage[])
      : [];
    conversationId =
      typeof body.conversationId === 'string' ? body.conversationId : null;
    presetContext =
      body.context && typeof body.context === 'object'
        ? (body.context as Record<string, unknown>)
        : {};
    isInsight = Boolean(body.insight);
  } catch {
    clientMessages = [];
  }

  // `canSendMentorMessage` looks back over the last few days (7 for free users,
  // 1 for pro) to determine if the user still has quota. This sliding window
  // approach means the counter resets gradually instead of once a week.
  const allowed = await canSendMentorMessage(user.id, supabase);
  if (!allowed) {
    return NextResponse.json({ summary: 'Message limit reached. Increase quota' }, { status: 403 });
  }

  if (isInsight) {
    const insightAllowed = await canUseMentorInsight(user.id, supabase);
    if (!insightAllowed) {
      return NextResponse.json({ summary: 'Daily insight limit reached. Upgrade for more.' }, { status: 403 });
    }
  }

  if (clientMessages.length === 0) {
    return NextResponse.json(
      {
        summary: `Hey, curious learner! What do you want to talk about?

Here are a few things I can do for you:
- Summarize your current study habits
- Help you plan your next study week
- Recommend topics based on your study patterns
- Reflect with you on what’s working or not`
      },
      { status: 200 }
    );
  }

  // 3. Build the system prompt array
  const messages: ChatMessage[] = [{ role: 'system', content: SYSTEM_PROMPT }];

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

    const lastContent = clientMessages.at(-1)?.content;
    const lastUserMsg = typeof lastContent === 'string' ? lastContent : '';
    if (lastUserMsg) {
      const context = await retrieveRelevantContext(user.id, lastUserMsg, 3, supabase);
      if (context) {
        messages.push({
          role: 'system',
          content: `Relevant prior context:\n${context}`
        });
      }
    }
  }

  if (presetContext && Object.keys(presetContext).length > 0) {
    messages.push({
      role: 'system',
      content: `Preset context:\n${JSON.stringify(presetContext)}`
    });
  }

  // 8. Call the LLM
  const chat = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages,
    temperature: 0.7,
  });

  const text = chat.choices?.[0]?.message?.content?.trim() || '';
  const lastClientMessage = clientMessages.at(-1);
  const userMsgForLog =
    lastClientMessage && typeof lastClientMessage.content === 'string'
      ? lastClientMessage.content
      : '';
  let newConversationId = conversationId;

  // Determine if this is the user's first message in a new conversation
  const userMessagesCount = clientMessages.filter((m) => m.role === 'user').length;
  const isNewConversation = !conversationId && userMessagesCount === 1;
  if (isNewConversation) {
    const { data } = await supabase
      .from('ai_conversations')
      .insert({ user_id: user.id, length: 1 })
      .select('id')
      .single();
    newConversationId = data?.id || null;
  }

  await recordMentorMessage(
    user.id,
    userMsgForLog,
    text,
    newConversationId,
    isNewConversation,
    isInsight,
    supabase
  );

  // 9. Return the AI’s reply and conversation id
  return NextResponse.json(
    { summary: text, conversationId: newConversationId },
    { status: 200 }
  );
}
