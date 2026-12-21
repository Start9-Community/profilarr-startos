import { T, utils } from '@start9labs/start-sdk'
import { hash } from 'bcryptjs'
import { sdk } from '../sdk'
import { i18n } from '../i18n'
import { storeJson } from '../fileModels/store.json'
import { uiPort } from '../utils'

// Match Profilarr's local-account predicate. Never change an SSO account
// or guess which user to reset if a database contains several local users.
const query = String.raw`
import { DatabaseSync } from 'node:sqlite'
const path = '/config/data/profilarr.db'
try { Deno.statSync(path) } catch (error) {
  if (error instanceof Deno.errors.NotFound) Deno.exit(10)
  throw error
}
const digest = JSON.parse(await new Response(Deno.stdin.readable).text())
const db = new DatabaseSync(path, {readOnly: !digest})
try {
  if (digest) db.exec('BEGIN IMMEDIATE')
  const users = db.prepare("SELECT id, username FROM users WHERE username NOT LIKE 'oidc:%'").all()
  if (!users.length) Deno.exit(10)
  if (users.length !== 1) Deno.exit(12)
  if (digest) {
    const id = users[0].id
    db.prepare('UPDATE users SET password_hash=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(digest,id)
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(id)
    db.exec('COMMIT')
  }
  console.log(JSON.stringify(users[0].username))
} finally {
  db.close()
}
`

const config = sdk.Mounts.of().mountVolume({
  volume: sdk.volumes.config,
  subpath: null,
  mountpoint: '/config',
  readonly: false,
})

async function account(effects: T.Effects, digest: string | null = null) {
  return sdk.SubContainer.withTemp(
    effects,
    { imageId: 'profilarr' },
    config,
    'account-db',
    async (sub) => {
      const { exitCode, stdout } = await sub.exec(
        ['deno', 'eval', '--no-config', query],
        {
          user: 'profilarr',
          input: JSON.stringify(digest),
        },
      )
      if (exitCode === 0) {
        const username: unknown = JSON.parse(stdout.toString())
        if (typeof username === 'string' && username)
          return { state: 'ready' as const, username }
      }
      if (exitCode === 10) return { state: 'missing' as const }
      throw new Error(i18n('Could not verify the local administrator account.'))
    },
  )
}

const origin = 'http://127.0.0.1:' + uiPort

// Only the temporary listener can reach first-run registration. Never start
// the normal web interface until the database confirms a completed account.
async function register(
  username: string,
  password: string,
  signal: AbortSignal,
) {
  const result = await fetch(origin + '/auth/setup', {
    method: 'POST',
    redirect: 'manual',
    headers: { Origin: origin, Accept: 'text/html' },
    body: new URLSearchParams({
      username,
      password,
      confirmPassword: password,
    }),
    signal,
  })
  return result.status === 303
}

async function bootstrap(
  effects: T.Effects,
  username: string,
  password: string,
) {
  const app = sdk.SubContainer.of(
    effects,
    { imageId: 'profilarr' },
    config,
    'account-setup',
  )
  await app.writeFile('/app/startos-ca.crt', await sdk.getRootCa(effects))
  let success = false
  await sdk.Daemons.of(effects)
    .addDaemon('profilarr', {
      subcontainer: app,
      exec: {
        command: sdk.useEntrypoint(),
        runAsInit: true,
        env: {
          PORT: String(uiPort),
          TZ: 'Etc/UTC',
          HOST: '127.0.0.1',
          AUTH: 'on',
          ORIGIN: origin,
          DENO_CERT: '/app/startos-ca.crt',
        },
      },
      ready: {
        display: i18n('Set Admin Password'),
        fn: (signal) =>
          sdk.healthCheck.checkWebUrl(effects, origin + '/auth/setup', {
            signal,
            accept: (r) => r.ok,
          }),
      },
      requires: [],
    })
    .addOneshot('register', {
      subcontainer: null,
      requires: ['profilarr'],
      exec: {
        fn: async (_, signal) => {
          success = await register(
            username,
            password,
            AbortSignal.any([signal, AbortSignal.timeout(15000)]),
          ).catch(() => false)
          return null
        },
      },
    })
    .runUntilSuccess(90000)
  if (!success || (await account(effects)).state !== 'ready')
    throw new Error(
      i18n('Could not create the account. Check the service logs.'),
    )
}

// The label follows the database check. Never put the username, password
// or hash in the package store, or use the label to gate normal startup.
async function updateLabel(effects: T.Effects, configured: boolean) {
  if ((await storeJson.read((s) => s.adminConfigured).once()) !== configured)
    await storeJson.merge(effects, { adminConfigured: configured })
}

export const setAdminPassword = sdk.Action.withoutInput(
  'set-admin-password',
  async ({ effects }) => {
    const configured = await storeJson
      .read((s) => s.adminConfigured)
      .const(effects)
    const warnings = []
    if (configured)
      warnings.push(
        i18n(
          'This replaces the current password and signs out existing sessions. The username and API keys stay unchanged.',
        ),
      )
    // StartOS development builds trace the entire RPC response, even when
    // the password field is masked in the UI.
    if (process.env.STARTOS_ENVIRONMENT?.split('-').includes('dev'))
      warnings.push(
        i18n(
          'This development build logs generated passwords. Use only for testing.',
        ),
      )
    return {
      name: configured
        ? i18n('Reset Admin Password')
        : i18n('Set Admin Password'),
      description: i18n(
        'Generate a random password for the local administrator.',
      ),
      warning: warnings.join(' ') || null,
      group: null,
      visibility: 'enabled',
      allowedStatuses: 'only-stopped',
    }
  },
  async ({ effects }) => {
    const current = await account(effects)
    const password = utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 32 })
    let username = 'admin'
    if (current.state === 'missing') {
      await bootstrap(effects, username, password)
    } else {
      if (
        current.state === 'ready' &&
        !(await storeJson.read((s) => s.adminConfigured).once())
      ) {
        // The database changed since the form was offered. Require a new
        // invocation with the reset warning before replacing a password.
        await updateLabel(effects, true)
        throw new Error(
          i18n(
            'An account already exists. Run Reset Admin Password to continue.',
          ),
        )
      }
      const updated = await account(effects, await hash(password, 12))
      if (updated.state !== 'ready')
        throw new Error(
          i18n('Could not verify the local administrator account.'),
        )
      username = updated.username
    }
    await updateLabel(effects, true)
    return {
      version: '1',
      title: i18n('Login Credentials'),
      message: i18n(
        'Save these credentials now. Start the service and sign in.',
      ),
      result: {
        type: 'group',
        value: [
          {
            type: 'single',
            name: i18n('Username'),
            description: null,
            value: username,
            masked: false,
            copyable: true,
            qr: false,
            launchable: false,
          },
          {
            type: 'single',
            name: i18n('Password'),
            description: null,
            value: password,
            masked: true,
            copyable: true,
            qr: false,
            launchable: false,
          },
        ],
      },
    }
  },
)

export async function checkAccount(effects: T.Effects) {
  const ready = (await account(effects)).state === 'ready'
  await updateLabel(effects, ready)
  if (ready) {
    await sdk.action.clearTask(effects, 'profilarr:set-admin-password')
  } else {
    await sdk.action.createOwnTask(effects, setAdminPassword, 'critical', {
      reason: i18n('Set the admin password before starting the service.'),
    })
  }
  return ready
}
