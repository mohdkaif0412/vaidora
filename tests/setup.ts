import { removeUser, sql } from "./helpers";
/** Repeated runs from one machine would otherwise trip the login limits. */
export default function setup() { 
  sql("delete from public.rate_limits");
  // Accounts left behind by an interrupted run.
  for (const id of sql("select id from auth.users where email like 'e2e-%@test.local' and created_at < now() - interval '3 minutes'").split("\n").filter(Boolean)) removeUser(id);
}
