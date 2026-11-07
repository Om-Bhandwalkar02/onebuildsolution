/* Public Supabase connection settings.
 *
 * Both values are safe to ship in the browser — access is enforced by Row Level
 * Security (see supabase/setup.sql). Find them in the Supabase dashboard under
 * Project Settings → API (Project URL, and the anon / publishable key).
 *
 * NEVER put the service_role / secret key here.
 */
window.OBS_CONFIG = {
  supabaseUrl: "https://dwjgobmhsjxwikpyfjih.supabase.co",
  supabaseAnonKey: "sb_publishable_NtYCvkK1lUn3tviyJD28Kw_fkA70VUm",
  storageBucket: "media",
  // Optional: Google Analytics 4 Measurement ID (looks like G-XXXXXXXXXX).
  ga4Id: "",
  // Mistri chat assistant. Set to false to hide the chat button.
  mistri: true,
};
