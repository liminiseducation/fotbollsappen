const messages: Record<string, string> = {
  invalid_credentials: 'Fel e-post eller lösenord.',
  email_not_confirmed: 'Bekräfta din e-post först. Länken finns i mejlet vi skickade.',
  user_already_exists: 'Det finns redan ett konto med den e-postadressen.',
  email_exists: 'Det finns redan ett konto med den e-postadressen.',
  email_address_invalid: 'Kontrollera e-postadressen.',
  validation_failed: 'Kontrollera e-postadressen.',
  weak_password: 'Välj ett starkare lösenord.',
  same_password: 'Välj ett annat lösenord än det gamla.',
  over_email_send_rate_limit: 'För många mejl har skickats. Vänta en stund och försök igen.',
  over_request_rate_limit: 'För många försök. Vänta en stund och försök igen.',
  email_address_not_authorized: 'Vi kan inte skicka mejl till adressen just nu. Försök igen senare.',
  signup_disabled: 'Det går inte att skapa konto just nu.',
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
