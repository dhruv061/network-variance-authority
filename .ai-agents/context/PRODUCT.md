# NVA — Network Variance Authority

## Platform
Web. A single-operator, local-only address book for private networks, providers, and Pritunl WireGuard source IP to VM mappings. Fetch networks directly through approved read-only cloud CLI operations on user request. No file uploads for networks, provisioning, or credential storage. Never test against real cloud profiles.

The operator needs a fast answer before saving: is this an aligned RFC 1918 IPv4 block, is it disjoint from all stored networks, and how many addresses remain under the applicable subnet policy? Treat each block as one subnet, not a whole VPC with unknown subdivisions. Show assumptions and allow configurable reservations for custom clouds. Use persistent local data and isolate examples from real records. Test with disposable files only.
