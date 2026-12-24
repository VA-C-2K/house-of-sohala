# GitHub Actions secrets

Set these in the repo: Settings, then Secrets and variables, then Actions.

| Name                    | Value                                       | Used by    |
| ----------------------- | ------------------------------------------- | ---------- |
| `CLOUDFLARE_API_TOKEN`  | API token from `infra/cloudflare/README.md` | Deploy job |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID from the Cloudflare dashboard    | Deploy job |

Never put these values in the repo, in a file, or in a commit message.
