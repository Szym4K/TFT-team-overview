import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

export const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 40;
const sb = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } }) : null;

const MSG = {
  rate_limit: "Za dużo dodanych drużyn w krótkim czasie. Spróbuj za kilka minut.",
  duplicate: "Taka drużyna (ten sam kod i nazwa) już istnieje w lobby.",
  full: "Lobby osiągnęło limit zapisanych drużyn.",
  forbidden: "Brak uprawnień – tę drużynę można zmieniać tylko z przeglądarki, w której została dodana.",
  bad_code: "Kod drużyny jest nieprawidłowy.",
  bad_name: "Nazwa musi mieć od 1 do 60 znaków.",
  too_long: "Notatka (max 500) lub pseudonim (max 24) jest za długi.",
  bad_token: "Błąd tożsamości przeglądarki – odśwież stronę.",
};
const fail = (e) => {
  const k = Object.keys(MSG).find((k) => (e?.message || "").includes(k));
  const err = new Error(k ? MSG[k] : "Błąd połączenia z bazą danych. Spróbuj ponownie.");
  err.cause = e;
  return err;
};

export async function fetchTeams() {
  const { data, error } = await sb.from("teams").select("*").order("created_at", { ascending: false }).limit(1000);
  if (error) throw fail(error);
  return data;
}
export async function addTeam(t, token) {
  const { data, error } = await sb.rpc("add_team", { p_code: t.code, p_name: t.name, p_note: t.note, p_author: t.author, p_token: token });
  if (error) throw fail(error);
  return data;
}
export async function updateTeam(id, token, name, note) {
  const { data, error } = await sb.rpc("update_team", { p_id: id, p_token: token, p_name: name, p_note: note });
  if (error) throw fail(error);
  return data;
}
export async function deleteTeam(id, token) {
  const { error } = await sb.rpc("delete_team", { p_id: id, p_token: token });
  if (error) throw fail(error);
}
export function subscribe(onChange, onStatus) {
  return sb.channel("teams-lobby").on("postgres_changes", { event: "*", schema: "public", table: "teams" }, onChange).subscribe((s) => onStatus(s === "SUBSCRIBED"));
}
