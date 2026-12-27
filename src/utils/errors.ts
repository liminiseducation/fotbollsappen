const messages: Record<string, string> = {
  invalid_credentials: 'Fel användarnamn eller lösenord.',
  weak_password: 'Välj ett lösenord med 8–72 tecken.',
  over_request_rate_limit: 'För många försök. Vänta en stund och försök igen.',
  invalid_username: 'Användarnamnet måste ha 2–30 tecken.',
  adult_confirmation_required: 'Du måste vara minst 18 år.',
  username_taken: 'Användarnamnet är upptaget.',
  invalid_password: 'Fel lösenord. Försök igen.',
  match_full: 'Matchen hann bli full.',
  match_finished: 'Matchen är redan spelad.',
  match_not_found: 'Matchen finns inte längre.',
  not_authorized: 'Du har inte behörighet att göra det här.',
  not_authenticated: 'Logga in igen och försök på nytt.',
  password_required: 'Lösenordet till en privat match måste ha 4–72 tecken.',
  invalid_match: 'Kontrollera uppgifterna om matchen.',
};
export function errorText(error: unknown, fallback: string) {
  const { code, message } = (error || {}) as { code?: string; message?: string };
  return messages[code || ''] || messages[message || ''] || fallback;
}
