export const guides = {
  azure:{
    access:[
      'Open Azure Portal and go to Subscriptions → your subscription → Access control (IAM).',
      'Click Add role assignment and assign the `Reader` role to your CLI identity.',
      'For tighter access, use a custom role with only `Microsoft.Network/virtualNetworks/read`.'
    ],
    portal:[
      'Open Virtual networks → your VNet → Subnets.',
      'Confirm the assigned identity can view the VNet and its subnets.',
      'Copy the Subscription ID from the subscription overview for CLI sign-in.',
      'Repeat this check for each subscription you want to read.'
    ],
    cli:[
      'Install the Azure CLI (`az`).',
      'Sign in with `az login`.',
      'Select the target subscription with `az account set --subscription "SUBSCRIPTION_ID"`.',
      'Verify the active subscription with `az account show`.'
    ],
    url:'https://learn.microsoft.com/cli/azure/network/vnet#az-network-vnet-list'
  },
  gcp:{
    access:[
      'Open Google Cloud Console and go to IAM & Admin → IAM.',
      'Click Grant access and choose your CLI account.',
      'Assign the Compute Network Viewer role (`roles/compute.networkViewer`) on the project that owns the subnets.'
    ],
    portal:[
      'Open VPC network → VPC networks → Subnets.',
      'Confirm the identity can view primary IPv4 subnet ranges.',
      'If you use Shared VPC, select the host project rather than a service project.'
    ],
    cli:[
      'Install the Google Cloud CLI (`gcloud`).',
      'Sign in with `gcloud auth login`.',
      'Set the target project with `gcloud config set project PROJECT_ID`.',
      'Fetch reads primary subnet ranges across regions in that project.'
    ],
    url:'https://cloud.google.com/sdk/gcloud/reference/compute/networks/subnets/list'
  },
  aws:{
    access:[
      'Open IAM Identity Center → Permission sets (or IAM → Policies).',
      'Create a read-only policy allowing only `ec2:DescribeSubnets` and `ec2:DescribeVpcs` on `*`.',
      'Assign the role or permission set to your user for the intended account and region.'
    ],
    portal:[
      'Switch to the target AWS account and select the intended region.',
      'Open VPC → Subnets and confirm all expected subnets are visible.',
      'Note your SSO profile name and region code for CLI setup.'
    ],
    cli:[
      'Install AWS CLI v2 (`aws`).',
      'Run `aws configure sso` to set up your read-only profile.',
      'Sign in with `aws sso login --profile PROFILE`.',
      'Export `AWS_PROFILE` and `AWS_REGION` in the shell before starting NVA.',
      'Fetch verifies both permissions with `--dry-run` before listing.'
    ],
    url:'https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-subnets.html'
  },
  oracle:{
    access:[
      'Open Identity & Security → Policies in the target compartment.',
      'Grant your group read access: `Allow group GROUP to read virtual-network-family in compartment COMPARTMENT`.',
      'Keep the policy scoped to the specific compartment you need.'
    ],
    portal:[
      'Open Networking → Virtual Cloud Networks → your VCN → Subnets.',
      'Confirm the active region matches where your VCN lives.',
      'Copy the compartment OCID (`ocid1.compartment...`) for CLI configuration.'
    ],
    cli:[
      'Install the OCI CLI (`oci`).',
      'Run `oci setup config` with your read-only identity and select the target region.',
      'Export `NVA_OCI_COMPARTMENT_ID=YOUR_COMPARTMENT_OCID` in the shell before starting NVA.'
    ],
    url:'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref/network/subnet/list.html'
  },
  ovh:{
    access:[
      'Open Public Cloud → your project → Users & Roles.',
      'Choose or create a read-only OpenStack user with permission to list project subnets.',
      'Confirm access is scoped to the target project and region.'
    ],
    portal:[
      'Open Horizon → Project → Network → Networks.',
      'Confirm the private networks and subnets are visible.',
      'Download the user’s OpenRC file for the target region from OVHcloud.'
    ],
    cli:[
      'Install `python-openstackclient` (`openstack`).',
      'Review the downloaded OpenRC file for the target region.',
      'Source the OpenRC file in the shell that starts NVA (`source openrc.sh`).',
      'Use one region at a time per fetch.'
    ],
    url:'https://docs.openstack.org/python-openstackclient/latest/cli/command-objects/subnet.html#subnet-list'
  },
  digitalocean:{
    access:[
      'Open API → Tokens → Generate New Token.',
      'Set a short expiration window.',
      'Select read-only scope including `vpc:read` and no write scopes.',
      'Keep the token in `doctl`, never in NVA.'
    ],
    portal:[
      'Select the DigitalOcean team that owns your VPC networks.',
      'Open Networking → VPC and confirm the target ranges appear.',
      'Use the generated token only in the local `doctl` prompt.'
    ],
    cli:[
      'Install the DigitalOcean CLI (`doctl`).',
      'Run `doctl auth init` and paste the read-only token when prompted.',
      'Confirm the active team context with `doctl auth list` before fetching.'
    ],
    url:'https://docs.digitalocean.com/reference/doctl/reference/vpcs/list/'
  },
  hetzner:{
    access:[
      'Open Cloud Console → your project → Security → API tokens.',
      'Click Generate API token.',
      'Choose `Read` permissions only (not Read & Write).',
      'Keep the token inside `hcloud`, never in NVA.'
    ],
    portal:[
      'Select the project that owns your private networks.',
      'Open Networks → your network → Subnets to confirm visibility.',
      'Copy the token only into your local `hcloud` context prompt.'
    ],
    cli:[
      'Install the Hetzner Cloud CLI (`hcloud`).',
      'Create a context with `hcloud context create nva` and enter the read-only token.',
      'Activate it with `hcloud context use nva` before fetching.'
    ],
    url:'https://github.com/hetznercloud/cli'
  },
  vultr:{
    access:[
      'Ask the account owner for a view-only user with VPC list access.',
      'Avoid unrestricted API keys if read-only access is unavailable.',
      'Restrict API access rules to the NVA host IP if supported.'
    ],
    portal:[
      'Open Network → VPC under the intended account.',
      'Verify the VPC IPv4 ranges you expect to import are visible.',
      'Confirm API access rules allow requests from this machine.'
    ],
    cli:[
      'Install `vultr-cli`.',
      'Configure your authorized read-only profile outside NVA.',
      'Verify the active account and API IP restrictions before fetching.'
    ],
    url:'https://github.com/vultr/vultr-cli'
  },
  linode:{
    access:[
      'Open Cloud Manager → My Profile → API Tokens.',
      'Create a short-lived personal access token.',
      'Set `VPCs` to `Read Only` and leave all other scopes off.'
    ],
    portal:[
      'Open VPC → select a VPC → Subnets.',
      'Confirm your user can view every required subnet.',
      'Keep the scoped token in `linode-cli`, never in NVA.'
    ],
    cli:[
      'Install `linode-cli`.',
      'Run `linode-cli configure` and supply the read-only token.',
      'Select the restricted profile before starting NVA.'
    ],
    url:'https://techdocs.akamai.com/linode-api/reference/get-vpcs'
  },
  alibaba:{
    access:[
      'Open RAM → Policies → Create Policy.',
      'Allow `vpc:DescribeVSwitches` on `*` for a dedicated RAM identity.',
      'Attach the policy to the RAM user or role for the target region.'
    ],
    portal:[
      'Sign in with or switch to the target RAM identity.',
      'Open VPC → vSwitches and confirm the intended region.',
      'Note the region ID for CLI configuration.'
    ],
    cli:[
      'Install Alibaba Cloud CLI (`aliyun`).',
      'Run `aliyun configure` with your restricted profile and region.',
      'NVA automatically fetches additional result pages when needed.'
    ],
    url:'https://www.alibabacloud.com/help/en/vpc/developer-reference/api-vpc-2016-04-28-describevswitches'
  },
  ibm:{
    access:[
      'Open Manage → Access (IAM) → Access groups.',
      'Assign the `Viewer` role for VPC Infrastructure Services.',
      'Scope the assignment to the required resource group.'
    ],
    portal:[
      'Open VPC Infrastructure → Subnets.',
      'Confirm the selected region and resource group match your `Viewer` assignment.',
      'Verify the private IPv4 subnets you expect are listed.'
    ],
    cli:[
      'Install IBM Cloud CLI (`ibmcloud`) and the `vpc-infrastructure` plugin.',
      'Run `ibmcloud login --sso`.',
      'Target the right scope with `ibmcloud target -r REGION -g GROUP`.'
    ],
    url:'https://cloud.ibm.com/docs/vpc?topic=vpc-vpc-reference'
  },
  hostinger:{
    access:[
      'Automatic Fetch is unavailable for Hostinger VPS.',
      'The Hostinger VPS listing does not expose the private subnet CIDRs NVA needs.',
      'No API key is required.'
    ],
    portal:[
      'Open hPanel → VPS → Manage.',
      'Check whether another provider manages your private network.',
      'If so, switch to that provider’s guide and fetch from there.'
    ],
    cli:[
      'NVA cannot infer a private subnet CIDR from a VM IP address.',
      'Connect the provider that owns the private network instead.'
    ],
    url:'https://support.hostinger.com/'
  }
}

export const manualGuide = {
  access:[
    'Custom profiles do not have an automatic connector.',
    'No credentials or API keys are required.'
  ],
  portal:[
    'Select a built-in provider from the dropdown above to see its connection steps.',
    'For custom clouds, add subnets directly in Networks → Add network.'
  ],
  cli:[
    'Use a supported provider profile for automatic CLI fetch.',
    'NVA does not execute custom shell commands.'
  ]
}
