import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.3.1:0',
  releaseNotes: {
    en_US:
      'Initial release for StartOS. Connect Radarr and Sonarr from StartOS, then choose in Profilarr what to sync and when. Connecting alone changes no profiles.\n\n[Release notes](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
    es_ES:
      'Versión inicial para StartOS. Conecta Radarr y Sonarr desde StartOS y elige en Profilarr qué sincronizar y cuándo. La conexión por sí sola no cambia ningún perfil.\n\n[Notas de la versión](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
    de_DE:
      'Erstveröffentlichung für StartOS. Verbinde Radarr und Sonarr über StartOS und lege in Profilarr fest, was wann synchronisiert wird. Die Verbindung allein ändert keine Profile.\n\n[Versionshinweise](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
    pl_PL:
      'Pierwsze wydanie dla StartOS. Połącz Radarr i Sonarr w StartOS, a potem wybierz w Profilarr, co i kiedy synchronizować. Samo połączenie nie zmienia żadnych profili.\n\n[Informacje o wydaniu](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
    fr_FR:
      'Version initiale pour StartOS. Connectez Radarr et Sonarr depuis StartOS, puis choisissez dans Profilarr quoi synchroniser et quand. La connexion seule ne modifie aucun profil.\n\n[Notes de version](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
