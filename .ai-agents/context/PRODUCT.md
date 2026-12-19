# NVA — Network Variance Authority

## Platform
Web. A single-operator, local-only address book for manually recorded private networks, providers, and Pritunl WireGuard source IP to VM mappings. No discovery, provisioning, or VPN credentials.

The operator needs a fast answer before saving: is this an aligned RFC 1918 IPv4 block, is it disjoint from all stored networks, and how many addresses remain under the applicable subnet policy? Treat each block as one subnet, not a whole VPC with unknown subdivisions. Show assumptions and allow configurable reservations for custom clouds. Use persistent local data and isolate examples from real records. Test with disposable files only.
