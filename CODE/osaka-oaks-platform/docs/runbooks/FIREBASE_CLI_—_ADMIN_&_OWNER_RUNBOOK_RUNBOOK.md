---
title: IdP & Federation Matrix
tags: [iam, oidc, saml, okta, auth0, authentik, line, login.gov, id.me, firebase]
status: reference
created: 2026-07-15
review-by: 2027-01-15
---

# IdP & federation matrix

> [!abstract] TL;DR
> Pick the **plane** from who the user is, not from which IdP you already have a login to. Pick **OIDC** unless the relying party leaves you no choice. Everything else — roles, scopes, assurance — follows from those two.

---

## 1. The plane gate

Answer in order. Stop at the first yes.

- [ ] Is this person **paid by Osaka Oaks** (employee/contractor)? → **Workforce · Okta**
- [ ] Does the app require **government-grade identity proofing** (IAL2)? → **Citizen · Login.gov and/or ID.me**
- [ ] Is this person a **member of a customer organization**? → **Customer · Auth0**
- [ ] Is this an anonymous-ish **end consumer / player**? → **Consumer · Firebase**

If two boxes are checked for one app, the app is doing two jobs. Split it, or the tenant boundary is a comment rather than a control.

**Authentik is never an answer to this gate.** It is the audit system of record — the receiver, not an IdP for humans.

## 2. Provider comparison

| | Okta | Auth0 | Authentik | Firebase | Login.gov | ID.me |
|---|---|---|---|---|---|---|
| **Plane** | Workforce | Customer | Audit SoR | Consumer | Citizen | Citizen |
| **Hosting** | SaaS | SaaS | Self-hosted | SaaS | Gov SaaS | SaaS |
| **Protocols** | OIDC, SAML2 | OIDC, SAML2 | OIDC, SAML2, LDAP | OIDC | OIDC, SAML2 | OIDC, SAML2 |
| **Client auth** | secret / PKCE | secret / PKCE | secret / PKCE | API key | **`private_key_jwt`** | secret |
| **Identity proofing** | ✗ | ✗ | ✗ | ✗ | **IAL1/IAL2** | **Verified** |
| **MFA** | Full incl. FastPass | Yes | Yes | Basic | PIV/CAC, TOTP, phone | TOTP, phone |
| **LINE support** | ✗ | **First-party** | Generic OAuth (DIY) | ✗ | ✗ | ✗ |
| **User lifecycle** | SCIM in/out | Limited | Limited | ✗ | N/A — not yours | N/A — not yours |
| **Onboarding lead** | Days | Hours | Hours | Hours | **Weeks–months (sponsorship)** | **Weeks (agreement)** |
| **Free ceiling** | n/a (paid) | 25k MAU, **2 social** | Self-hosted | Generous | n/a | n/a |
| **Emits to Authentik** | Event Hooks | Log Streams | — | Blocking function | App-side only | App-side only |

> [!warning] Two ceilings that decide architecture
> **Auth0 free = 2 social connections.** LINE + Google fills it. A third provider is a paid-plan decision, not a config decision.
> **Login.gov and ID.me need agreements.** They are calendar items measured in weeks. Start them the sprint you decide, not the sprint you build.

## 3. OIDC vs SAML

```mermaid
flowchart TB
  Q1{"Does the relying party<br/>support OIDC?"}
  Q1 -->|yes| OIDC["OIDC + Authorization Code + PKCE<br/>✔ default"]
  Q1 -->|no| Q2{"Is the RP replaceable<br/>within this quarter?"}
  Q2 -->|yes| OIDC
  Q2 -->|no| SAML["SAML 2.0 — by exception.<br/>Record it in the ADR.<br/>Metadata URL in app.yaml,<br/>never a pasted cert."]
```

| | OIDC | SAML 2.0 |
|---|---|---|
| Token | JWT, JSON, JWKS-verified | XML assertion, XML-DSig |
| Key rotation | Fetch JWKS, honor `kid` | Swap certs by hand, per SP |
| Mobile / SPA | Native fit (PKCE) | Awkward — needs a web view |
| Vuln class | Mostly implementation (skipped `aud`/`nonce` checks) | **Signature wrapping, canonicalization, replay** — structural |
| Discovery | `/.well-known/openid-configuration` | Metadata XML |
| Where it's mandatory | — | Some federal SPs, some legacy vendors |

**Default OIDC. SAML by exception, documented.** The SAML vuln classes are the kind that survive code review because the XML library, not your code, is where they live.

### Prohibited, everywhere

| Flow | Why |
|---|---|
| Implicit (`response_type=token`) | Token in the URL fragment → browser history, referrer, logs |
| Resource Owner Password (ROPC) | The app touches the password; defeats federation, MFA, and every proofing claim |
| Unpinned `redirect_uri` wildcards | Open redirector → token theft |
| Long-lived access tokens (>1h) | You cannot revoke a JWT. Schema caps at 3600s; longer needs an ADR |

## 4. Assurance levels — what each IdP can actually assert

| Level | Meaning | Who can assert it |
|---|---|---|
| **IAL1** | Self-asserted identity. Nobody checked. | Auth0 (LINE, Google), Firebase, Okta |
| **IAL2** | Evidence-based proofing, remote or in-person | Login.gov (IAL2), ID.me (verified) |
| **IAL3** | In-person / supervised remote | Neither, in our config |
| **AAL1** | Single factor | Firebase default |
| **AAL2** | MFA — something you have | Okta, Auth0, Login.gov, ID.me |
| **AAL3** | Hardware-based, phishing-resistant | Okta FastPass / WebAuthn, Login.gov PIV/CAC |

> [!danger] The claim that has to be checked
> Declaring `ial: 2` in `app.yaml` does nothing on its own. Requesting `acr_values=.../ial/2` does nothing on its own. **The validator must compare the returned `acr` to the required value and reject a mismatch** (runbook §3.3). Skip that and "we support Login.gov IAL2" is marketing, not a control.

## 5. Claims cheat sheet

| Claim | Use | Trap |
|---|---|---|
| `iss` | Half the user key | Must be an exact string match, not a prefix |
| `sub` | The other half | Unique **per issuer only**. Four planes → collisions |
| `aud` | Is this token for me? | Skipping it accepts tokens minted for a different app in the same tenant |
| `exp` / `nbf` | Freshness | Clock skew ≤ 60s. NTP is not optional |
| `nonce` | Replay defense | Must be checked against the value you sent — generating it isn't checking it |
| `acr` | Assurance actually delivered | See §4 |
| `email` | Display | **Not** an identifier. Mutable, reusable, absent for LINE without approval |
| `role` | Supabase's Postgres role | Auth0 strips non-namespaced claims from **access** tokens — use the ID token |
| `https://osakaoaks.org/orgs` | Org context for RLS | Context, not authority. The DB row decides |

## 6. Per-app assignment

| App | Plane | IdP | Protocol | IAL/AAL | Roles from |
|---|---|---|---|---|---|
| business-app | Customer | Auth0 (LINE, Google) | OIDC | 1 / 2 | `organization_members` |
| business-app admin | Workforce | Okta | OIDC | 1 / 2 | Okta group `sys-admin-business-app` |
| VeteransConnect | Citizen | Login.gov, ID.me | OIDC | **2** / 2 | `organization_members` + `identity_links` |
| LedgerLens | Citizen | Login.gov | OIDC | **2** / 2 | `organization_members` |
| Nihon Quest | Consumer | Firebase | OIDC | 1 / 1 | none (single-player scope) |
| AWS console | Workforce | Okta | SAML2 *(exception — AWS IdC)* | 1 / 3 | Okta group → permission set |
| `myauth` | **?** | **?** | **?** | **?** | **?** |

> [!question] `myauth` — unresolved
> This term doesn't map to anything in ADR-0001 or ADR-0002, and the two plausible readings pull the architecture in opposite directions:
>
> 1. **Japan's MyNumber / マイナポータル (JPKI)** — a fifth *citizen* plane for Japan, mirroring what Login.gov/ID.me do for the US. Card-and-reader or smartphone JPKI, a very different proofing and consent model, and its own agreement process. If this is what's meant, it's an ADR of its own, not a row in this table.
> 2. **An in-house "my auth" credential store** — which contradicts the first line of the README ("no application stores passwords") and would be a fifth plane invisible to Authentik, i.e. the exact thing ADR-0002 rejected Supabase Auth for.
> 3. Something else entirely — a vendor or internal tool not in these docs.
>
> **Resolve before the manifest schema hardens.** The `provider` enum in `schemas/iam.schema.json` is a closed list on purpose; adding a value is the moment to have this argument, and it's much cheaper now than after two apps depend on the answer.

# Firebase CLI Command Reference

A categorized quick-reference guide for commonly used **Firebase CLI commands**.

The Firebase CLI lets you initialize projects, manage authentication, configure Firebase services, run applications locally, deploy resources, inspect logs, manage databases, and automate Firebase workflows from the terminal.

> **Note:** Available commands may depend on your installed Firebase CLI version, enabled Google Cloud services, billing plan, and project permissions.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [General Syntax](#general-syntax)
- [Administrative Commands](#administrative-commands)
- [Project and App Management](#project-and-app-management)
- [Deployment and Local Development](#deployment-and-local-development)
- [App Distribution](#app-distribution)
- [App Hosting](#app-hosting)
- [Authentication](#authentication)
- [Cloud Firestore](#cloud-firestore)
- [Cloud Functions](#cloud-functions)
- [Crashlytics](#crashlytics)
- [Data Connect](#data-connect)
- [Firebase Extensions](#firebase-extensions)
- [Firebase Hosting](#firebase-hosting)
- [Realtime Database](#realtime-database)
- [Remote Config](#remote-config)
- [Common Workflow](#common-workflow)
- [Useful Global Options](#useful-global-options)
- [Safety Notes](#safety-notes)

---
````markdown
# Firebase CLI Command Reference

A categorized quick-reference guide for commonly used **Firebase CLI commands**.

The Firebase CLI lets you initialize projects, manage authentication, configure Firebase services, run applications locally, deploy resources, inspect logs, manage databases, and automate Firebase workflows from the terminal.

> **Note:** Available commands may depend on your installed Firebase CLI version, enabled Google Cloud services, billing plan, and project permissions.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [General Syntax](#general-syntax)
- [Administrative Commands](#administrative-commands)
- [Project and App Management](#project-and-app-management)
- [Deployment and Local Development](#deployment-and-local-development)
- [App Distribution](#app-distribution)
- [App Hosting](#app-hosting)
- [Authentication](#authentication)
- [Cloud Firestore](#cloud-firestore)
- [Cloud Functions](#cloud-functions)
- [Crashlytics](#crashlytics)
- [Data Connect](#data-connect)
- [Firebase Extensions](#firebase-extensions)
- [Firebase Hosting](#firebase-hosting)
- [Realtime Database](#realtime-database)
- [Remote Config](#remote-config)
- [Common Workflow](#common-workflow)
- [Useful Global Options](#useful-global-options)
- [Safety Notes](#safety-notes)

---

## Prerequisites

Install the Firebase CLI globally with npm:

```bash
npm install -g firebase-tools
````

Verify the installation:

```bash
firebase --version
```

Sign in to Firebase:

```bash
firebase login
```

---

## General Syntax

Firebase commands generally follow this format:

```bash
firebase <command> [subcommand] [options]
```

Example:

```bash
firebase deploy --only hosting
```

To view help for a specific command:

```bash
firebase help <command>
```

Example:

```bash
firebase help deploy
```

---

# Administrative Commands

Administrative commands handle Firebase CLI setup, authentication, project selection, and access to Firebase resources.

| Command                  | Description                                                          |
| ------------------------ | -------------------------------------------------------------------- |
| `firebase help`          | Displays Firebase CLI help information.                              |
| `firebase init`          | Initializes Firebase services in the current directory.              |
| `firebase login`         | Signs in to Firebase using a browser.                                |
| `firebase login:add`     | Adds another Google account to the Firebase CLI.                     |
| `firebase login:list`    | Lists accounts currently connected to the CLI.                       |
| `firebase login:use`     | Selects which connected account the CLI should use.                  |
| `firebase login:ci`      | Generates a CI authentication token for legacy automation workflows. |
| `firebase logout`        | Signs the current account out of Firebase.                           |
| `firebase open`          | Opens Firebase project resources in a browser.                       |
| `firebase use`           | Displays or changes the active Firebase project.                     |
| `firebase projects:list` | Lists Firebase projects available to the current account.            |

### Initialize a project

```bash
firebase init
```

During initialization, Firebase may ask which services you want to configure, such as:

* Hosting
* Firestore
* Functions
* Realtime Database
* Storage
* App Hosting
* Data Connect
* Emulators

### Set the active project

```bash
firebase use PROJECT_ID
```

Create a project alias:

```bash
firebase use --add
```

Example aliases:

```text
development
staging
production
```

---

# Project and App Management

These commands manage Firebase projects and registered client applications.

## Firebase projects

| Command                         | Description                                                 |
| ------------------------------- | ----------------------------------------------------------- |
| `firebase projects:addfirebase` | Adds Firebase services to an existing Google Cloud project. |
| `firebase projects:create`      | Creates a new Firebase project.                             |
| `firebase projects:list`        | Lists Firebase projects available to the current account.   |

### Create a project

```bash
firebase projects:create PROJECT_ID
```

Example:

```bash
firebase projects:create osaka-oaks-dev
```

---

## Firebase applications

| Command                   | Description                                                |
| ------------------------- | ---------------------------------------------------------- |
| `firebase apps:create`    | Registers a new Firebase application.                      |
| `firebase apps:list`      | Lists applications registered in a project.                |
| `firebase apps:sdkconfig` | Displays an application's Firebase SDK configuration.      |
| `firebase setup:web`      | Legacy command for configuring a Firebase web application. |

### List registered applications

```bash
firebase apps:list
```

### Create a web application

```bash
firebase apps:create WEB "Osaka Oaks Web"
```

### Retrieve a web application's SDK configuration

```bash
firebase apps:sdkconfig WEB APP_ID
```

---

## Android SHA certificate hashes

Android applications may require SHA certificate fingerprints for services such as Google Sign-In, phone authentication, and Dynamic Links.

| Command                            | Description                                            |
| ---------------------------------- | ------------------------------------------------------ |
| `firebase apps:android:sha:create` | Adds a SHA certificate hash to an Android application. |
| `firebase apps:android:sha:delete` | Removes a SHA certificate hash.                        |
| `firebase apps:android:sha:list`   | Lists registered SHA certificate hashes.               |

Example:

```bash
firebase apps:android:sha:list APP_ID
```

---

# Deployment and Local Development

These commands deploy Firebase resources or run the application locally.

| Command           | Description                                                         |
| ----------------- | ------------------------------------------------------------------- |
| `firebase deploy` | Deploys configured Firebase resources to the active project.        |
| `firebase serve`  | Runs supported Firebase resources using a local development server. |

## Deploy all configured resources

```bash
firebase deploy
```

## Deploy a specific service

```bash
firebase deploy --only hosting
```

Common deployment targets include:

```bash
firebase deploy --only hosting
firebase deploy --only functions
firebase deploy --only firestore
firebase deploy --only database
firebase deploy --only storage
firebase deploy --only auth
firebase deploy --only dataconnect
```

Deploy multiple targets:

```bash
firebase deploy --only hosting,functions
```

> Deploying only the required resource is usually faster and reduces the chance of accidentally changing unrelated services.

## Run locally

```bash
firebase serve
```

For modern local development, Firebase Emulator Suite is generally preferred when supported:

```bash
firebase emulators:start
```

---

# App Distribution

Firebase App Distribution delivers Android and iOS pre-release builds to testers.

| Command                                   | Description                                   |
| ----------------------------------------- | --------------------------------------------- |
| `firebase appdistribution:distribute`     | Uploads and distributes an application build. |
| `firebase appdistribution:testers:add`    | Adds testers.                                 |
| `firebase appdistribution:testers:remove` | Removes testers.                              |
| `firebase appdistribution:testers:list`   | Lists registered testers.                     |
| `firebase appdistribution:groups:create`  | Creates a tester group.                       |
| `firebase appdistribution:groups:delete`  | Deletes a tester group.                       |
| `firebase appdistribution:groups:list`    | Lists tester groups.                          |

### Distribute an Android build

```bash
firebase appdistribution:distribute app-release.apk \
  --app APP_ID \
  --groups qa-team \
  --release-notes "Authentication and navigation updates"
```

### Add testers

```bash
firebase appdistribution:testers:add \
  tester1@example.com \
  tester2@example.com
```

---

# App Hosting

Firebase App Hosting supports deploying modern web applications with managed infrastructure.

## Backend management

| Command                               | Description                           |
| ------------------------------------- | ------------------------------------- |
| `firebase apphosting:backends:create` | Creates an App Hosting backend.       |
| `firebase apphosting:backends:get`    | Displays information about a backend. |
| `firebase apphosting:backends:list`   | Lists App Hosting backends.           |
| `firebase apphosting:backends:delete` | Deletes an App Hosting backend.       |

## Configuration

| Command                               | Description                        |
| ------------------------------------- | ---------------------------------- |
| `firebase apphosting:config:export`   | Exports App Hosting configuration. |
| `firebase apphosting:rollouts:create` | Creates a new backend rollout.     |

## Secrets

| Command                                   | Description                          |
| ----------------------------------------- | ------------------------------------ |
| `firebase apphosting:secrets:set`         | Creates or updates a secret.         |
| `firebase apphosting:secrets:grantaccess` | Grants a backend access to a secret. |
| `firebase apphosting:secrets:describe`    | Displays secret metadata.            |
| `firebase apphosting:secrets:access`      | Reads a secret value when permitted. |

Example:

```bash
firebase apphosting:secrets:set DATABASE_URL
```

> Never commit API keys, credentials, private keys, or production secrets directly to Git.

---

# Authentication

Firebase Authentication commands are primarily used to move user accounts between systems or environments.

| Command                | Description                                 |
| ---------------------- | ------------------------------------------- |
| `firebase auth:export` | Exports Firebase Authentication users.      |
| `firebase auth:import` | Imports users into Firebase Authentication. |

## Export users

```bash
firebase auth:export users.json
```

Export as CSV:

```bash
firebase auth:export users.csv --format=csv
```

## Import users

```bash
firebase auth:import users.json
```

When importing password hashes, additional hashing parameters may be required.

> Treat exported user files as sensitive data. They may contain email addresses, identifiers, password hashes, and account metadata.

---

# Cloud Firestore

Firestore commands manage database locations, databases, indexes, and stored documents.

## Locations

| Command                        | Description                                   |
| ------------------------------ | --------------------------------------------- |
| `firebase firestore:locations` | Lists available Firestore resource locations. |

```bash
firebase firestore:locations
```

---

## Database management

| Command                               | Description                          |
| ------------------------------------- | ------------------------------------ |
| `firebase firestore:databases:create` | Creates a Firestore database.        |
| `firebase firestore:databases:list`   | Lists Firestore databases.           |
| `firebase firestore:databases:get`    | Displays database information.       |
| `firebase firestore:databases:update` | Updates supported database settings. |
| `firebase firestore:databases:delete` | Deletes a Firestore database.        |

Example:

```bash
firebase firestore:databases:list
```

---

## Index management

| Command                      | Description                       |
| ---------------------------- | --------------------------------- |
| `firebase firestore:indexes` | Lists deployed Firestore indexes. |

```bash
firebase firestore:indexes
```

Firestore indexes are commonly defined in:

```text
firestore.indexes.json
```

Deploy indexes:

```bash
firebase deploy --only firestore:indexes
```

---

## Delete Firestore data

| Command                     | Description                                      |
| --------------------------- | ------------------------------------------------ |
| `firebase firestore:delete` | Deletes documents or collections from Firestore. |

Example:

```bash
firebase firestore:delete users/test-user
```

Delete a collection recursively:

```bash
firebase firestore:delete users --recursive
```

> Firestore deletion commands can permanently remove production data. Check the active project before running them.

---

# Cloud Functions

Cloud Functions commands manage deployed functions, logs, runtime configuration, secrets, and local testing.

## Function management

| Command                     | Description                                  |
| --------------------------- | -------------------------------------------- |
| `firebase functions:delete` | Deletes one or more deployed functions.      |
| `firebase functions:list`   | Lists deployed functions.                    |
| `firebase functions:log`    | Displays function logs.                      |
| `firebase functions:shell`  | Starts an interactive local Functions shell. |

### List functions

```bash
firebase functions:list
```

### View logs

```bash
firebase functions:log
```

View logs for a specific function:

```bash
firebase functions:log --only functionName
```

### Delete a function

```bash
firebase functions:delete functionName
```

Specify a region when required:

```bash
firebase functions:delete functionName --region us-central1
```

---

## Legacy runtime configuration

| Command                            | Description                                    |
| ---------------------------------- | ---------------------------------------------- |
| `firebase functions:config:clone`  | Copies runtime configuration between projects. |
| `firebase functions:config:export` | Exports runtime configuration.                 |
| `firebase functions:config:get`    | Displays runtime configuration.                |
| `firebase functions:config:set`    | Sets runtime configuration values.             |
| `firebase functions:config:unset`  | Removes runtime configuration values.          |

Many `functions:config` workflows are deprecated in favor of environment variables, parameterized configuration, and Secret Manager.

Legacy example:

```bash
firebase functions:config:get
```

---

## Function secrets

| Command                              | Description                            |
| ------------------------------------ | -------------------------------------- |
| `firebase functions:secrets:set`     | Creates or updates a secret.           |
| `firebase functions:secrets:get`     | Displays secret metadata.              |
| `firebase functions:secrets:access`  | Reads a secret version when permitted. |
| `firebase functions:secrets:destroy` | Destroys a secret version.             |
| `firebase functions:secrets:prune`   | Removes unused secret versions.        |

Set a secret:

```bash
firebase functions:secrets:set API_KEY
```

Prune unused secret versions:

```bash
firebase functions:secrets:prune
```

---

# Crashlytics

Crashlytics commands upload mapping and symbol files so production crash reports can be translated into readable stack traces.

## Android mapping files

| Command                                       | Description                          |
| --------------------------------------------- | ------------------------------------ |
| `firebase crashlytics:mappingfile:generateid` | Generates a mapping file identifier. |
| `firebase crashlytics:mappingfile:upload`     | Uploads an Android mapping file.     |

## Native symbols

| Command                               | Description                   |
| ------------------------------------- | ----------------------------- |
| `firebase crashlytics:symbols:upload` | Uploads native debug symbols. |

Example:

```bash
firebase crashlytics:symbols:upload \
  --app=APP_ID \
  path/to/symbols
```

---

# Data Connect

Firebase Data Connect provides managed relational data services backed by PostgreSQL.

## Service management

| Command                              | Description                             |
| ------------------------------------ | --------------------------------------- |
| `firebase dataconnect:services:list` | Lists configured Data Connect services. |

```bash
firebase dataconnect:services:list
```

## SQL management

| Command                            | Description                                                       |
| ---------------------------------- | ----------------------------------------------------------------- |
| `firebase dataconnect:sql:diff`    | Shows differences between the local schema and deployed database. |
| `firebase dataconnect:sql:migrate` | Applies database migrations.                                      |
| `firebase dataconnect:sql:grant`   | Grants supported SQL access or permissions.                       |

Check proposed SQL changes:

```bash
firebase dataconnect:sql:diff
```

Apply migrations:

```bash
firebase dataconnect:sql:migrate
```

## SDK generation

| Command                             | Description                                                   |
| ----------------------------------- | ------------------------------------------------------------- |
| `firebase dataconnect:sdk:generate` | Generates application SDK code from Data Connect definitions. |

```bash
firebase dataconnect:sdk:generate
```

---

# Firebase Extensions

Firebase Extensions install and manage packaged Firebase integrations.

## Extension management

| Command                    | Description                                            |
| -------------------------- | ------------------------------------------------------ |
| `firebase ext`             | Displays extension-related help and commands.          |
| `firebase ext:configure`   | Updates an installed extension's configuration.        |
| `firebase ext:info`        | Displays information about an extension.               |
| `firebase ext:install`     | Installs an extension.                                 |
| `firebase ext:sdk:install` | Installs an extension through supported SDK workflows. |
| `firebase ext:list`        | Lists installed extensions.                            |
| `firebase ext:uninstall`   | Removes an extension.                                  |
| `firebase ext:update`      | Updates an extension.                                  |
| `firebase ext:export`      | Exports installed extension configuration.             |

List installed extensions:

```bash
firebase ext:list
```

Install an extension:

```bash
firebase ext:install PUBLISHER_ID/EXTENSION_ID
```

Export extension configuration:

```bash
firebase ext:export
```

---

## Extension publisher commands

These commands are intended for extension developers and publishers.

| Command                        | Description                                           |
| ------------------------------ | ----------------------------------------------------- |
| `firebase ext:dev:init`        | Initializes local extension development files.        |
| `firebase ext:dev:list`        | Lists local development extensions.                   |
| `firebase ext:dev:register`    | Registers an extension for development or publishing. |
| `firebase ext:dev:deprecate`   | Marks an extension or version as deprecated.          |
| `firebase ext:dev:undeprecate` | Removes a deprecation status.                         |
| `firebase ext:dev:upload`      | Uploads an extension version.                         |
| `firebase ext:dev:usage`       | Displays extension usage information.                 |

---

# Firebase Hosting

Firebase Hosting commands manage websites, preview channels, releases, and hosting sites.

## Hosting sites

| Command                         | Description                                |
| ------------------------------- | ------------------------------------------ |
| `firebase hosting:disable`      | Disables Firebase Hosting for a site.      |
| `firebase hosting:sites:create` | Creates an additional Hosting site.        |
| `firebase hosting:sites:delete` | Deletes a Hosting site.                    |
| `firebase hosting:sites:get`    | Displays information about a Hosting site. |
| `firebase hosting:sites:list`   | Lists Hosting sites.                       |

Create a site:

```bash
firebase hosting:sites:create osaka-oaks-staging
```

List sites:

```bash
firebase hosting:sites:list
```

---

## Preview channels

Preview channels create temporary or controlled Hosting deployments for testing before production.

| Command                           | Description                             |
| --------------------------------- | --------------------------------------- |
| `firebase hosting:channel:create` | Creates a preview channel.              |
| `firebase hosting:channel:delete` | Deletes a preview channel.              |
| `firebase hosting:channel:deploy` | Deploys content to a preview channel.   |
| `firebase hosting:channel:list`   | Lists preview channels.                 |
| `firebase hosting:channel:open`   | Opens a preview channel in the browser. |

Deploy a preview:

```bash
firebase hosting:channel:deploy feature-auth
```

Open it:

```bash
firebase hosting:channel:open feature-auth
```

Preview channels work well for:

* Pull-request testing
* Authentication changes
* Stakeholder review
* Staging validation
* Temporary demonstrations

---

## Clone Hosting content

| Command                  | Description                                         |
| ------------------------ | --------------------------------------------------- |
| `firebase hosting:clone` | Copies a Hosting version between sites or channels. |

This can be useful when promoting a tested build without rebuilding it.

---

# Realtime Database

Realtime Database commands read, write, update, profile, and manage database instances.

## Data operations

| Command                    | Description                            |
| -------------------------- | -------------------------------------- |
| `firebase database:get`    | Reads data from a database path.       |
| `firebase database:push`   | Adds data using a generated child key. |
| `firebase database:remove` | Removes data from a path.              |
| `firebase database:set`    | Replaces data at a path.               |
| `firebase database:update` | Updates selected child values.         |

### Read data

```bash
firebase database:get /users
```

### Write data

```bash
firebase database:set /settings '{"maintenance": false}'
```

### Update data

```bash
firebase database:update /settings '{"theme": "dark"}'
```

### Remove data

```bash
firebase database:remove /temporary-data
```

> `database:set` replaces the value at the selected path. Use `database:update` when you only want to change selected fields.

---

## Instance management

| Command                              | Description                           |
| ------------------------------------ | ------------------------------------- |
| `firebase database:instances:create` | Creates a Realtime Database instance. |
| `firebase database:instances:list`   | Lists Realtime Database instances.    |

```bash
firebase database:instances:list
```

---

## Profiling

| Command                     | Description                                          |
| --------------------------- | ---------------------------------------------------- |
| `firebase database:profile` | Profiles Realtime Database activity and performance. |

```bash
firebase database:profile
```

---

# Remote Config

Remote Config commands retrieve templates, inspect versions, roll back changes, and manage experiments or rollouts.

## Version management

| Command                               | Description                                  |
| ------------------------------------- | -------------------------------------------- |
| `firebase remoteconfig:versions:list` | Lists Remote Config template versions.       |
| `firebase remoteconfig:get`           | Retrieves the active Remote Config template. |
| `firebase remoteconfig:rollback`      | Restores a previous template version.        |

Get the current template:

```bash
firebase remoteconfig:get
```

List versions:

```bash
firebase remoteconfig:versions:list
```

Roll back:

```bash
firebase remoteconfig:rollback --version-number VERSION_NUMBER
```

---

## Experiments

| Command                                    | Description                      |
| ------------------------------------------ | -------------------------------- |
| `firebase remoteconfig:experiments:list`   | Lists Remote Config experiments. |
| `firebase remoteconfig:experiments:get`    | Displays experiment details.     |
| `firebase remoteconfig:experiments:delete` | Deletes an experiment.           |

---

## Rollouts

| Command                                 | Description                   |
| --------------------------------------- | ----------------------------- |
| `firebase remoteconfig:rollouts:list`   | Lists Remote Config rollouts. |
| `firebase remoteconfig:rollouts:get`    | Displays rollout details.     |
| `firebase remoteconfig:rollouts:delete` | Deletes a rollout.            |

---

# Common Workflow

A normal Firebase development workflow may look like this:

## 1. Sign in

```bash
firebase login
```

## 2. Confirm available projects

```bash
firebase projects:list
```

## 3. Select the correct project

```bash
firebase use development
```

## 4. Initialize Firebase locally

```bash
firebase init
```

## 5. Run local emulators

```bash
firebase emulators:start
```

## 6. Deploy a preview

```bash
firebase hosting:channel:deploy feature-auth
```

## 7. Deploy to production

```bash
firebase use production
firebase deploy
```

## 8. Check function logs

```bash
firebase functions:log
```

---

# Useful Global Options

Many Firebase commands support global options.

| Option                 | Purpose                                               |
| ---------------------- | ----------------------------------------------------- |
| `--project PROJECT_ID` | Runs a command against a specific project.            |
| `--only TARGETS`       | Limits deployment or execution to selected services.  |
| `--except TARGETS`     | Excludes selected services.                           |
| `--json`               | Returns machine-readable JSON output when supported.  |
| `--non-interactive`    | Prevents interactive prompts in automation.           |
| `--debug`              | Displays detailed debugging information.              |
| `--force`              | Bypasses certain confirmation prompts. Use carefully. |

Example:

```bash
firebase deploy \
  --project osaka-oaks-prod \
  --only hosting \
  --non-interactive
```

---

# Safety Notes

Before running a destructive or production command, confirm the active project:

```bash
firebase use
```

Pay special attention to commands such as:

```bash
firebase firestore:delete
firebase database:remove
firebase functions:delete
firebase hosting:sites:delete
firebase projects:delete
```

Recommended project separation:

```text
osaka-oaks-dev
osaka-oaks-staging
osaka-oaks-prod
```

Recommended aliases:

```bash
firebase use --add
```

Example `.firebaserc` structure:

```json
{
  "projects": {
    "development": "osaka-oaks-dev",
    "staging": "osaka-oaks-staging",
    "production": "osaka-oaks-prod"
  }
}
```

Deploy explicitly when working with production:

```bash
firebase deploy --project osaka-oaks-prod --only hosting
```

> A five-second project check is cheaper than explaining why the production database vanished.

```
```
