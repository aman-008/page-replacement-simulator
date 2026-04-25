export type AuthUser = {
  email: string
}

type StoredUser = {
  email: string
  password: string
  createdAt: number
}

const USERS_KEY = 'prsim_users_v1'
const SESSION_KEY = 'prsim_session_v1'

function normalizeEmail(emailRaw: string): string {
  return emailRaw.trim().toLowerCase()
}

function isValidEmail(email: string): boolean {
  // Simple + consistent check for this demo.
  // Allows typical addresses like name@gmail.com.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((u) => u as Partial<StoredUser>)
      .filter((u) => typeof u.email === 'string' && typeof u.password === 'string')
      .map((u) => ({
        email: u.email!,
        password: u.password!,
        createdAt: typeof u.createdAt === 'number' ? u.createdAt : Date.now(),
      }))
  } catch {
    return []
  }
}

function writeUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function getSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    const email = (parsed as { email?: unknown })?.email
    if (typeof email !== 'string' || !email) return null
    return { email }
  } catch {
    return null
  }
}

export function setSession(user: AuthUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

export function signup(emailRaw: string, password: string): { ok: true; user: AuthUser } | { ok: false; error: string } {
  const email = normalizeEmail(emailRaw)
  if (!isValidEmail(email)) return { ok: false, error: 'Enter a valid email (example: name@gmail.com).' }
  if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' }

  const users = readUsers()
  if (users.some((u) => u.email === email)) return { ok: false, error: 'An account with this email already exists.' }

  users.push({ email, password, createdAt: Date.now() })
  writeUsers(users)

  const user = { email }
  setSession(user)
  return { ok: true, user }
}

export function login(emailRaw: string, password: string): { ok: true; user: AuthUser } | { ok: false; error: string } {
  const email = normalizeEmail(emailRaw)
  if (!isValidEmail(email)) return { ok: false, error: 'Enter a valid email (example: name@gmail.com).' }
  const users = readUsers()
  const u = users.find((x) => x.email === email)
  if (!u) return { ok: false, error: 'No account found for this email. Please sign up first.' }
  if (u.password !== password) return { ok: false, error: 'Incorrect password.' }

  const user = { email: u.email }
  setSession(user)
  return { ok: true, user }
}

