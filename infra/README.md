# Infrastructure

Everything that sets up or runs the project outside the app code.

| Path                 | What it is                                                  |
| -------------------- | ----------------------------------------------------------- |
| `docker-compose.yml` | Local PostgreSQL database for development                   |
| `env/`               | Environment variable templates (copy, then fill in locally) |
| `docker/`            | Dockerfile for the API                                      |
| `cloudflare/`        | Cloudflare account, Worker and domain setup notes           |
| `github/`            | Secrets the GitHub Actions workflow needs                   |

The Wrangler config for each Worker (`wrangler.json`) stays inside its app folder, because the build reads it from there.

Terraform will be added here when a resource needs it.
