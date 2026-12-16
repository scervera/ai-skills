// The Worker's entry point. Only the default export may live here: the Workers runtime
// treats every named export of this file as an entry point. The logic is in handler.ts.
import { handle, type Env } from "./handler";

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handle(request, env);
  },
};
