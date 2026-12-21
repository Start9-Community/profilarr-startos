import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'profilarr',
  title: 'Profilarr',
  license: 'AGPL-3.0',
  packageRepo: 'https://github.com/Start9-Community/profilarr-startos',
  upstreamRepo: 'https://github.com/Dictionarry-Hub/profilarr',
  marketingUrl: 'https://dictionarry.dev',
  donationUrl: 'https://github.com/sponsors/Dictionarry-Hub',
  description: { short, long },
  volumes: ['config', 'startos', 'keys'],
  images: {
    profilarr: {
      source: {
        dockerTag:
          'ghcr.io/dictionarry-hub/profilarr:2.3.1@sha256:352e42dec74ecfd68d13bb198fbc6d9346e3a8c55003026e1814e59319a2176d',
      },
      arch: ['x86_64', 'aarch64'],
    },
    parser: {
      source: {
        dockerTag:
          'ghcr.io/dictionarry-hub/profilarr-parser:2.3.1@sha256:234084df7037e76b98c66f5ab220dc0d10ef8f34145ded57b9af257f057bdda6',
      },
      arch: ['x86_64', 'aarch64'],
    },
  },
})
