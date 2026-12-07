/*
 * Public client configuration. Both values are safe to publish: the publishable key only grants what
 * Row Level Security allows (see supabase/schema.sql). NEVER put the secret / service_role key here —
 * that one lives only in Vercel environment variables (SUPABASE_SECRET_KEY).
 * Leave supabaseUrl empty to run the site without accounts (progress stays in localStorage).
 * payments: the ONE switch for paid plans (payOS, docs/PAYMENTS.md), read as App.payments. false = the site is free:
 * every entry point (footer link, #/account plan card, #/interview and legal text, "upgrade" links in AI quota errors)
 * is hidden and #/pricing only says that everything is free. The code stays, so true re-enables it.
 * Off for now: Vercel Hobby does not allow commercial use.
 */
window.APP_CONFIG = {
  supabaseUrl: 'https://nmzqgokntdkikfussphh.supabase.co',
  supabaseKey: 'sb_publishable_Ji8fpZBS_fOlN2GihXXYbw_TTscTnAx',
  payments: false,
};
