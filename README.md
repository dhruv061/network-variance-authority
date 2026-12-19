# NVA — Network Variance Authority

Private IPv4 inventory and Pritunl WireGuard assignment register for one operator on this Mac. No sign-in, cloud keys, agents on VMs, or infrastructure changes. The app binds to loopback only. Do not expose it as a shared service.

## Run

Use Node.js 24 or newer. Dependencies are installed here; run `npm ci` if moving to a new checkout. From the project directory, run `npm start` and visit `http://127.0.0.1:4317`. Stop the server with Ctrl+C. To change port, use `PORT=4318 npm start`.

## Use

1. Open **Cloud providers** in the sidebar. The on/off switch controls visibility in **Add network** without affecting saved records. Check configurable reservations against your allocation pool. A provider's policy applies to all of its networks.
2. Choose **Add network**. Enter the provider, name and aligned private IPv4 subnet. Validation includes all saved networks, even when filtered or hidden. Click a saved card to see its full and usable IP ranges. The checks use the local inventory, not a cloud API.
3. Under **VPN mappings**, record the Pritunl server, WireGuard IP and destination VM. The network link and VM network address are optional. Each tunnel IP and each supplied VM network IP must be unique. Unlink or reassign mappings before deleting a linked network.
4. Search the VPN panel by either address, VM, network, or server. Inventory totals cover all records; filters narrow the displayed results only. The pencil opens edit and delete controls.

## Capacity rules

- Private IPv4 is limited to the three [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918) blocks. Overlaps, including containment in either direction, are rejected. IPv6 and nested VPC/subnet hierarchies are outside this model.
- Each record models **one subnet**. Capacity is `2^(32 − prefix) − first − last`, not remaining unassigned IPs. For a multi-subnet VNet or VPC, enter the individual disjoint subnets instead of their parent to count reservations accurately.
- [Standard Azure subnet](https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-faq): first four and last one. [Google Cloud primary subnet range](https://cloud.google.com/vpc/docs/subnets): first two and last two. Minimum block size for both presets is /29. Use a separate custom profile for exceptional reservation rules.
- Standard AWS subnets use the first four and last one, with /16 through /28 prefixes. Oracle Cloud uses the first two and last one. Other configurable profiles default to excluding only the network and broadcast addresses. Adjust the leading and trailing counts to match your allocation pool. Disjoint reserved holes are not modeled.

## Local storage and verification

`data/netspace.sqlite` is the source of truth. Stop the server before copying or restoring the SQLite file. **Export** downloads a JSON snapshot including provider logos, not a database restore file. Both contain private inventory; keep them private. Concurrent edits from stale tabs are rejected to avoid lost updates.

`npm test` runs address and inventory checks. `npm run test:ui` needs Google Chrome and uses a temporary SQLite directory, including for restart tests. Screenshots in `.ai-agents/checks/` use sample data only. Development skills and product context are in `.ai-agents/skills/` and `.ai-agents/context/`.
