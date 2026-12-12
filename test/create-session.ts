import { Context } from '@deepseek-ai/cordis'
import { MemorySessionDataService } from '@deepseek-ai/dsh-agent-loop-testkit'
import { Session } from '@deepseek-ai/dsh-session-store'

export async function createSession(id: string): Promise<Session> {
  const ctx = new Context()
  new MemorySessionDataService(ctx)
  return Session.fromData(await ctx.sessionData.create(id), { mode: 'create' })
}
