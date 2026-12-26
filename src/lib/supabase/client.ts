import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/env";
import type { Database } from "./database.types";

export const createClient = () => createBrowserClient<Database>(env.supabaseUrl, env.supabaseKey);
