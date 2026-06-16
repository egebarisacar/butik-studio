import { useState, useEffect } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export type EditorState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "not_editor"; user: User }
  | { status: "editor"; user: User; session: Session };

export function useEditor(): EditorState {
  const [state, setState] = useState<EditorState>({ status: "loading" });

  useEffect(() => {
    let mounted = true;

    async function checkEditor(session: Session | null) {
      if (!session) {
        if (mounted) setState({ status: "unauthenticated" });
        return;
      }

      // is_editor() RLS fonksiyonu: app_editors tablosunda mı?
      const { data, error } = await supabase.rpc("is_editor");
      if (!mounted) return;
      if (error || !data) {
        setState({ status: "not_editor", user: session.user });
      } else {
        setState({ status: "editor", user: session.user, session });
      }
    }

    // Mevcut oturumu kontrol et
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) checkEditor(session);
    });

    // Oturum değişikliklerini dinle
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) checkEditor(session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return state;
}
