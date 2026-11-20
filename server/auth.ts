import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  CognitoIdentityProviderClient, InitiateAuthCommand, SignUpCommand, ConfirmSignUpCommand,
  ResendConfirmationCodeCommand, ForgotPasswordCommand, ConfirmForgotPasswordCommand,
  GetUserCommand, GlobalSignOutCommand,
} from '@aws-sdk/client-cognito-identity-provider'
import { accountScopeHeader } from '../src/lib/account'

export class AuthError extends Error {
  constructor(message: string, public status = 400, public code?: string) {
    super(message)
  }
}

const cookieName = 'plague_session'
const lifetime = 3600
type Account = { id: string; name: string }
type ProviderAccount = { user: Account; verified: boolean }

export function createAuth(env: NodeJS.ProcessEnv, region: string) {
  const identity = new CognitoIdentityProviderClient({ region })
  const demo = env.PLAGUE_LOCAL_DEMO === '1'
  const publicDemo = env.PLAGUE_PUBLIC_DEMO === '1' && Boolean(env.PATROL_MISSION_SECRET)
  const secure = env.PLAGUE_SECURE_COOKIES === '1'
  const demoSessions = new Map<string, number>()

  function cookie(request: IncomingMessage) {
    return request.headers.cookie?.split(';').map(value => value.trim()).find(value => value.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
  }

  function save(response: ServerResponse, token: string, seconds: number) {
    response.setHeader('Set-Cookie', `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure ? '; Secure' : ''}`)
  }

  async function providerAccount(token: string): Promise<ProviderAccount | null> {
    const { Username, UserAttributes } = await identity.send(new GetUserCommand({ AccessToken: token }))
    if (!Username) return null
    const attribute = (name: string) => UserAttributes?.find(field => field.Name === name)?.Value
    return {
      user: { id: attribute('sub') ?? Username, name: attribute('name') ?? attribute('email') ?? Username },
      verified: attribute('email_verified') === 'true',
    }
  }

  async function readAccount(request: IncomingMessage): Promise<ProviderAccount | null> {
    const token = cookie(request)
    if (!token) return null
    if (token.startsWith('demo.')) {
      if (!publicDemo) return null
      const [prefix, id, expires, signature, extra] = token.split('.')
      if (extra !== undefined || !/^[a-f0-9]{32}$/.test(id ?? '') || !/^\d+$/.test(expires ?? '') || !/^[a-f0-9]{64}$/.test(signature ?? '')) return null
      const expected = createHmac('sha256', env.PATROL_MISSION_SECRET!).update([prefix, id, expires].join('.')).digest()
      if (!timingSafeEqual(expected, Buffer.from(signature, 'hex')) || Number(expires) <= Date.now()) return null
      return { user: { id: 'demo-' + id, name: 'Demo' }, verified: true }
    }
    if (token.startsWith('demo-')) {
      const expires = demoSessions.get(token)
      if (demo && expires && expires > Date.now()) return { user: { id: 'local-demo', name: 'Demo' }, verified: true }
      demoSessions.delete(token)
      return null
    }
    const claims = token.split('.')[1]
    if (!claims) return null
    try {
      const { client_id } = JSON.parse(Buffer.from(claims, 'base64url').toString())
      if (!env.COGNITO_CLIENT_ID || client_id !== env.COGNITO_CLIENT_ID) return null
    } catch {
      return null
    }
    try {
      return await providerAccount(token)
    } catch (error) {
      if (error instanceof Error && error.name === 'NotAuthorizedException') return null
      throw error
    }
  }

  async function account(request: IncomingMessage) {
    const current = await readAccount(request)
    const expected = request.headers[accountScopeHeader]
    if (current && expected !== undefined && expected !== current.user.id) {
      throw new AuthError('Account changed. Reload to continue.', 409)
    }
    return current?.verified ? current.user : null
  }

  return {
    account,
    async route(action: string, body: unknown, request: IncomingMessage, response: ServerResponse) {
      const host = request.headers.host?.split(':')[0]
      const localDemo = demo && (host === '127.0.0.1' || host === 'localhost')
      const demoAvailable = localDemo || publicDemo
      if (action === 'session') return { user: await account(request), demo: demoAvailable }
      if (action === 'sign-out') {
        if (request.headers[accountScopeHeader] !== undefined) await account(request)
        const token = cookie(request)
        if (token?.startsWith('demo.') || token?.startsWith('demo-')) demoSessions.delete(token)
        else if (token) {
          try {
            await identity.send(new GlobalSignOutCommand({ AccessToken: token }))
          } catch (error) {
            if (!(error instanceof Error && error.name === 'NotAuthorizedException')) throw error
          }
        }
        save(response, '', 0)
        return { signedOut: true }
      }
      if (action === 'demo' && publicDemo) {
        const id = randomBytes(16).toString('hex')
        const payload = ['demo', id, Date.now() + lifetime * 1000].join('.')
        const signature = createHmac('sha256', env.PATROL_MISSION_SECRET!).update(payload).digest('hex')
        save(response, payload + '.' + signature, lifetime)
        return { user: { id: 'demo-' + id, name: 'Demo' } }
      }
      if (action === 'demo' && localDemo) {
        const now = Date.now()
        for (const [token, expires] of demoSessions) if (expires <= now) demoSessions.delete(token)
        if (demoSessions.size >= 100) throw new AuthError('Demo session capacity reached', 429)
        const token = 'demo-' + randomBytes(32).toString('hex')
        demoSessions.set(token, now + lifetime * 1000)
        save(response, token, lifetime)
        return { user: { id: 'local-demo', name: 'Demo' } }
      }
      const clientId = env.COGNITO_CLIENT_ID
      if (!clientId) throw new AuthError('Account service unavailable', 503)
      if (!body || typeof body !== 'object') throw new AuthError('Invalid account request')
      const fields = body as Record<string, unknown>
      function field(name: string, max: number, trim = true) {
        const value = fields[name]
        if (typeof value !== 'string' || !value.trim() || value.length > max) throw new AuthError(`Enter a valid ${name}`)
        return trim ? value.trim() : value
      }
      const email = field('email', 254)
      try {
        switch (action) {
          case 'sign-in': {
            const { AuthenticationResult } = await identity.send(new InitiateAuthCommand({
              ClientId: clientId,
              AuthFlow: 'USER_PASSWORD_AUTH',
              AuthParameters: { USERNAME: email, PASSWORD: field('password', 256, false) },
            }))
            const token = AuthenticationResult?.AccessToken
            if (!token) throw new AuthError('This account requires another sign-in step', 403)
            const current = await providerAccount(token)
            if (!current) throw new AuthError('Could not load account', 502)
            if (!current.verified) throw new AuthError('Verify your email to sign in', 403)
            save(response, token, AuthenticationResult.ExpiresIn ?? lifetime)
            return { user: current.user }
          }
          case 'sign-up': {
            const result = await identity.send(new SignUpCommand({
              ClientId: clientId, Username: email, Password: field('password', 256, false),
              UserAttributes: [{ Name: 'email', Value: email }, { Name: 'name', Value: field('name', 100) }],
            }))
            return { confirmationRequired: !result.UserConfirmed }
          }
          case 'confirm':
            await identity.send(new ConfirmSignUpCommand({ ClientId: clientId, Username: email, ConfirmationCode: field('code', 12) }))
            return { confirmed: true }
          case 'resend':
            await identity.send(new ResendConfirmationCodeCommand({ ClientId: clientId, Username: email }))
            return { sent: true }
          case 'reset':
            await identity.send(new ForgotPasswordCommand({ ClientId: clientId, Username: email }))
            return { sent: true }
          case 'reset-confirm':
            await identity.send(new ConfirmForgotPasswordCommand({
              ClientId: clientId, Username: email, ConfirmationCode: field('code', 12), Password: field('password', 256, false),
            }))
            return { updated: true }
          default:
            throw new AuthError('Account action unavailable', 404)
        }
      } catch (error) {
        if (error instanceof AuthError) throw error
        const code = error instanceof Error ? error.name : undefined
        const messages: Record<string, string> = {
          NotAuthorizedException: 'Email or password is incorrect',
          UserNotFoundException: 'Email or password is incorrect',
          UserNotConfirmedException: 'Verify your email',
          PasswordResetRequiredException: 'Reset your password',
          InvalidPasswordException: 'Use at least 12 characters with upper and lowercase letters, a number, and a symbol',
          UsernameExistsException: 'An account already exists for this email',
          CodeMismatchException: 'Incorrect verification code',
          ExpiredCodeException: 'Code expired. Request another code.',
          TooManyRequestsException: 'Too many attempts. Try again later.',
          LimitExceededException: 'Too many attempts. Try again later.',
        }
        if (code && messages[code]) throw new AuthError(messages[code], 400, code)
        throw error
      }
    },
  }
}
