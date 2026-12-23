import "server-only";
import { signedIn } from "./auth";
import { ConflictError } from "./store";
/** Wraps a studio route: signed-in only, and errors come back as a sentence. */
export const guarded = (fn: (req: Request) => Promise<Response>) => async (req: Request) => {
  if (!(await signedIn())) return Response.json({ error: "You’ve been signed out. Sign in again; your text is still in this tab." }, { status: 401 });
  try { return await fn(req); }
  catch (e) {
    console.error(e);
    const c = e instanceof ConflictError;
    return Response.json({ error: c ? e.message : "Couldn’t save. Your text is still here; try again in a moment." }, { status: c ? 409 : 500 });
  }
};
