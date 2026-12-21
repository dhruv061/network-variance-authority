<h1 align="center">
  <img src="src/nva.svg" width="80" height="80" alt="NVA logo"><br>
  NVA — Network Variance Authority
</h1>

<p align="center">
  Plan private subnets, catch overlaps across clouds, and trace WireGuard IPs to VMs.
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#import-existing-networks">Cloud imports</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#storage-and-backups">Backups</a> ·
  <a href="#development">Development</a>
</p>

NVA keeps your networks and VPN assignments in a local SQLite database. Add a subnet manually or fetch existing networks directly from a connected cloud account. Check each range against your inventory and see how many IPs are usable after provider reservations. NVA never provisions or changes cloud resources.

## Screenshots

| [Networks](#networks) | [VPN mappings](#vpn-mappings) | [Cloud providers](#cloud-providers) |
| :---: | :---: | :---: |
| [![Subnet cards and IP capacity across nine clouds](docs/images/networks.png)](docs/images/networks.png) | [![WireGuard addresses and destination VMs in dark mode](docs/images/vpn-dark.png)](docs/images/vpn-dark.png) | [![Twelve provider profiles with reservation settings](docs/images/providers.png)](docs/images/providers.png) |

Click a screenshot to open it at full size, or select a page name for its walkthrough. All examples use fictional data.

## Quick start

With Docker and the Compose plugin running, clone the repository and start NVA:

```sh
git clone https://github.com/dhruv061/NVA-Network-Variance-Authority.git
cd NVA-Network-Variance-Authority
docker compose up -d --build
```

Open **[http://127.0.0.1:4317](http://127.0.0.1:4317)** and choose **Add network**. A fresh install includes 12 cloud providers and no networks or VPN mappings.

Already have the repo? **`docker compose up -d --build`** is the only setup command. The [Dockerfile](Dockerfile) builds the UI and runs the server as a non-root user. [Compose](compose.yaml) publishes the port on localhost and keeps SQLite in a named volume. No separate database or local Node.js installation is required.

| Task | Command |
| --- | --- |
| Check status | `docker compose ps` |
| Follow startup logs | `docker compose logs -f nva` |
| Stop and keep the inventory | `docker compose down` |
| Start again after an update | `docker compose up -d --build` |
| Use port 4318 instead (macOS/Linux) | `NVA_PORT=4318 docker compose up -d --build` |

> [!IMPORTANT]
> NVA is for one operator on a trusted machine. It has no sign-in. Keep the port on localhost. Docker starts with its **own** database; it does not read an existing Node.js installation’s `data/` directory.

<details>
<summary><strong>Run without Docker · Node.js 24 or newer</strong></summary>

From the repository root, run:

```sh
npm ci
npm start
```

Open [http://127.0.0.1:4317](http://127.0.0.1:4317). Press `Ctrl+C` to stop. If the port is busy, use `PORT=4318 npm start` on macOS or Linux and open [port 4318](http://127.0.0.1:4318).

</details>

## Networks

The demo workspace has **9 networks across 9 clouds**. Together they contain **2,592 addresses**. Provider policies reserve **27**, leaving **2,565 usable**. Press `/` to search by name or CIDR, or choose a cloud in the sidebar to see only its records. Choose it again to clear the filter. The totals always cover the entire inventory.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/networks-dark.png">
  <img src="docs/images/networks.png" width="100%" alt="Network inventory with nine subnets, their providers, usable ranges, and reserved IP counts">
</picture>

<p align="center"><a href="docs/images/networks.png">Full page · Light</a> &nbsp; / &nbsp; <a href="docs/images/networks-dark.png">Full page · Dark</a></p>

<details>
<summary><strong>Compare subnets in list view</strong></summary>

Use **List view** to compare CIDRs, capacity, and usable ranges side by side. Switch back to **Grid view** for cards. NVA remembers your layout on this browser.

![Network inventory in list view with aligned CIDR, capacity, and range columns](docs/images/networks-list.png)

</details>

### Catch an overlap before you save

1. In **Networks → Add network**, choose **Microsoft Azure**, name the network `app-east`, enter `10.20.0.0/24`, and save it.
2. Try adding `batch-jobs` on **AWS** with `10.20.0.128/25`. That block falls inside `app-east`. NVA names both networks and blocks the save, even if your current filter hides Azure.
3. Change the new range to `10.20.1.0/25`. In this example, all checks pass: **128 total − 5 reserved = 123 usable**.

| Overlap detected | All checks passed |
| :---: | :---: |
| [![The AWS subnet falls inside the saved Azure subnet](docs/images/overlap.png)](docs/images/overlap.png) | [![The corrected AWS subnet has 123 usable addresses](docs/images/valid.png)](docs/images/valid.png) |

<details>
<summary><strong>See the full and usable ranges for app-east</strong></summary>

Open a network card to see the provider, CIDR, full IP range, and usable endpoints. For `app-east`, the full range starts at `10.20.0.0`, but the first usable address is `10.20.0.4`.

<p align="center"><img src="docs/images/details.png" width="480" alt="Azure app-east network details, including full and usable ranges and 251 usable IPs"></p>

</details>

## VPN mappings

Search for `10.77.0.2` to find the VM that uses it. In this example, the WireGuard address belongs to `api-01` on the Pritunl server `pritunl-east`. The VM also has a separate Azure network address, `10.20.0.10`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/vpn-dark.png">
  <img src="docs/images/vpn.png" width="100%" alt="Nine WireGuard IP assignments across three Pritunl servers, including eight linked VMs and one standalone mapping">
</picture>

<p align="center"><a href="docs/images/vpn.png">Full page · Light</a> &nbsp; / &nbsp; <a href="docs/images/vpn-dark.png">Full page · Dark</a></p>

Choose **Add mapping** and enter the Pritunl server, WireGuard private IP, and destination VM. The destination network and VM network IP are optional. If you supply both, NVA checks that the VM address is usable in that subnet.

Each WireGuard IP must be unique, and each supplied VM network IP must be unique. Unlink or reassign mappings before deleting a linked network. The page shows recorded assignments, not live VPN sessions.

## Cloud providers

Turn a provider **Off** to hide it from **Add network** without changing existing records. Use **All providers** to filter by **Enabled** or **Off**. Choose **Add cloud** to create a profile with a name, optional logo, and reservation counts. A profile’s policy applies to every subnet that uses it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/providers-dark.png">
  <img src="docs/images/providers.png" width="100%" alt="All twelve cloud provider profiles with logos, reservation policies, and visibility switches">
</picture>

<p align="center"><a href="docs/images/providers.png">Full page · Light</a> &nbsp; / &nbsp; <a href="docs/images/providers-dark.png">Full page · Dark</a></p>

## Import existing networks

Open **Docs** above **Local workspace**, select a provider, and choose **Using Portal** or **Using CLI**. Each guide lists the access needed and where to find the subnet ranges. Never enter a password, API token, private key, or credentials file in NVA.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/docs-dark.png">
  <img src="docs/images/docs.png" width="100%" alt="Azure connection guide with read-only permissions, CLI setup and direct network fetch">
</picture>

1. **Connect once:** Grant a dedicated read-only identity access in your provider’s portal. Sign in with the provider CLI on the machine running NVA. Confirm the account, region, subscription or project, then run `npm start` from that shell. The default Docker image does not include cloud CLIs or have access to host profiles. Use the Node.js setup for automatic fetch.
2. **Fetch automatically:** Choose **Cloud providers → Fetch**. NVA checks the CLI and confirms access through a read-only list operation. AWS also checks permissions with DryRun. Green means the read succeeded, not that the profile has no other permissions. Red links to the selected provider’s setup guide. No files or copy-paste required.
3. **Review before saving:** Check the names, CIDRs and usable counts. Existing ranges, overlaps and invalid entries are blocked. Select **Import** to save checked rows to **Networks**. This is a snapshot: subsequent fetches never overwrite or delete saved networks.

<p align="center"><img src="docs/images/import.png" width="590" alt="Review two new subnets and one blocked overlap before saving"></p>

Direct fetch supports Azure (`az`), Google Cloud (`gcloud`), AWS (`aws`), Oracle (`oci`), OVHcloud Public Cloud (`openstack`), DigitalOcean (`doctl`), Hetzner (`hcloud`), Vultr (`vultr-cli`), Linode (`linode-cli`), Alibaba (`aliyun`) and IBM Cloud (`ibmcloud`). Hostinger VPS and custom profiles do not have automatic connectors. Disabled providers must be enabled before fetching.

NVA reads IPv4 subnet ranges, not individual VM addresses. Google Cloud uses primary ranges. When a provider exposes a single network pool, NVA uses its range. Empty Azure, AWS and Hetzner networks can be included as **unchecked estimates**; select them only if you intend to count the full block as one subnet. Use a smaller account scope if results exceed 5 MB per CLI call or 5,000 networks per review.

### How NVA counts addresses

Each entry represents **one subnet**. NVA accepts aligned IPv4 blocks entirely inside the [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918) ranges `10.0.0.0/8`, `172.16.0.0/12`, or `192.168.0.0/16`. It rejects duplicates and overlapping ranges, including a subnet inside a larger saved block. For a VPC or VNet with several subnets, enter the individual disjoint subnets rather than the parent and its children.

**Usable IPs = 2<sup>32 − prefix length</sup> − addresses reserved at the start − addresses reserved at the end.**

| NVA profile | First | Last | Usable in a `/24` | Rule in NVA |
| --- | ---: | ---: | ---: | --- |
| Microsoft Azure | 4 | 1 | 251 | Fixed · `/29` or larger block |
| Google Cloud | 2 | 2 | 252 | Fixed · `/29` or larger block |
| AWS | 4 | 1 | 251 | Fixed · `/16` through `/28` |
| Oracle Cloud | 2 | 1 | 253 | Fixed |
| Other profiles and new clouds | 1 | 1 | 254 | Configurable defaults |

**Usable does not mean unassigned.** VM assignments do not reduce this figure. Check configurable counts against your actual allocation pool. Use a custom profile for exceptions to a fixed policy. NVA does not model IPv6, reserved holes in the middle of a range, or separate overlapping address spaces.

## Storage and backups

| Installation | SQLite database |
| --- | --- |
| Docker Compose | `/app/data/netspace.sqlite` in the project’s `nva-data` volume |
| Node.js | `data/netspace.sqlite` in the repository |

The filename is retained for compatibility. **Export** downloads `nva-inventory.json`, including provider logos. It is a readable snapshot, not a database restore file. Keep exports and backups private. Never attach real inventory to an issue or pull request.

To back up Docker data, stop writes before copying the file. Run these commands from the repository root, choosing a new backup filename each time:

```sh
docker compose stop nva
docker compose cp nva:/app/data/netspace.sqlite ../nva-backup.sqlite
docker compose start nva
```

For a Node.js installation, stop the server before copying or restoring `data/netspace.sqlite`. **Do not run `docker compose down -v` unless you intend to delete the Docker inventory.**

## Development

The React UI and Node.js server share the [same validation logic](src/inventory.mjs). The [server](server.mjs) checks each update again before writing to SQLite. A revision number prevents an older browser tab from silently overwriting a newer save.

From a local checkout with Node.js 24+ and `npm ci` completed:

| Command | Purpose |
| --- | --- |
| `npm run build` | Bundle the interface and local fonts with esbuild. |
| `npm test` | Test CIDR math, overlap detection, reservations, and mapping rules. |
| `npm run test:ui` | Exercise the app in Chrome using a temporary SQLite database. |
| `npm run docs:screenshots` | Recreate this gallery in Chrome from [fictional demo records](docs/screenshots.mjs). |

The last two commands require Google Chrome. Both start an isolated server and remove their temporary database afterward.

### Contributing

For a bug report, include the steps to reproduce it, expected behavior, and a fictional example. For changes to address calculations, add a test for the boundary case. Run both test suites before submitting a pull request. If the interface changes, regenerate the gallery and review the screenshots before committing them.

![NVA — Network Variance Authority. Every network. Every IP. One authority.](docs/images/nva-banner.svg)
