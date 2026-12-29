import { handle } from "./vault-api"
// Optional self-hosted edition. Place the compiled assets under dist and bind DB to a D1 database.
export default {
  async fetch(request:Request,env:{DB:D1Database,ASSETS:Fetcher}){
    if(new URL(request.url).pathname==="/api/vault")return handle(request,env.DB)
    return env.ASSETS.fetch(request)
  }
}
