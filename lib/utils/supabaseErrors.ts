export const logSupabaseError = (error, context) => {
  console.error(`Supabase ${context} error:`, {
    message: error.message,
    details: error.details,
    hint: error.hint,
    code: error.code,
  });
};