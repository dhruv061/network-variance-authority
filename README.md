<div align="center">
  <img src="src/nva.svg" width="82" height="82" alt="Network Variance Authority (NVA) logo">
  <h1>Network Variance Authority (NVA)</h1>
  <p><strong>Local Police of your cloud network</strong></p>
  <p>A local-first multi-cloud IPAM &amp; private IPv4 authority to detect CIDR overlaps, calculate usable IPs, map WireGuard VPN addresses to VMs, and fetch AWS VPC, Azure VNet &amp; GCP subnet ranges directly — read-only and private.</p>

  <p>
    <img src="https://img.shields.io/badge/Multi--Cloud-IPAM-e87827?style=flat-square" alt="Multi-Cloud IPAM">
    <img src="https://img.shields.io/badge/CIDR-Overlap%20Guard-b42336?style=flat-square" alt="CIDR Overlap Guard">
    <img src="https://img.shields.io/badge/VPC%20%26%20VNet-Direct%20Fetch-2563eb?style=flat-square" alt="VPC and VNet Direct Fetch">
    <img src="https://img.shields.io/badge/WireGuard-VPN%20IP%20Maps-7c3aed?style=flat-square&logo=wireguard&logoColor=white" alt="WireGuard VPN IP Maps">
    <img src="https://img.shields.io/badge/Security-Read--Only%20CLI-087b56?style=flat-square&logo=gnubash&logoColor=white" alt="Read-Only CLI">
    <img src="https://img.shields.io/badge/Privacy-100%25%20Local--First-0d9488?style=flat-square" alt="100% Local-First">
  </p>

  <p>
    <a href="#screenshots">Screenshots</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#direct-cloud-fetch">Direct Cloud Fetch</a> ·
    <a href="#backups">Backups</a> ·
    <a href="#development">Development</a>
  </p>
</div>

---

<a id="screenshots"></a>

## 📸 Screenshots

| [🌐 Networks](#networks) | [🔐 VPN mappings](#vpn-mappings) | [☁️ Cloud providers](#cloud-providers) |
| :---: | :---: | :---: |
| [![Subnet cards and IP capacity across nine clouds](docs/images/networks.png)](docs/images/networks.png) | [![WireGuard addresses and destination VMs in dark mode](docs/images/vpn-dark.png)](docs/images/vpn-dark.png) | [![Twelve provider profiles with reservation settings](docs/images/providers.png)](docs/images/providers.png) |

<sub>Click any screenshot to view full size. All screenshots use fictional demo data.</sub>

---

## ✨ Why NVA?

| | Capability | What it does |
| :---: | :--- | :--- |
| 🛡️ | **Overlap protection** | Blocks duplicate, nested, and overlapping RFC 1918 CIDRs across every cloud before saving. |
| 🧮 | **Accurate usable IPs** | Subtracts provider-reserved start/end addresses automatically (fixed policies for Azure, GCP, AWS, Oracle; configurable for the rest). |
| ⬇️ | **Direct cloud fetch** | Pulls IPv4 subnets straight from 11 cloud CLIs with read-only checks and a review step — no CSVs, file uploads, or copy-paste. |
| 🔐 | **VPN IP tracing** | Maps Pritunl WireGuard tunnel IPs to destination VMs and validates linked VM addresses against subnet usable ranges. |
| 🗄️ | **Zero DB setup** | Uses Node.js 24's built-in SQLite (`node:sqlite`). No Postgres, MySQL, hosted DB, or cloud credentials stored. |
| 💻 | **Local-only & fast** | Runs on `127.0.0.1` with light/dark themes, keyboard search (`/`), grid/list views, and instant JSON export. |

---

<a id="quick-start"></a>

## 🚀 Quick start

### Option 1 — Docker Compose (recommended for manual planning)

```sh
git clone https://github.com/dhruv061/NVA-Network-Variance-Authority.git
cd NVA-Network-Variance-Authority
docker compose up -d --build
```

Open **[http://127.0.0.1:4317](http://127.0.0.1:4317)** and click **Add network**. A fresh workspace includes 12 built-in cloud providers with zero networks or mappings.

| Task | Command |
| :--- | :--- |
| Check status | `docker compose ps` |
| View logs | `docker compose logs -f nva` |
| Stop (keeps data) | `docker compose down` |
| Update & rebuild | `docker compose up -d --build` |
| Use a custom port | `NVA_PORT=4318 docker compose up -d --build` |

> [!IMPORTANT]
> NVA is built for **one operator on a trusted machine** — it has no login screen. By default (`NVA_MODE=local`), it only accepts `localhost` / `127.0.0.1` `Host` headers. If you expose it behind a reverse proxy (such as Nginx) on a domain, protect the proxy with authentication/VPN and configure `.env` from [`.env.example`](.env.example). Docker stores its SQLite database in its own `nva-data` volume and does not read a local Node.js `data/` folder.

<details>
<summary><strong>Local vs. public (Nginx / domain) configuration</strong></summary>

Copy `.env.example` to `.env`:

```sh
cp .env.example .env
```

- **Local mode (`NVA_MODE=local`, default):** Only `127.0.0.1:<port>` and `localhost:<port>` `Host` headers and `http://` origins are accepted.
- **Public / reverse-proxy mode (`NVA_MODE=public`):** Allows domain `Host` headers (restricted to `NVA_ALLOWED_HOSTS` if set, or any `Host` if empty) and both `http://` and `https://` same-host `Origin` headers for writes.

Example `.env` for Nginx on `nva.example.com`:

```env
NVA_PORT=4317
NVA_BIND=127.0.0.1
NVA_MODE=public
NVA_ALLOWED_HOSTS=nva.example.com
```

Example Nginx `location` block:

```nginx
location / {
  proxy_pass http://127.0.0.1:4317;
  proxy_set_header Host $http_host;
}
```

Then rebuild and restart: `docker compose up -d --build`.

</details>

<details>
<summary><strong>Option 2 — Node.js 24+ (required for direct cloud fetch)</strong></summary>

```sh
npm ci
npm start
```

Open **[http://127.0.0.1:4317](http://127.0.0.1:4317)**. Press `Ctrl+C` to stop.
To change the port on macOS/Linux: `PORT=4318 npm start`.

</details>

---

<a id="networks"></a>

## 🌐 Networks

See every private IPv4 subnet across your clouds at a glance. The summary bar tracks **Total**, **Usable**, and **Reserved** IPs for the entire inventory — filters never distort your totals.

- Press **`/`** from anywhere to search by name or CIDR.
- Click a **cloud shortcut** in the sidebar to filter immediately (click again to clear).
- Switch between **Grid view** and **List view** — your preference is remembered.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/networks-dark.png">
  <img src="docs/images/networks.png" width="100%" alt="Network inventory with nine subnets, their providers, usable ranges, and reserved IP counts">
</picture>

<p align="center"><sub><a href="docs/images/networks.png">Light</a> · <a href="docs/images/networks-dark.png">Dark</a></sub></p>

<details>
<summary><strong>Compare subnets side by side in List view</strong></summary>

![Network inventory in list view with aligned CIDR, capacity, and range columns](docs/images/networks-list.png)

</details>

### Catch overlaps before you save

1. Save `app-east` on **Microsoft Azure** with `10.20.0.0/24`.
2. Try saving `batch-jobs` on **AWS** with `10.20.0.128/25` — NVA flags the conflict in red and blocks the save, even if Azure is hidden by filters.
3. Change it to `10.20.1.0/25` — validation turns green: **128 total − 5 reserved = 123 usable**.

| ❌ Overlap blocked | ✅ Valid & ready |
| :---: | :---: |
| [![The AWS subnet falls inside the saved Azure subnet](docs/images/overlap.png)](docs/images/overlap.png) | [![The corrected AWS subnet has 123 usable addresses](docs/images/valid.png)](docs/images/valid.png) |

<details>
<summary><strong>Inspect full and usable IP endpoints</strong></summary>

Click any network card to open its detail view. For `app-east` (`10.20.0.0/24` on Azure), the full range is `10.20.0.0 – 10.20.0.255`, while usable addresses start at `10.20.0.4`.

<p align="center"><img src="docs/images/details.png" width="480" alt="Azure app-east network details, including full and usable ranges and 251 usable IPs"></p>

</details>

---

<a id="vpn-mappings"></a>

## 🔐 VPN mappings

Search any WireGuard tunnel IP (for example `10.77.0.2`) to immediately find its **Pritunl server**, **destination VM**, and optional **VM network address**.

- **Standalone or linked:** Save a mapping with or without linking it to a subnet.
- **Built-in checks:** When linked with a VM IP, NVA ensures the IP is unreserved and inside that subnet's usable range.
- **No duplicates:** Every WireGuard IP and every supplied VM IP must be unique.
- **Safe deletes:** Unlink or reassign mappings before removing their parent network.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/vpn-dark.png">
  <img src="docs/images/vpn.png" width="100%" alt="Nine WireGuard IP assignments across three Pritunl servers, including eight linked VMs and one standalone mapping">
</picture>

<p align="center"><sub><a href="docs/images/vpn.png">Light</a> · <a href="docs/images/vpn-dark.png">Dark</a></sub></p>

---

<a id="cloud-providers"></a>

## ☁️ Cloud providers

Manage all 12 built-in providers or add custom profiles with your own logo and reservation policy.

- Toggle a provider **Off** to hide it from **Add network** without touching existing records.
- Filter the list by **Enabled** or **Off**.
- Trigger **Fetch** directly on any enabled provider with an automatic connector.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/providers-dark.png">
  <img src="docs/images/providers.png" width="100%" alt="All twelve cloud provider profiles with logos, reservation policies, and visibility switches">
</picture>

<p align="center"><sub><a href="docs/images/providers.png">Light</a> · <a href="docs/images/providers-dark.png">Dark</a></sub></p>

---

<a id="direct-cloud-fetch"></a>

## ⬇️ Direct cloud fetch

Open **Docs** in the sidebar to view **point-by-point** read-only setup guides (**Using Portal** and **Using CLI**) for every cloud. Never paste passwords, tokens, or keys into NVA.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/docs-dark.png">
  <img src="docs/images/docs.png" width="100%" alt="Azure connection guide with point-wise read-only permissions, CLI setup and direct network fetch">
</picture>

<p align="center"><sub><a href="docs/images/docs.png">Light</a> · <a href="docs/images/docs-dark.png">Dark</a></sub></p>

### How it works

1. **Connect once (read-only):** Grant a dedicated read-only role/policy in your cloud portal, sign in with that provider's CLI locally, and start NVA via `npm start` from that shell.
2. **Fetch directly:** Click **Cloud providers → Fetch** (or **Fetch networks** in Docs).
   - 🟢 **Green status:** Read access succeeded — results are ready for review.
   - 🔴 **Red status:** Sign-in, scope, CLI, or permission check failed — click **Open connection docs** for that provider's exact setup steps.
3. **Review & import:** Existing, overlapping, and non-RFC 1918 ranges are automatically blocked. Select the rows you want and click **Import**. Future fetches never overwrite or delete saved networks.

<p align="center"><img src="docs/images/import.png" width="590" alt="Review two new subnets and one blocked overlap before saving"></p>

> [!NOTE]
> The default Docker image does **not** include cloud CLIs or access to host CLI profiles. Run NVA locally with `npm start` to use direct cloud fetch.

### Supported providers

| Provider | CLI | Notes |
| :--- | :--- | :--- |
| **Microsoft Azure** | `az` | Checks sign-in with `az account show`; empty VNets shown as unchecked estimates |
| **Google Cloud** | `gcloud` | Checks active auth; reads primary IPv4 subnet ranges |
| **AWS** | `aws` | Runs `--dry-run` checks for `ec2:DescribeSubnets` & `ec2:DescribeVpcs` first |
| **Oracle Cloud** | `oci` | Requires `NVA_OCI_COMPARTMENT_ID` exported in your shell |
| **OVHcloud Public Cloud** | `openstack` | Source the region's OpenRC file before starting NVA |
| **DigitalOcean** | `doctl` | Read-only token with `vpc:read` |
| **Hetzner Cloud** | `hcloud` | Read-only project token; empty networks shown as unchecked estimates |
| **Vultr** | `vultr-cli` | Automatic cursor pagination |
| **Akamai Linode** | `linode-cli` | Read-only VPC token scope |
| **Alibaba Cloud** | `aliyun` | Automatic page iteration for vSwitches |
| **IBM Cloud** | `ibmcloud` | Requires `vpc-infrastructure` plugin |
| **Hostinger VPS & Custom** | — | No automatic connector; add subnets manually in **Networks** |

<sub>Limits: up to **5 MB** per CLI response and **5,000 networks** per review dialog.</sub>

---

## 🧮 How NVA counts IPs

Each record represents **one aligned IPv4 subnet** inside RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, or `192.168.0.0/16`). For a VPC or VNet with multiple subnets, store each disjoint subnet rather than both the parent block and its children.

```text
Usable IPs = 2^(32 − prefix) − reserved_start − reserved_end
```

| Profile | Start | End | Usable in `/24` | Rule |
| :--- | ---: | ---: | ---: | :--- |
| **Microsoft Azure** | 4 | 1 | 251 | Fixed · `/29` or larger |
| **Google Cloud** | 2 | 2 | 252 | Fixed · `/29` or larger |
| **AWS** | 4 | 1 | 251 | Fixed · `/16` – `/28` |
| **Oracle Cloud** | 2 | 1 | 253 | Fixed |
| **Other & custom clouds** | 1 | 1 | 254 | Configurable |

> **Usable ≠ unassigned.** VM assignments do not reduce usable capacity. Check configurable reservation counts against your provider's real pool policy. IPv6 and mid-range reservation holes are not modeled.

---

<a id="backups"></a>

## 💾 Storage & backups

**No external database required.** NVA automatically creates and maintains a single local SQLite file using Node.js 24's built-in `node:sqlite`:

| Mode | SQLite location |
| :--- | :--- |
| **Docker Compose** | `/app/data/netspace.sqlite` inside the `nva-data` volume |
| **Local Node.js** | `data/netspace.sqlite` in the repository |

- **Export:** Click **Export** in the app to download a readable `nva-inventory.json` snapshot (not a database restore file).
- **Backup Docker data** (stop writes first, and use a fresh filename each time):

```sh
docker compose stop nva
docker compose cp nva:/app/data/netspace.sqlite ../nva-backup.sqlite
docker compose start nva
```

- **Local Node.js backup:** Stop the server before copying or restoring `data/netspace.sqlite`.

> [!WARNING]
> Never run `docker compose down -v` unless you want to permanently delete your Docker inventory. Keep exports and SQLite backups private — never commit real inventory.

---

<a id="development"></a>

## 🛠️ Development

The React UI and Node.js server share the exact same validation module ([`src/inventory.mjs`](src/inventory.mjs)). The HTTP server ([`server.mjs`](server.mjs)) re-validates every write and uses revision numbers to prevent stale tabs from overwriting newer changes.

After `npm ci` (requires **Node.js 24+**):

| Command | Description |
| :--- | :--- |
| `npm run build` | Bundle UI and local fonts with esbuild. |
| `npm test` | Run unit tests (CIDR math, overlaps, reservations, VPN rules, cloud parsers & guides). |
| `npm run test:ui` | Run full end-to-end checks in Chrome against a temporary SQLite database. |
| `npm run docs:screenshots` | Regenerate README screenshots using [fictional demo data](docs/screenshots.mjs). |

<sub>`test:ui` and `docs:screenshots` require Google Chrome and clean up their temporary databases automatically.</sub>

### Contributing

- Include clear steps to reproduce, expected behavior, and **fictional examples only** in issues.
- Add unit tests for any CIDR math, reservation, or parser changes.
- Run `npm test` and `npm run test:ui` before submitting changes, and regenerate screenshots when the UI changes.

---

<p align="center">
  <img src="docs/images/nva-banner.svg" width="100%" alt="Network Variance Authority (NVA) — Local Police of your cloud network">
</p>
