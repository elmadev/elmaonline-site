# Elma Online site monorepo

This is a monorepo for the [node backend](https://github.com/elmadev/elmaonline-site/tree/dev/api), [react frontend](https://github.com/elmadev/elmaonline-site/tree/dev/web) and [discord bot](https://github.com/elmadev/elmaonline-site/tree/dev/discord) for the elma online site. See the readme's in the individual folders for more information on each project.

## Root commands

- `yarn` installs the root deps and on first install executes `yarn` in all sub projects
- `yarn install:all` executes `yarn` in all sub projects
- `yarn start` starts web and api in the same terminal
- `yarn start:lan` starts frontend with local IP support and forwarding api calls to IP

## Communication

Feel free to create issues/discussions here on github in order to discuss things related to the project. You can also join the [elma discord](https://discord.gg/j5WMFC6) #developers channel to chat.

When working on a feature make sure you assign yourself to the related issue so we avoid multiple people doing the same work.

For major chances on big ticket features such as replays, battles, profile, levels (and code architecture) make sure you join the discussion first, there most likely is one already, and reach some kind of consensus. Of course some experimentation to aid the discussion is fine.

## Deploying

Deploys are done by GitHub Actions in [.github/workflows](.github/workflows). `dev` is the only long-lived branch: it deploys to test automatically, and production is released from it manually.

### Test

Every push to `dev` (for example a merged PR) deploys the parts that changed:

| Folder changed | Workflow                                                                      | Deploys to             |
| -------------- | ----------------------------------------------------------------------------- | ---------------------- |
| `api/`         | [api-deployment-test.yml](.github/workflows/api-deployment-test.yml)          | apitest.elma.online    |
| `web/`         | [web-deployment-test.yml](.github/workflows/web-deployment-test.yml)          | test.elma.online       |
| `discord/`     | [discord-deployment-test.yml](.github/workflows/discord-deployment-test.yml)  | test discord bot       |
| `web/` components, stories, `.storybook` | [storybook-deployment.yml](.github/workflows/storybook-deployment.yml)        | GitHub Pages           |

Put `skip ci` in the commit message to skip a test deploy. Each workflow can also be run by hand from the Actions tab.

### Production

Production is released with the [Release to production](.github/workflows/release.yml) workflow:

1. Check that the change works on test.
2. Go to **Actions → Release to production → Run workflow**.
3. Optional inputs:
   - **version**: the tag name. Leave it empty to get `vYYYY.MM.DD` (or `vYYYY.MM.DD.2`, `.3`, … for more releases on the same day). A custom name must start with `v`.
   - **deploy_all**: deploy api, discord and web even if they didn't change.
4. A reviewer (Kopaka) has to approve the run.

The workflow then:

1. Tags the current `dev` HEAD and creates a GitHub release with auto-generated notes.
2. Compares it with the previous `v*` tag, and only deploys the folders (`api/`, `discord/`, `web/`) that changed, unless **deploy_all** is ticked.
3. Deploys each changed part:
   - **api**: checks out the tag on the live server, runs `yarn install` and restarts `api` in pm2.
   - **discord**: runs after api (both use the same checkout on the server), then installs and restarts `discord` in pm2.
   - **web**: builds the tag with the live settings and copies the build to the server.

The live server's checkout sits on the release tag (detached HEAD), so don't `git pull` there by hand. To see what's live, look at the latest [release](https://github.com/elmadev/elmaonline-site/releases).
